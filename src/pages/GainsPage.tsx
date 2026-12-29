import { useEffect, useState } from 'react';
import { payoutNetworkLabel } from '../utils/payoutNetwork';
import { useNavigate } from 'react-router-dom';
import { ArrowDownRight, Clock, Smartphone } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useSupabase } from '../hooks/useSupabase';
import { deliveryPersonService } from '../services/deliveryPersonService';
import { getNetAmount } from '../lib/formatUtils';
import { DRIVER_BONUS_PER_STOP, DRIVER_COMMISSION_RATE } from '../lib/pricing';
import { supportWhatsAppUrl } from '../lib/support';
import { LoadingSpinner } from '../components/ui/LoadingSpinner';

type Period = 'day' | 'week' | 'month';
const PERIODS: { key: Period; label: string; title: string; list: string }[] = [
  { key: 'day', label: 'Aujourd’hui', title: 'Gagné aujourd’hui', list: 'COURSES DU JOUR' },
  { key: 'week', label: 'Semaine', title: 'Gagné cette semaine', list: 'COURSES DE LA SEMAINE' },
  { key: 'month', label: 'Mois', title: 'Gagné ce mois-ci', list: 'COURSES DU MOIS' },
];

const fmt = (n: number) => `${Math.round(n).toLocaleString('fr-FR')} F`;

function periodStart(p: Period): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  if (p === 'week') d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  if (p === 'month') d.setDate(1);
  return d;
}

const beforeParen = (s?: string | null) => String(s || '').split(' (')[0].trim();
const inParen = (s?: string | null) => String(s || '').match(/\(([^)]+)\)\s*$/)?.[1]?.trim() || beforeParen(s);

interface Run { id: string; net: number; bonus: number; label: string; grouped: boolean; at: string }
interface Payout { id: string; amount: number; status: string; created_at: string }

const PAYOUT_STATUS: Record<string, { label: string; cls: string }> = {
  paid: { label: 'Versé', cls: 'bg-emerald-50 text-emerald-700' },
  completed: { label: 'Versé', cls: 'bg-emerald-50 text-emerald-700' },
  pending: { label: 'En attente', cls: 'bg-[#FFF4E6] text-[#E65100]' },
  processing: { label: 'En cours', cls: 'bg-[#FFF4E6] text-[#E65100]' },
  failed: { label: 'Échoué', cls: 'bg-red-50 text-red-700' },
};

/**
 * Gains du livreur (maquette LivGains), mêmes calculs que l'écran Gains de l'app :
 * part du livreur = prix − commission, solde = gains livrés − versements payés ou en cours.
 */
