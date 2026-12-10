import React from 'react';
import { Phone, Navigation, AlertTriangle, Moon, ShieldCheck, Package, RotateCcw, Clock } from 'lucide-react';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { isCurfewActive } from '../../utils/security';
import type { DeliveryRequest } from '../../services/deliveryOrderService';
import { getNetAmount } from '../../lib/formatUtils';
import { CourseV2Sections } from './CourseV2Sections';

export const COURSE_STATUS_LABELS: Record<string, string> = {
  pending_seller_confirmation: 'En attente du vendeur',
  awaiting_pickup: 'Nouvelle course disponible',
  accepted: 'En route vers le vendeur',
  picked_up: 'En route vers le client',
  in_transit: 'En route vers le client',
  delivered: 'Course terminée',
  auto_released: 'Course terminée',
  disputed: 'Litige en cours',
  cancelled: 'Course annulée',
};

interface CourseControlPanelProps {
  order: DeliveryRequest;
  actionLoading: boolean;
  isLiveTracking?: boolean;
  onAccept: () => void;
  onPickupClick: () => void;
  onDeliveryClick: () => void;
  onReportDispute: () => void;
  onOpenNavigation: () => void;
  onOrderUpdated?: () => void;
  onReleaseCourse?: () => void;
}

export const CourseControlPanel: React.FC<CourseControlPanelProps> = ({
  order,
  actionLoading,
  isLiveTracking,
  onAccept,
  onPickupClick,
  onDeliveryClick,
  onReportDispute,
  onOpenNavigation,
  onOrderUpdated,
  onReleaseCourse,
}) => {
  const netEarnings = getNetAmount(order.proposed_price);
  const isAwaitingPickup = order.status === 'awaiting_pickup';
  // Tournée multi-boutiques : on reste en collecte tant qu'une boutique n'est pas passée.
  const isGroupedRun = Boolean(order.is_grouped && order.grouped_stops && order.grouped_stops.length > 0);
  const isAccepted = order.status === 'accepted' || (isGroupedRun && order.status === 'picked_up');
  const isInTransit = isGroupedRun
    ? order.status === 'in_transit'
    : order.status === 'picked_up' || order.status === 'in_transit';
  const isActive = ['accepted', 'picked_up', 'in_transit'].includes(order.status);
  const curfew = isCurfewActive();
  const hasPendingGroupedStops = Boolean(
    order.is_grouped &&
      order.grouped_stops &&
      order.grouped_stops.length > 0 &&
      (order.group_completed_stops || 0) < (order.group_total_stops ?? order.grouped_stops.length)
  );

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[13px] text-gray-500">Course #{order.id.slice(0, 6).toUpperCase()}</p>
          <h2 className="text-xl font-extrabold text-gray-900">{COURSE_STATUS_LABELS[order.status] ?? 'Course en attente'}</h2>
        </div>
        <span className="shrink-0 rounded-full bg-emerald-50 px-3 py-1.5 text-sm font-bold tabular-nums text-emerald-700">
          +{netEarnings.toLocaleString('fr-FR')} F
        </span>
      </div>
      <CourseV2Sections
        order={order}
        isLiveTracking={isLiveTracking}
        onOrderUpdated={onOrderUpdated || (() => {})}
      />

      {(() => {
        const cash = order.payment_method === 'cod' && order.total_amount ? Number(order.total_amount) : 0;
        const btn = 'flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white text-sm font-semibold text-gray-900 hover:bg-gray-50';
        const primary = 'flex h-[54px] w-full items-center justify-center gap-2 rounded-2xl bg-[#FF9800] text-base font-bold text-white hover:bg-[#FB8C00] disabled:opacity-60';
        const shop = order.shop_name || order.seller_name || (order.is_express ? order.sender_name : null) || 'Vendeur';
        // Express ou cadeau : le destinataire, sinon l'acheteur.
        const client = order.recipient_name || order.buyer_name || 'Client';
        const clientPhone = order.recipient_phone || order.buyer_phone;
        const shopPhone = order.is_express ? order.sender_phone || order.seller_phone : order.seller_phone;

        // Avant d'accepter et après la course : les deux points du trajet.
        if (!isAccepted && !isInTransit) {
          return (
            <div className="space-y-3">
              <div className="rounded-2xl border border-gray-200 bg-white p-4">
                <p className="text-xs font-bold tracking-wide text-gray-500">RÉCUPÉRER</p>
                <p className="text-[15px] font-semibold text-gray-900">{shop}</p>
                <p className="text-[13px] text-gray-600">{order.pickup_location}</p>
                <p className="mt-3 text-xs font-bold tracking-wide text-gray-500">LIVRER</p>
                <p className="text-[15px] font-semibold text-gray-900">{order.dropoff_location}</p>
                {cash > 0 && (
                  <p className="mt-3 text-[13px] text-gray-700">
                    Espèces à encaisser : <span className="font-bold tabular-nums">{cash.toLocaleString('fr-FR')} F</span>
                  </p>
                )}
              </div>
              {isAwaitingPickup &&
                (curfew ? (
                  <div className="rounded-2xl border border-[#FFE0B2] bg-[#FFF4E6] p-4 text-center">
                    <p className="flex items-center justify-center gap-2 text-sm font-bold text-[#E65100]">
                      <Moon className="h-4 w-4" /> Pause de nuit (22 h 30 à 5 h 30)
                    </p>
                    <p className="mt-1 text-[13px] text-gray-700">Les nouvelles courses reprennent à 5 h 30.</p>
                  </div>
                ) : (
                  <button onClick={onAccept} disabled={actionLoading} className={primary}>
                    {actionLoading ? <LoadingSpinner size="sm" /> : 'Accepter la course'}
                  </button>
                ))}
            </div>
          );
        }

        return (
          <div className="space-y-3">
            <div className="rounded-2xl border border-gray-200 bg-white p-4">
              <p className="text-xs font-bold tracking-wide text-[#E65100]">
                {isAccepted ? (order.is_express ? 'RÉCUPÉRER LE COLIS' : 'RÉCUPÉRER CHEZ LE VENDEUR') : order.is_gift ? 'LIVRER LE CADEAU' : 'LIVRER LE CLIENT'}
              </p>
              <p className="mt-0.5 text-lg font-extrabold text-gray-900">{isAccepted ? shop : client}</p>
              <p className="text-[13px] text-gray-600">{isAccepted ? order.pickup_location : order.dropoff_location}</p>
              {isAccepted && order.items_summary && !order.is_express && (
                <p className="mt-1 flex items-start gap-1.5 text-[13px] text-gray-700">
                  <Package className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E65100]" /> À récupérer : {order.items_summary}
                </p>
              )}

              {order.is_gift && (
                <div className="mt-3 rounded-xl border border-[#FFE0B2] bg-[#FFF4E6] p-3">
                  <p className="text-[14px] font-bold text-gray-900">🎁 C’est un cadeau pour {client}</p>
                  <p className="text-[13px] text-gray-700">Déjà payé. Ne parlez pas du prix. Appelez {client}, pas l’acheteur.</p>
                </div>
              )}

              {isInTransit && cash > 0 && (
                <div className="mt-3 rounded-xl border border-[#FFE0B2] bg-[#FFF4E6] p-3">
                  <p className="text-[13px] text-gray-700">Encaisser en espèces</p>
                  <p className="text-2xl font-black tabular-nums text-gray-900">{cash.toLocaleString('fr-FR')} F</p>
                  <p className="text-xs text-gray-600">Laissez le client vérifier avant de prendre l’argent.</p>
                </div>
              )}

              <div className="mt-3 flex gap-2">
                {(isAccepted ? shopPhone : clientPhone) && (
                  <a href={`tel:${isAccepted ? shopPhone : clientPhone}`} className={btn}>
                    <Phone className="h-4 w-4 text-emerald-700" /> Appeler
                  </a>
                )}
                <button type="button" onClick={onOpenNavigation} className={btn}>
                  <Navigation className="h-4 w-4 text-[#E65100]" /> GPS
                </button>
              </div>
            </div>

            {isAccepted && !hasPendingGroupedStops && (
              <button onClick={onPickupClick} disabled={actionLoading} className={primary}>
                {actionLoading ? <LoadingSpinner size="sm" /> : 'Je suis arrivé : code du vendeur'}
              </button>
            )}
            {isInTransit && (
              <button onClick={onDeliveryClick} disabled={actionLoading} className={primary}>
                {actionLoading ? <LoadingSpinner size="sm" /> : cash > 0 ? 'Argent reçu : code du client' : 'Code du client'}
              </button>
            )}

            {isAccepted && (
              <p className="flex items-center justify-center gap-1.5 text-xs text-gray-500">
                <Clock className="h-3.5 w-3.5" /> Récupérez sous 3 h 30, sinon la course est remise en ligne.
              </p>
            )}
            {isInTransit && (
              <p className="flex items-center justify-center gap-1.5 text-xs text-gray-500">
                <ShieldCheck className="h-3.5 w-3.5" /> Le client vous donne son code une fois le colis vérifié.
              </p>
            )}

            <div className="flex flex-wrap justify-center gap-x-5 gap-y-1">
              {isActive && (
                <button onClick={onReportDispute} disabled={actionLoading} className="flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-red-700">
                  <AlertTriangle className="h-4 w-4" /> Signaler un problème
                </button>
              )}
              {isAccepted && onReleaseCourse && (
                <button onClick={onReleaseCourse} disabled={actionLoading} className="flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-gray-600">
                  <RotateCcw className="h-4 w-4" /> Se désister
                </button>
              )}
            </div>
          </div>
        );
      })()}
    </div>
  );
};
