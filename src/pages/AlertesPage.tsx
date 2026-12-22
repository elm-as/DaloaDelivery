import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, BatteryCharging, BellOff, BellRing, Check, Share, Smartphone, Sun, Volume2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { useSupabase } from '../hooks/useSupabase';
import { isWakeLockSupported } from '../hooks/useWakeLock';
import { enableDeliveryWebPush, getPushState, sendTestAlert, type PushState } from '../lib/pushNotifications';
import { playCourseSound } from '../lib/courseSound';
import { readKeepAwake, writeKeepAwake } from '../lib/driverEvents';

const HEADINGS: Record<PushState, { title: string; text: string }> = {
  active: {
    title: 'Alertes activées',
    text: 'Quand vous êtes en ligne, ce téléphone vous prévient des nouvelles courses, même page fermée.',
  },
  off: {
    title: 'Alertes désactivées',
    text: 'Sans elles, vous ne voyez les nouvelles courses que si cette page est ouverte.',
  },
  blocked: {
    title: 'Alertes bloquées',
    text: 'Votre navigateur bloque les notifications de DaloaDelivery. Il faut les autoriser à la main.',
  },
  install: {
    title: 'Ajoutez d’abord le site à l’écran d’accueil',
    text: 'Sur iPhone, les alertes marchent seulement quand DaloaDelivery est ouvert depuis son icône.',
  },
  unsupported: {
    title: 'Ce navigateur ne gère pas les alertes',
    text: 'Ouvrez delivery.daloamarket.com dans Chrome (Android) ou Safari (iPhone).',
  },
};

function Steps({ items }: { items: ReactNode[] }) {
  return (
    <ol className="mt-4 space-y-3">
      {items.map((item, i) => (
        <li key={i} className="flex items-start gap-3 text-sm text-gray-800">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FFF4E6] text-xs font-bold text-[#E65100]">
            {i + 1}
          </span>
          <span className="pt-0.5">{item}</span>
        </li>
      ))}
    </ol>
  );
}

/** Réglage des alertes de courses : une seule chose à faire à la fois selon l'état du téléphone. */
export default function AlertesPage() {
  const navigate = useNavigate();
  const { user, loading } = useSupabase();
  const [state, setState] = useState<PushState | null>(null);
  const [busy, setBusy] = useState(false);
  const [awake, setAwake] = useState(readKeepAwake);

  const refresh = useCallback(() => {
    void getPushState().then(setState);
  }, []);

  useEffect(() => {
    if (!loading && !user) navigate('/login');
  }, [loading, user, navigate]);

  // L'autorisation peut changer dans les réglages : on relit au retour sur la page.
  useEffect(() => {
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  }, [refresh]);

  const enable = async () => {
    if (!user) return;
    setBusy(true);
    const ok = await enableDeliveryWebPush(user.id);
    setBusy(false);
    refresh();
    if (ok) toast.success('Alertes activées');
    else if ('Notification' in window && Notification.permission === 'granted') {
      toast.error('Le téléphone n’a pas pu être enregistré. Vérifiez votre connexion et réessayez.');
    }
  };

  const test = async () => {
    setBusy(true);
    playCourseSound();
    const result = await sendTestAlert();
    setBusy(false);
    if (result === 'server') toast.success('Verrouillez votre écran : l’alerte arrive dans quelques secondes.', { duration: 6000 });
    else if (result === 'local') toast.success('Une notification d’essai vient de s’afficher.');
    else toast.error('L’essai n’a pas marché. Réessayez dans une minute.');
  };

  if (!state) return null;
  const heading = HEADINGS[state];
  const active = state === 'active';

  return (
    <div className="mx-auto min-h-screen max-w-xl bg-[#F8F9FA] pb-24">
      <header className="flex items-center gap-2 border-b border-gray-100 bg-white px-3 py-3">
        <button
          type="button"
          onClick={() => navigate('/dashboard')}
          aria-label="Retour"
          className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-gray-100"
        >
          <ArrowLeft className="h-5 w-5 text-gray-700" />
        </button>
        <h1 className="text-lg font-bold text-gray-900">Alertes de courses</h1>
      </header>

      <div className="space-y-4 p-4">
        <section className="rounded-2xl border border-gray-100 bg-white p-5">
          <span
            className={`flex h-12 w-12 items-center justify-center rounded-2xl ${
              active ? 'bg-emerald-50 text-emerald-700' : 'bg-[#FFF4E6] text-[#E65100]'
            }`}
          >
            {active ? <Check className="h-6 w-6" strokeWidth={2.5} /> : state === 'install' ? <Smartphone className="h-6 w-6" /> : <BellOff className="h-6 w-6" />}
          </span>
          <h2 className="mt-3 text-xl font-bold text-gray-900">{heading.title}</h2>
          <p className="mt-1 text-sm leading-relaxed text-gray-600">{heading.text}</p>

          {state === 'blocked' && (
            <Steps
              items={[
                'Touchez l’icône à gauche de l’adresse du site, en haut de l’écran.',
                'Ouvrez « Autorisations », puis « Notifications ».',
                'Choisissez « Autoriser » et revenez ici.',
              ]}
            />
          )}
          {state === 'install' && (
            <Steps
              items={[
                <>Dans Safari, touchez <Share className="inline h-4 w-4 text-[#E65100]" /> Partager.</>,
                'Choisissez « Sur l’écran d’accueil », puis « Ajouter ».',
                'Ouvrez DaloaDelivery depuis la nouvelle icône et revenez sur cette page.',
              ]}
            />
          )}

          {state === 'off' && (
            <button
              type="button"
              onClick={enable}
              disabled={busy}
              className="mt-5 flex h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#FF9800] text-base font-bold text-white disabled:opacity-60"
            >
              <BellRing className="h-5 w-5" />
              {busy ? 'Activation…' : 'Activer les alertes'}
            </button>
          )}
          {active && (
            <button
              type="button"
              onClick={test}
              disabled={busy}
              className="mt-5 flex h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#FFF4E6] text-base font-bold text-[#E65100] disabled:opacity-60"
            >
              <Volume2 className="h-5 w-5" />
              {busy ? 'Envoi…' : 'Essayer une alerte'}
            </button>
          )}
        </section>

        {isWakeLockSupported() && (
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-gray-100 bg-white p-4">
            <Sun className="h-5 w-5 shrink-0 text-gray-600" />
            <span className="flex-1">
              <span className="block text-sm font-bold text-gray-900">Garder l’écran allumé en ligne</span>
              <span className="block text-xs text-gray-600">Le plus sûr pour ne rien rater, surtout moto branchée.</span>
            </span>
            <input
              type="checkbox"
              checked={awake}
              onChange={(e) => {
                setAwake(e.target.checked);
                writeKeepAwake(e.target.checked);
              }}
              className="h-6 w-6 accent-[#FF9800]"
            />
          </label>
        )}

        {/Android/i.test(navigator.userAgent) && (
          <section className="flex gap-3 rounded-2xl border border-gray-100 bg-white p-4">
            <BatteryCharging className="h-5 w-5 shrink-0 text-gray-600" />
            <div>
              <h3 className="text-sm font-bold text-gray-900">Les alertes arrivent en retard ?</h3>
              <p className="mt-1 text-xs leading-relaxed text-gray-600">
                Certains téléphones (Tecno, Infinix, Itel, Xiaomi) endorment Chrome. Dans Réglages, Applications, Chrome,
                Batterie, choisissez « Sans restriction ».
              </p>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
