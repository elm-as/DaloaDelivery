import type { Handler } from '@netlify/functions';
import { InferenceClient } from '@huggingface/inference';

/**
 * Analyse d'une photo de vérification livreur (image générée par IA ou non).
 * Réservée aux comptes connectés : la clé Hugging Face est payée par nous.
 */
const MODEL = 'umm-maybe/AI-image-detector';
const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
const TIMEOUT_MS = 9000;

// Une vérification envoie trois photos. Garde-fou par instance de fonction.
const MAX_PER_HOUR = 15;
const recentCalls = new Map<string, number[]>();

function isOverLimit(userId: string): boolean {
  const since = Date.now() - 3600_000;
  const calls = (recentCalls.get(userId) ?? []).filter((t) => t > since);
  if (calls.length >= MAX_PER_HOUR) return true;
  recentCalls.set(userId, [...calls, Date.now()]);
  return false;
}

/** Vérifie le jeton auprès de Supabase et renvoie l'identifiant du compte. */
async function getUserId(authorization: string | undefined): Promise<string | null> {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || !authorization?.startsWith('Bearer ')) return null;
  const res = await fetch(`${url}/auth/v1/user`, {
    headers: { apikey: key, Authorization: authorization },
    signal: AbortSignal.timeout(5000),
  });
  if (!res.ok) return null;
  const user = (await res.json()) as { id?: string };
  return user.id ?? null;
}

const reply = (statusCode: number, body: unknown) => ({
  statusCode,
  headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  body: JSON.stringify(body),
});

export const handler: Handler = async (event) => {
  if (event.httpMethod !== 'POST') return reply(405, { error: 'Méthode non autorisée' });

  try {
    const userId = await getUserId(event.headers.authorization);
    if (!userId) return reply(401, { error: 'Connectez-vous pour envoyer vos photos.' });
    if (isOverLimit(userId)) return reply(429, { error: 'Trop de photos envoyées, réessayez plus tard.' });

    // VITE_HF_TOKEN : ancien nom, à renommer HF_TOKEN sur Netlify. Le préfixe
    // VITE_ est réservé à ce qui peut être public.
    const token = process.env.HF_TOKEN || process.env.VITE_HF_TOKEN;
    if (!token) return reply(503, { error: 'Analyse indisponible' });

    let imageBase64: unknown;
    try {
      imageBase64 = JSON.parse(event.body || '{}').imageBase64;
    } catch {
      return reply(400, { error: 'Requête illisible' });
    }
    const match = typeof imageBase64 === 'string' && /^data:image\/(?:jpeg|png|webp);base64,/.exec(imageBase64);
    if (!match) return reply(400, { error: 'Photo JPEG, PNG ou WebP attendue' });

    const bytes = Buffer.from((imageBase64 as string).slice(match[0].length), 'base64');
    if (bytes.length === 0 || bytes.length > MAX_IMAGE_BYTES) return reply(413, { error: 'Photo trop lourde' });

    const result = await new InferenceClient(token).imageClassification(
      { data: new Blob([new Uint8Array(bytes)]), model: MODEL },
      { signal: AbortSignal.timeout(TIMEOUT_MS) }
    );
    return reply(200, result);
  } catch (error) {
    // Le détail reste dans les journaux : il peut contenir des informations du prestataire.
    console.error('[analyze-image]', error instanceof Error ? error.message : error);
    return reply(503, { error: 'Analyse indisponible' });
  }
};