export default function GainsPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useSupabase();
  const [driver, setDriver] = useState<any>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [period, setPeriod] = useState<Period>('day');
  const [runs, setRuns] = useState<Run[] | null>(null);
  const [stats, setStats] = useState<{ balance: number; pending: number; inProgress: number; lifetime: number; count: number } | null>(null);
  const [payouts, setPayouts] = useState<Payout[]>([]);

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      navigate('/login', { replace: true });
      return;
    }
    deliveryPersonService.getDeliveryPersonByUserId(user.id).then((d) => {
      if (!d) navigate('/devenir-livreur', { replace: true });
      else setDriver(d);
    }).catch(() => setLoadFailed(true));
  }, [user, authLoading, navigate, attempt]);

  // Solde et versements
  useEffect(() => {
    if (!driver || !user) return;
    (async () => {
      const db = supabase as any;
      const [delivered, active, pays] = await Promise.all([
        db.from('delivery_assignments').select('delivery_price').eq('delivery_person_id', driver.id).eq('status', 'delivered'),
        db.from('delivery_assignments').select('delivery_price').eq('delivery_person_id', driver.id).in('status', ['accepted', 'picked_up', 'in_transit']),
        db.from('payouts').select('id, amount, status, created_at').eq('user_id', driver.user_id || user.id).eq('type', 'delivery').order('created_at', { ascending: false }),
      ]);
      const netOf = (rows: any[]) => (rows || []).reduce((s, r) => s + getNetAmount(Number(r.delivery_price) || 0), 0);
      const list = ((pays.data || []) as Payout[]);
      const sumBy = (st: string[]) => list.filter((p) => st.includes(p.status)).reduce((s, p) => s + (Number(p.amount) || 0), 0);
      const lifetime = netOf(delivered.data);
      const pending = sumBy(['pending', 'processing']);
      setStats({
        balance: Math.max(0, lifetime - sumBy(['paid', 'completed']) - pending),
        pending,
        inProgress: netOf(active.data),
        lifetime,
        count: (delivered.data || []).length,
      });
      setPayouts(list.slice(0, 20));
    })();
  }, [driver, user]);

  // Courses de la période
  useEffect(() => {
    if (!driver) return;
    setRuns(null);
    (supabase as any)
      .from('delivery_assignments')
      .select('id, delivery_price, delivered_at, pickup_location, dropoff_location, is_grouped, group_total_stops, is_express')
      .eq('delivery_person_id', driver.id)
      .eq('status', 'delivered')
      .gte('delivered_at', periodStart(period).toISOString())
      .order('delivered_at', { ascending: false })
      .then(({ data }: { data: any[] | null }) => {
        setRuns(
          (data || []).map((r) => {
            const stops = r.is_grouped ? Math.max(1, Number(r.group_total_stops) || 1) : 1;
            return {
              id: r.id,
              net: getNetAmount(Number(r.delivery_price) || 0),
              bonus: stops > 1 ? (stops - 1) * DRIVER_BONUS_PER_STOP : 0,
              label: `${stops > 1 ? `${stops} boutiques` : r.is_express ? 'Express' : beforeParen(r.pickup_location) || 'Course'} vers ${inParen(r.dropoff_location) || 'le client'}`,
              grouped: stops > 1,
              at: r.delivered_at,
            };
          })
        );
      });
  }, [driver, period]);

  if (loadFailed && !driver) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
        <p className="text-base text-gray-700">Impossible de charger vos gains. Vérifiez votre connexion.</p>
        <button
          type="button"
          onClick={() => { setLoadFailed(false); setAttempt((n) => n + 1); }}
          className="min-h-[44px] rounded-2xl bg-primary px-5 text-sm font-semibold text-white"
        >
          Réessayer
        </button>
      </div>
    );
  }

  if (authLoading || !driver) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <LoadingSpinner />
      </div>
    );
  }

  const meta = PERIODS.find((p) => p.key === period)!;
  const list = runs || [];
  const total = list.reduce((s, r) => s + r.net, 0);
  const bonus = list.reduce((s, r) => s + r.bonus, 0);
  const share = Math.round((1 - DRIVER_COMMISSION_RATE) * 100);
  const network = payoutNetworkLabel(driver.payout_network);

  return (
    <div className="mx-auto max-w-xl space-y-4 bg-[#F8F9FA] px-4 pb-8 pt-4">
      <h1 className="text-2xl font-extrabold text-gray-900">Gains</h1>

      <div className="grid grid-cols-3 gap-1 rounded-2xl bg-gray-100 p-1" role="tablist">
        {PERIODS.map((p) => (
          <button
            key={p.key}
            type="button"
            role="tab"
            aria-selected={period === p.key}
            onClick={() => setPeriod(p.key)}
            className={`h-10 rounded-xl text-sm font-semibold ${period === p.key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-600'}`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5 text-center">
        <p className="text-[13px] text-gray-500">
          {meta.title} · {list.length} course{list.length > 1 ? 's' : ''}
        </p>
        <p className="mt-1 text-4xl font-black tabular-nums text-emerald-700">{runs ? fmt(total) : '…'}</p>
        {bonus > 0 && <p className="mt-1 text-[13px] text-emerald-700">dont {fmt(bonus)} de bonus arrêts groupés</p>}
      </div>

      {stats && stats.pending > 0 && (
        <div className="flex items-center gap-3 rounded-2xl border border-gray-200 bg-white p-3.5 text-[13px] text-gray-700">
          <Clock className="h-[18px] w-[18px] shrink-0 text-[#E65100]" />
          Versement de {fmt(stats.pending)} en cours vers votre Mobile Money.
        </div>
      )}

      <div className="rounded-2xl border border-[#FFE0B2] bg-[#FFF4E6] p-4">
        <p className="text-[13px] text-gray-700">Solde à recevoir</p>
        <p className="text-3xl font-black tabular-nums text-gray-900">{stats ? fmt(stats.balance) : '…'}</p>
        <p className="mt-1 text-[13px] text-gray-700">
          Votre part ({share} % de chaque course) est versée automatiquement dès le code client validé.
          {stats && stats.inProgress > 0 ? ` ${fmt(stats.inProgress)} arriveront avec vos courses en cours.` : ''}
        </p>
        <button
          type="button"
          onClick={() => navigate('/dashboard/profil/payout')}
          className="mt-3 flex min-h-[48px] w-full items-center gap-3 rounded-xl bg-white px-3 text-left"
        >
          <Smartphone className="h-[18px] w-[18px] shrink-0 text-[#E65100]" />
          <span className="min-w-0 flex-1 truncate text-sm text-gray-900">
            {network && driver.payout_number ? `Versé sur ${network} · ${driver.payout_number}` : 'Ajouter un compte Wave, Orange ou MTN'}
          </span>
          <span className="text-sm font-semibold text-[#E65100]">{network ? 'Modifier' : 'Ajouter'}</span>
        </button>
        {stats && stats.balance > 0 && (
          <a
            href={supportWhatsAppUrl(`Bonjour, j'ai ${fmt(stats.balance)} de gains de livraison non encore versés.`)}
            target="_blank"
            rel="noreferrer"
            className="tap-target mt-2 block text-center text-xs text-gray-600"
          >
            Rien reçu sous 24 h ? <span className="font-semibold text-[#E65100]">Prévenir le support</span>
          </a>
        )}
      </div>

      <section>
        <p className="mb-2 px-1 text-xs font-bold tracking-wide text-gray-500">{meta.list}</p>
        <div className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white">
          {runs && list.length === 0 && <p className="p-4 text-center text-[13px] text-gray-500">Aucune course livrée sur cette période.</p>}
          {list.map((r) => (
            <button key={r.id} type="button" onClick={() => navigate(`/course/${r.id}`)} className="flex min-h-[60px] w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-gray-50">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] text-gray-900">{r.label}</span>
                <span className="block text-xs text-gray-500">
                  {period === 'day'
                    ? new Date(r.at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }).replace(':', ' h ')
                    : new Date(r.at).toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' })}
                  {r.grouped ? ' · groupée' : ''}
                </span>
              </span>
              <span className="text-[15px] font-bold tabular-nums text-emerald-700">+{fmt(r.net)}</span>
            </button>
          ))}
        </div>
      </section>

      <section>
        <p className="mb-2 px-1 text-xs font-bold tracking-wide text-gray-500">VERSEMENTS</p>
        <div className="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200 bg-white">
          {payouts.length === 0 && <p className="p-4 text-center text-[13px] text-gray-500">Aucun versement pour le moment.</p>}
          {payouts.map((p) => {
            const st = PAYOUT_STATUS[p.status] || { label: p.status, cls: 'bg-gray-100 text-gray-700' };
            return (
              <div key={p.id} className="flex min-h-[56px] items-center gap-3 px-4 py-2.5">
                <ArrowDownRight className="h-4 w-4 text-emerald-700" />
                <span className="flex-1">
                  <span className="block text-[15px] tabular-nums text-gray-900">{fmt(Number(p.amount) || 0)}</span>
                  <span className="block text-xs text-gray-500">{new Date(p.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                </span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${st.cls}`}>{st.label}</span>
              </div>
            );
          })}
        </div>
      </section>

      {stats && (
        <p className="text-center text-xs text-gray-500">
          Depuis le début : {fmt(stats.lifetime)} sur {stats.count} course{stats.count > 1 ? 's' : ''}
        </p>
      )}
    </div>
  );
}
