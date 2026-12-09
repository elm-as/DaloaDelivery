/**
 * Grille livreur, copie des valeurs de packages/config/src/pricing.ts
 * (ce site est un dépôt à part et ne peut pas importer le paquet).
 * Changer une valeur ici impose de la changer là-bas, et inversement.
 */
export const DELIVERY_BASE_FEE = 500;
export const DELIVERY_BASE_KM = 1.5;
export const DELIVERY_RATE_PER_KM = 85;
export const DRIVER_COMMISSION_RATE = 0.1;
export const DRIVER_BONUS_PER_STOP = 250;

export function calculateDeliveryFee(km: number): number {
  if (km <= DELIVERY_BASE_KM) return DELIVERY_BASE_FEE;
  const extra = Math.round((km - DELIVERY_BASE_KM) * DELIVERY_RATE_PER_KM);
  return Math.round((DELIVERY_BASE_FEE + extra) / 50) * 50;
}

/** Part nette du livreur pour une course de `km` avec `shops` boutiques. */
export function driverGainFor(km: number, shops = 1): number {
  const fee = calculateDeliveryFee(km);
  return fee - Math.round(fee * DRIVER_COMMISSION_RATE) + (shops - 1) * DRIVER_BONUS_PER_STOP;
}

/** Durée estimée d'une course, même formule que l'app livreur. */
export function runMinutes(km: number, shops = 1): number {
  return Math.max(10, Math.round((km * 3 + shops * 5) / 5) * 5);
}

export function distanceKm(a?: { lat?: number | null; lng?: number | null }, b?: { lat?: number | null; lng?: number | null }): number | null {
  if (a?.lat == null || a?.lng == null || b?.lat == null || b?.lng == null) return null;
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}
