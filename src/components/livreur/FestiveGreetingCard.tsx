import { useState } from 'react';
import { X } from 'lucide-react';
import { festiveKey, festivePhase, festiveYear } from '../../lib/season';

const CLOSED_KEY = 'dd_festive_card_closed';
const SITE = 'https://delivery.daloamarket.com';

/** Boules de Noël suspendues (décor à droite de la carte). */
function Baubles() {
  return (
    <svg aria-hidden viewBox="0 0 96 88" className="h-[88px] w-24 shrink-0">
      {[
        { x: 20, len: 30, r: 11, c: '#E53935' },
        { x: 50, len: 46, r: 13, c: '#43A047' },
        { x: 78, len: 22, r: 10, c: '#FFB300' },
      ].map((b) => (
        <g key={b.x}>
          <line x1={b.x} y1={0} x2={b.x} y2={b.len} stroke="#BDBDBD" strokeWidth={1} />
          <rect x={b.x - 3} y={b.len - 1} width={6} height={4} rx={1} fill="#9E9E9E" />
          <circle cx={b.x} cy={b.len + 3 + b.r} r={b.r} fill={b.c} />
          <circle cx={b.x - b.r / 3} cy={b.len + 3 + b.r / 1.6} r={b.r / 4} fill="#FFFFFF" opacity={0.55} />
        </g>
      ))}
    </svg>
  );
}

/**
 * Carte de vœux du tableau de bord livreur pendant les fêtes : « Joyeux Noël »
 * jusqu'au 26 décembre, puis « Bonne année 2027 ». « Envoyer mes vœux » partage
 * les vœux sur WhatsApp avec le lien pour devenir livreur.
 */
export function FestiveGreetingCard({ firstName }: { firstName?: string }) {
  const phase = festivePhase();
  const key = festiveKey();
  const [closed, setClosed] = useState(() => {
    try {
      return localStorage.getItem(CLOSED_KEY) === key;
    } catch {
      return false;
    }
  });
  if (!phase || closed) return null;

  const year = festiveYear();
  const isNoel = phase === 'noel';
  const name = firstName?.trim();
  const title = isNoel
    ? name ? `Joyeux Noël, ${name} !` : 'Joyeux Noël !'
    : name ? `Bonne année ${year}, ${name} !` : `Bonne année ${year} !`;
  const text = isNoel
    ? 'Merci pour chaque colis livré à Daloa cette année. Roulez prudemment pendant les fêtes.'
    : `Santé, sécurité sur la route et de belles courses en ${year}. Merci d’être là.`;
  const share = isNoel
    ? `Joyeux Noël ! 🎄 Je livre à Daloa avec DaloaDelivery. Tu as une moto ou un vélo ? Inscris-toi : ${SITE}`
    : `Bonne année ${year} ! 🎉 Je livre à Daloa avec DaloaDelivery. Tu as une moto ou un vélo ? Inscris-toi : ${SITE}`;

  const close = () => {
    try {
      localStorage.setItem(CLOSED_KEY, key);
    } catch {
      /* stockage indisponible : fermée pour cette visite */
    }
    setClosed(true);
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#FFE0B2] bg-[#FFF8EE] p-4">
      <button
        type="button"
        onClick={close}
        className="absolute right-1 top-1 flex h-11 w-11 items-center justify-center rounded-full text-gray-500 hover:bg-white"
        aria-label="Fermer la carte de vœux"
      >
        <X className="h-4 w-4" />
      </button>
      <div className="flex items-center gap-3 pr-6">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold tracking-wide text-[#E65100]">{isNoel ? 'NOËL À DALOA' : `NOUVEL AN ${year}`}</p>
          <h2 className="mt-0.5 text-xl font-extrabold leading-tight text-gray-900">{title}</h2>
          <p className="mt-1 text-[14px] leading-snug text-gray-700">{text}</p>
          <a
            href={`https://wa.me/?text=${encodeURIComponent(share)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex h-11 items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 text-sm font-semibold text-gray-900 hover:bg-gray-50"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="h-[18px] w-[18px] fill-[#25D366]">
              <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.4 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.6-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.8s.7-2 1-2.3c.2-.3.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .6l-.4.6-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.4 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2Z" />
            </svg>
            Envoyer mes vœux
          </a>
        </div>
        {isNoel ? (
          <Baubles />
        ) : (
          <div aria-hidden className="relative flex h-[88px] w-24 shrink-0 items-center justify-center">
            <span className="text-[34px] font-black tracking-tight text-[#FF9800]">{year}</span>
            <span className="absolute left-1 top-3 text-lg text-[#FFB300]">✦</span>
            <span className="absolute bottom-4 right-0 text-sm text-[#E53935]">✦</span>
          </div>
        )}
      </div>
    </div>
  );
}
