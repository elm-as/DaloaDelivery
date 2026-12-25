import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronLeft, GraduationCap, MessageCircle, Navigation, Phone, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { haptic } from '../lib/haptics';
import { calculateDeliveryFee, driverGainFor, runMinutes } from '../lib/pricing';
import { supportWhatsAppUrl } from '../lib/support';
import { useSupabase } from '../hooks/useSupabase';
import { useSEO } from '../hooks/useSEO';

type Stage = 'offer' | 'pickup' | 'delivery' | 'done';

// Course inventée, comme dans l'app (src/components/training/trainingRun.ts).
const KM = 4;
const GAIN = `${driverGainFor(KM).toLocaleString('fr-FR')} F`;
const PRICE = `${calculateDeliveryFee(KM).toLocaleString('fr-FR')} F`;
const CODES = { pickup: '482915', delivery: '730264' };
const DONE_STEPS: Record<Stage, number> = { offer: 0, pickup: 0, delivery: 1, done: 2 };

const PRIMARY = 'flex h-[54px] w-full items-center justify-center rounded-2xl bg-[#FF9800] text-base font-bold text-white hover:bg-[#FB8C00] disabled:opacity-50';
const SECONDARY = 'flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-900 hover:bg-gray-50';
const LINK = 'h-11 w-full text-sm font-semibold text-[#E65100]';

/**
 * Course d'essai : tout le parcours du livreur, sans compte, sans vraie commande
 * et à toute heure. Aucun appel au serveur.
 */
