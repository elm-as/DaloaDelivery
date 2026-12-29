import { supabase } from './supabase';

/**
 * Détection d'images générées par IA sur les photos de vérification livreur.
 *
 * Passe par la fonction Netlify `analyze-image`, qui garde la clé Hugging Face
 * côté serveur. En local, il faut `netlify dev` (port 8888). Si l'analyse n'est
 * pas disponible, le dossier part quand même et l'équipe l'examine à la main.
 */

export interface AIDetectionResult {
  probability: number; // 0-100, probability the image is AI-generated
  is_ai: boolean;      // true if probability >= 50
  details: string;     // Human-readable explanation
  raw_scores?: { label: string; score: number }[];
}

export interface AIVerificationReport {
  ai_flagged: boolean;
  ai_verification_results: Record<string, AIDetectionResult>;
}

/**
 * Determine the correct endpoint based on environment
 */
function getEndpoint(): string {
  // Use absolute URL in dev to hit Netlify CLI on port 8888, or relative in PROD
  if (import.meta.env.DEV) {
    return 'http://localhost:8888/.netlify/functions/analyze-image';
  }
  return '/.netlify/functions/analyze-image';
}

/** Côté le plus long envoyé : le modèle travaille en 224 px, inutile d'envoyer 5 Mo en 3G. */
const MAX_SIDE = 1024;

async function toSmallDataUrl(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.9);
}

/** Analyse une photo. Ne bloque jamais l'envoi du dossier. */
async function analyzeImage(file: File): Promise<AIDetectionResult> {
  try {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    if (!token) return fallbackResult('Session expirée : photo à examiner à la main.');

    const body = JSON.stringify({ imageBase64: await toSmallDataUrl(file) });
    const send = () =>
      fetch(getEndpoint(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body,
        signal: AbortSignal.timeout(20_000),
      });

    let response = await send();
    if (response.status === 503) {
      // Le modèle se réveille : un seul nouvel essai.
      await new Promise((r) => setTimeout(r, 8_000));
      response = await send();
    }
    if (!response.ok) return fallbackResult(`Analyse indisponible (${response.status}) : photo à examiner à la main.`);
    return parseHFResponse(await response.json());
  } catch (err) {
    console.error('[AI Detection]', err);
    return fallbackResult('Analyse indisponible : photo à examiner à la main.');
  }
}

/**
 * Return a non-blocking fallback result when AI detection is unavailable
 */
function fallbackResult(details: string): AIDetectionResult {
  return {
    probability: -1,
    is_ai: false,
    details,
    raw_scores: [],
  };
}

/**
 * Parse the HuggingFace classification response
 * Expected: [{ label: "artificial", score: 0.98 }, { label: "human", score: 0.02 }]
 */
function parseHFResponse(data: { label: string; score: number }[]): AIDetectionResult {
  if (!Array.isArray(data) || data.length === 0) {
    return fallbackResult("Réponse de l'API de détection invalide.");
  }

  const artificialEntry = data.find(
    d => d.label.toLowerCase() === 'artificial' || d.label.toLowerCase() === 'ai'
  );
  const humanEntry = data.find(
    d => d.label.toLowerCase() === 'human' || d.label.toLowerCase() === 'real'
  );

  const aiScore = artificialEntry?.score ?? (1 - (humanEntry?.score ?? 0.5));
  const probability = Math.round(aiScore * 100);

  let details: string;
  if (probability >= 80) {
    details = `Forte probabilité de contenu généré par IA (${probability}%). Motifs synthétiques détectés.`;
  } else if (probability >= 50) {
    details = `Probabilité modérée de contenu IA (${probability}%). Examen humain recommandé.`;
  } else if (probability >= 20) {
    details = `Faible probabilité de contenu IA (${probability}%). Image probablement authentique.`;
  } else {
    details = `Image authentique (${probability}% de probabilité IA). Aucune anomalie détectée.`;
  }

  return {
    probability,
    is_ai: probability >= 50,
    details,
    raw_scores: data,
  };
}

/**
 * Run AI detection on all three verification photos.
 */
export async function runAIDetection(files: {
  cni: File;
  selfie: File;
  portrait: File;
}): Promise<AIVerificationReport> {
  // Run all three analyses in parallel
  const [cniResult, selfieResult, portraitResult] = await Promise.all([
    analyzeImage(files.cni),
    analyzeImage(files.selfie),
    analyzeImage(files.portrait),
  ]);

  const ai_flagged = cniResult.is_ai || selfieResult.is_ai || portraitResult.is_ai;

  return {
    ai_flagged,
    ai_verification_results: {
      cni: cniResult,
      selfie: selfieResult,
      portrait: portraitResult,
    },
  };
}
