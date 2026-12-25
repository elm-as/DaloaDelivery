import { Link } from 'react-router-dom';
import { Clock, MapPin, Store, Wallet } from 'lucide-react';
import { DRIVER_COMMISSION_RATE, driverGainFor, runMinutes } from '../../lib/pricing';

const RUNS_PER_DAY = 8;
const DAYS_PER_MONTH = 26;
const fmt = (n: number) => `${n.toLocaleString('fr-FR')} F`;

const EXAMPLES = [
  { label: 'Course courte', detail: '2 km', Icon: MapPin, gain: driverGainFor(2), minutes: runMinutes(2) },
  { label: 'Course en ville', detail: '5 km', Icon: MapPin, gain: driverGainFor(5), minutes: runMinutes(5) },
  { label: '2 boutiques', detail: '5 km', Icon: Store, gain: driverGainFor(5, 2), minutes: runMinutes(5, 2) },
];
const HERO = EXAMPLES[1];
const PER_DAY = HERO.gain * RUNS_PER_DAY;
const PER_MONTH = Math.round((PER_DAY * DAYS_PER_MONTH) / 1000) * 1000;

const STEPS = [
  { title: 'Votre compte', sub: 'E-mail et mot de passe' },
  { title: 'Vos infos et votre Mobile Money', sub: 'Nom, téléphone, numéro pour vos gains' },
  { title: 'Votre engin et vos zones', sub: 'Moto ou tricycle, les quartiers où vous livrez' },
];

/** Page « Devenir livreur » avant le formulaire : les gains et le temps d'abord, comme dans l'app. */
export function RegistrationIntro({ onStart, onLogin, skipAccount }: { onStart: () => void; onLogin: () => void; skipAccount?: boolean }) {
  const steps = skipAccount ? STEPS.slice(1) : STEPS;
  return (
    <div className="mx-auto max-w-lg space-y-4 px-4 py-6">
      <div className="rounded-3xl border border-[#FFE0B2] bg-[#FFF4E6] px-5 py-7 text-center">
        <p className="text-[11px] font-black tracking-widest text-[#E65100]">LIVREUR À DALOA</p>
        <p className="mt-2 text-5xl font-black tabular-nums text-gray-900">{fmt(HERO.gain)}</p>
        <p className="mt-1 text-[17px] font-semibold text-gray-700">pour {HERO.minutes} min de route ou moins</p>
        <p className="mx-auto mt-4 inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-2 text-[13px] font-semibold text-[#E65100]">
          <Clock className="h-3.5 w-3.5" /> Vous roulez quand vous voulez
        </p>
      </div>

      <div className="divide-y divide-gray-100 rounded-2xl border border-gray-200 bg-white px-4">
        {EXAMPLES.map(({ label, detail, Icon, gain, minutes }) => (
          <div key={label} className="flex min-h-[64px] items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FFF4E6] text-[#E65100]">
              <Icon className="h-[18px] w-[18px]" />
            </span>
            <span className="flex-1">
              <span className="block text-[15px] font-semibold text-gray-900">{label}</span>
              <span className="block text-[13px] text-gray-500">{detail} · {minutes} min</span>
            </span>
            <span className="text-[17px] font-extrabold tabular-nums text-emerald-700">+{fmt(gain)}</span>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5 text-center">
        <p className="text-[13px] font-semibold text-gray-500">{RUNS_PER_DAY} courses par jour</p>
        <p className="text-3xl font-black tabular-nums text-emerald-700">{fmt(PER_DAY)} / jour</p>
        <p className="text-sm font-semibold text-gray-700">soit environ {fmt(PER_MONTH)} par mois</p>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-4">
        <p className="mb-3 text-xs text-gray-500">{steps.length} étapes, environ 5 minutes</p>
        <div className="space-y-3">
          {steps.map((s, i) => (
            <div key={s.title} className="flex items-center gap-3">
              <span className={`flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold ${i === 0 ? 'bg-[#FF9800] text-white' : 'bg-gray-100 text-gray-700'}`}>{i + 1}</span>
              <span>
                <span className="block text-[15px] font-semibold text-gray-900">{s.title}</span>
                <span className="block text-[13px] text-gray-500">{s.sub}</span>
              </span>
            </div>
          ))}
        </div>
      </div>

      <p className="flex items-center justify-center gap-1.5 text-[13px] text-gray-600">
        <Wallet className="h-4 w-4 text-emerald-700" /> Payé sur Mobile Money · {Math.round((1 - DRIVER_COMMISSION_RATE) * 100)} % du prix de la course pour vous
      </p>

      <button type="button" onClick={onStart} className="h-[54px] w-full rounded-2xl bg-[#FF9800] text-base font-bold text-white active:scale-[0.99]">
        Devenir livreur
      </button>
      <Link to="/essai" className="flex h-[54px] w-full items-center justify-center rounded-2xl border border-gray-200 bg-white text-base font-semibold text-gray-900 hover:bg-gray-50">
        Essayer une course{skipAccount ? '' : ', sans compte'}
      </Link>
      {!skipAccount && (
        <button type="button" onClick={onLogin} className="h-11 w-full text-sm font-semibold text-[#E65100]">
          J’ai déjà un compte
        </button>
      )}
      <p className="text-center text-xs text-gray-500">Exemples calculés sur nos tarifs. Ensuite, faites vérifier votre pièce d’identité depuis votre profil.</p>
    </div>
  );
}
