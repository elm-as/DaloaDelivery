import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { BellRing } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useSupabase } from '../../hooks/useSupabase';
import { useWakeLock } from '../../hooks/useWakeLock';
import { deliveryPersonService } from '../../services/deliveryPersonService';
import { deliveryOrderService, type DeliveryRequest } from '../../services/deliveryOrderService';
import { startRinging, stopRinging, unlockCourseSoundOnFirstTouch } from '../../lib/courseSound';
import { refreshDeliveryWebPush } from '../../lib/pushNotifications';
import { DRIVER_COURSES_CHANGED, DRIVER_STATUS_CHANGED, readKeepAwake } from '../../lib/driverEvents';
import { formatPrice, getNetAmount } from '../../lib/formatUtils';
import { isCurfewActive } from '../../utils/security';

const POLL_MS = 25_000;

async function notifyInBackground(course: DeliveryRequest) {
  if (!('serviceWorker' in navigator) || !('Notification' in window) || Notification.permission !== 'granted') return;
  const registration = await navigator.serviceWorker.getRegistration();
  await registration?.showNotification(`Course disponible · ${formatPrice(getNetAmount(course.proposed_price))} pour vous`, {
    body: `Retrait : ${course.pickup_location}\nLivraison : ${course.dropoff_location}`,
    icon: '/android-chrome-192x192.png',
    badge: '/notification-badge.png',
    // Même étiquette que la notification du serveur : l'une remplace l'autre, pas de doublon.
    tag: `delivery-open-${course.id}`,
    data: { url: `/course/${course.id}` },
  });
}

/**
 * Veille des courses pour le livreur en ligne, sur toutes les pages du site.
 * Le temps réel prévient tout de suite ; une relecture régulière rattrape les
 * coupures de réseau. La notification du serveur prend le relais page fermée.
 */
export function CourseAlertWatcher() {
  const { user } = useSupabase();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [watching, setWatching] = useState(false);
  const [keepAwake, setKeepAwake] = useState(readKeepAwake);
  const [offer, setOffer] = useState<DeliveryRequest | null>(null);
  const known = useRef<Set<string> | null>(null);
  const checking = useRef(false);

  useWakeLock(watching && keepAwake);

  useEffect(() => unlockCourseSoundOnFirstTouch(), []);

  // Le livreur est-il en ligne et validé ? Relu à chaque changement d'état.
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setKeepAwake(readKeepAwake());
      if (!user?.id) {
        setWatching(false);
        return;
      }
      try {
        const driver = await deliveryPersonService.getDeliveryPersonByUserId(user.id);
        if (cancelled) return;
        setWatching(!!driver?.is_available && !!driver.is_verified);
        if (driver) void refreshDeliveryWebPush(user.id);
      } catch {
        // Réseau instable : on garde l'état connu.
      }
    };
    void load();
    window.addEventListener(DRIVER_STATUS_CHANGED, load);
    return () => {
      cancelled = true;
      window.removeEventListener(DRIVER_STATUS_CHANGED, load);
    };
  }, [user?.id]);

  const check = useCallback(async () => {
    if (checking.current || isCurfewActive()) return;
    checking.current = true;
    try {
      const courses = await deliveryOrderService.getPendingRequests();
      const before = known.current;
      known.current = new Set(courses.map((c) => c.id));
      setOffer((current) => (current && !courses.some((c) => c.id === current.id) ? null : current));

      // Première lecture : les courses déjà là sont visibles dans la liste.
      if (!before) return;
      const fresh = courses.filter((c) => !before.has(c.id));
      if (fresh.length > 0 || courses.length !== before.size) {
        window.dispatchEvent(new Event(DRIVER_COURSES_CHANGED));
      }
      if (fresh.length === 0) return;

      const best = [...fresh].sort((a, b) => b.proposed_price - a.proposed_price)[0];
      setOffer(best);
      startRinging();
      if (document.visibilityState !== 'visible') await notifyInBackground(best).catch(() => undefined);
    } catch {
      // On réessaie au prochain passage.
    } finally {
      checking.current = false;
    }
  }, []);

  useEffect(() => {
    if (!watching) {
      known.current = null;
      setOffer(null);
      return;
    }
    void check();
    const channel = supabase
      .channel(`driver_course_alerts_${Date.now()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'delivery_assignments' }, () => void check())
      .subscribe();
    const timer = window.setInterval(() => void check(), POLL_MS);
    const onWake = () => {
      if (document.visibilityState === 'visible') void check();
    };
    document.addEventListener('visibilitychange', onWake);
    window.addEventListener('online', onWake);
    return () => {
      void supabase.removeChannel(channel);
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onWake);
      window.removeEventListener('online', onWake);
    };
  }, [watching, check]);

  useEffect(() => {
    if (!offer) stopRinging();
  }, [offer]);
  useEffect(() => stopRinging, []);

  // La course est ouverte (par la notification par exemple) : plus besoin de sonner.
  useEffect(() => {
    if (offer && pathname === `/course/${offer.id}`) setOffer(null);
  }, [offer, pathname]);

  return (
    <AnimatePresence>
      {offer && (
        <div className="fixed inset-0 z-[90] flex items-end justify-center bg-black/40 sm:items-center sm:p-4">
          <motion.div
            role="alertdialog"
            aria-labelledby="course-alert-title"
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="w-full max-w-md rounded-t-3xl bg-white p-5 pb-[calc(20px+env(safe-area-inset-bottom))] sm:rounded-3xl"
          >
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FFF4E6] text-[#E65100]">
                <BellRing className="h-5 w-5" strokeWidth={2} />
              </span>
              <h2 id="course-alert-title" className="flex-1 text-lg font-bold text-gray-900">Nouvelle course</h2>
              <p className="text-right">
                <span className="block text-2xl font-black leading-none tabular-nums text-emerald-700">
                  +{formatPrice(getNetAmount(offer.proposed_price))}
                </span>
                <span className="text-xs text-gray-500">pour vous</span>
              </p>
            </div>
            <dl className="mt-4 space-y-3 rounded-2xl bg-[#F8F9FA] p-4 text-sm">
              <div>
                <dt className="text-xs text-gray-500">Retrait</dt>
                <dd className="font-semibold text-gray-900">{offer.pickup_location}</dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Livraison</dt>
                <dd className="font-semibold text-gray-900">{offer.dropoff_location}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => navigate(`/course/${offer.id}`)}
              className="mt-4 h-[54px] w-full rounded-2xl bg-[#FF9800] text-base font-bold text-white active:scale-[0.99]"
            >
              Voir la course
            </button>
            <button type="button" onClick={() => setOffer(null)} className="mt-1 h-11 w-full text-sm font-semibold text-gray-600">
              Pas celle-ci
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