export default function EssaiPage() {
  const navigate = useNavigate();
  const { user } = useSupabase();
  const [stage, setStage] = useState<Stage>('offer');
  const [codeOpen, setCodeOpen] = useState(false);
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);

  useSEO('Course d’essai', {
    description: 'Essayez une course de livraison à Daloa sans compte : accepter, récupérer le colis, livrer et valider les codes.',
  });

  const isPickup = stage !== 'delivery';
  const expected = isPickup ? CODES.pickup : CODES.delivery;

  const go = (next: Stage) => {
    haptic('success');
    setStage(next);
    setCodeOpen(false);
    setCode('');
    setError(false);
  };

  const closeCode = () => {
    setCodeOpen(false);
    setCode('');
    setError(false);
  };

  const submitCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (code !== expected) {
      haptic('error');
      setError(true);
      return;
    }
    go(isPickup ? 'delivery' : 'done');
  };

  const contact = (who: string) => (
    <div className="mt-4 flex gap-2">
      <button type="button" className={SECONDARY} onClick={() => toast(`Pendant une vraie course, ce bouton appelle ${who}.`)}>
        <Phone className="h-4 w-4 text-emerald-700" /> Appeler
      </button>
      <button type="button" className={SECONDARY} onClick={() => toast('Pendant une vraie course, ce bouton ouvre l’itinéraire.')}>
        <Navigation className="h-4 w-4 text-[#0066CC]" /> GPS
      </button>
    </div>
  );

  return (
    <div className="mx-auto max-w-lg px-4 py-4">
      <div className="flex items-center gap-1">
        <button type="button" onClick={() => navigate(user ? '/dashboard' : '/devenir-livreur')} aria-label="Retour" className="-ml-2 flex h-11 w-11 items-center justify-center rounded-full text-gray-900 hover:bg-gray-100">
          <ChevronLeft className="h-6 w-6" />
        </button>
        <h1 className="text-base font-bold text-gray-900">Course d’essai</h1>
      </div>
      <div className="mt-2 flex gap-1" role="img" aria-label={`${DONE_STEPS[stage]} étape sur 2`}>
        {[0, 1].map((i) => (
          <span key={i} className={`h-1.5 flex-1 rounded-full ${i < DONE_STEPS[stage] ? 'bg-emerald-700' : i === DONE_STEPS[stage] ? 'bg-[#FF9800]' : 'bg-gray-200'}`} />
        ))}
      </div>

      <p className="mt-4 flex items-center gap-2 rounded-xl border border-[#FFE0B2] bg-[#FFF4E6] p-3 text-[13px] text-gray-700">
        <GraduationCap className="h-[18px] w-[18px] shrink-0 text-[#E65100]" /> Exercice : ni vrai client, ni vrai argent.
      </p>

      <div className="mt-4 rounded-2xl border border-gray-200 bg-white p-4">
        {stage === 'offer' && (
          <>
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-2xl font-extrabold text-gray-900">Une course arrive</h2>
              <span className="text-[22px] font-extrabold tabular-nums text-emerald-700">{GAIN}</span>
            </div>
            <ol className="mt-4 space-y-3">
              <li className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#FF9800] text-xs font-bold text-white">1</span>
                <span>
                  <span className="block text-[15px] font-semibold text-gray-900">Boutique Exemple</span>
                  <span className="block text-[13px] text-gray-600">Commerce, près de la grande mosquée</span>
                </span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0066CC] text-xs font-bold text-white">C</span>
                <span>
                  <span className="block text-[15px] font-semibold text-gray-900">Client Exemple</span>
                  <span className="block text-[13px] text-gray-600">Tazibouo, portail bleu, après la pharmacie</span>
                </span>
              </li>
            </ol>
            <p className="my-4 text-[13px] text-gray-500">{KM} km · environ {runMinutes(KM)} min · livraison payée {PRICE}</p>
            <button type="button" className={PRIMARY} onClick={() => go('pickup')}>Accepter la course</button>
          </>
        )}

        {stage === 'pickup' && (
          <>
            <p className="text-[13px] text-gray-500">Récupérer à la boutique</p>
            <h2 className="text-2xl font-extrabold text-gray-900">Boutique Exemple</h2>
            <p className="text-sm text-gray-700">Commerce, près de la grande mosquée</p>
            {contact('le vendeur')}
            <button type="button" className={`${PRIMARY} mt-4`} onClick={() => setCodeOpen(true)}>Je suis arrivé : code du vendeur</button>
          </>
        )}

        {stage === 'delivery' && (
          <>
            <p className="text-[13px] text-gray-500">Colis récupéré · en route vers le client</p>
            <h2 className="text-2xl font-extrabold text-gray-900">Client Exemple · Tazibouo</h2>
            <p className="text-sm text-gray-700">Portail bleu, après la pharmacie</p>
            {contact('le client')}
            <p className="mt-3 text-[13px] text-gray-500">Si le client paie en espèces, le montant à encaisser s’affiche ici en gros.</p>
            <button type="button" className={`${PRIMARY} mt-4`} onClick={() => setCodeOpen(true)}>Code du client</button>
          </>
        )}

        {stage === 'done' && (
          <>
            <p className="text-[13px] text-gray-500">Course d’essai réussie</p>
            <h2 className="text-2xl font-extrabold text-gray-900">Vous savez livrer</h2>
            <p className="text-sm text-gray-700">Une vraie course comme celle-ci vous rapporte {GAIN}, versés sur votre Mobile Money.</p>
            <a
              href={supportWhatsAppUrl('Bonjour, j’ai fait la course d’essai DaloaDelivery. Mon avis : ')}
              target="_blank"
              rel="noopener noreferrer"
              className={`${SECONDARY} mt-4`}
            >
              <MessageCircle className="h-4 w-4 text-emerald-700" /> Donner mon avis
            </a>
            <button type="button" className={`${PRIMARY} mt-3`} onClick={() => navigate(user ? '/dashboard' : '/devenir-livreur')}>
              {user ? 'Voir les vraies courses' : 'Devenir livreur'}
            </button>
            <button type="button" className={LINK} onClick={() => go('offer')}>Recommencer</button>
          </>
        )}
      </div>

      {codeOpen && (
        <div className="fixed inset-0 z-[500] flex items-end justify-center bg-black/50 sm:items-center sm:p-4" onClick={closeCode}>
          <form
            role="dialog"
            aria-modal="true"
            aria-labelledby="essai-code-titre"
            onSubmit={submitCode}
            onClick={(e) => e.stopPropagation()}
            onKeyDown={(e) => e.key === 'Escape' && closeCode()}
            className="w-full max-w-md rounded-t-3xl bg-white p-5 sm:rounded-3xl"
          >
            <div className="flex items-center justify-between">
              <h3 id="essai-code-titre" className="text-lg font-bold text-gray-900">{isPickup ? 'Code du vendeur' : 'Code du client'}</h3>
              <button type="button" onClick={closeCode} aria-label="Fermer" className="flex h-11 w-11 items-center justify-center rounded-full bg-gray-100 text-gray-600">
                <X className="h-5 w-5" />
              </button>
            </div>
            <label htmlFor="essai-code" className="mt-2 block text-sm text-gray-700">
              Pour cet essai, {isPickup ? 'le vendeur' : 'le client'} vous donne le code{' '}
              <span className="whitespace-nowrap font-bold tabular-nums text-gray-900">{expected.slice(0, 3)} {expected.slice(3)}</span>.
            </label>
            <input
              id="essai-code"
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              value={code}
              onChange={(e) => {
                setCode(e.target.value.replace(/\D/g, '').slice(0, 6));
                setError(false);
              }}
              placeholder="000000"
              aria-invalid={error}
              className={`mt-3 w-full rounded-xl border-2 px-4 py-3 text-center text-2xl font-bold tracking-widest focus:outline-none ${error ? 'border-red-600' : 'border-gray-200 focus:border-[#FF9800]'}`}
            />
            {error && <p role="alert" className="mt-2 text-center text-[13px] text-red-600">Code incorrect. Recopiez le code affiché au-dessus.</p>}
            <p className="my-3 text-center text-xs text-gray-500">
              Pendant une vraie course, restez à moins de 100 m {isPickup ? 'de la boutique' : 'du client et prenez une photo de la remise'}.
            </p>
            <button type="submit" disabled={code.length !== 6} className={PRIMARY}>
              {isPickup ? 'Valider la récupération' : 'Livraison terminée'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
