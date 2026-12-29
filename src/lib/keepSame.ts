/** Champs qui bougent à chaque renouvellement de session sans rien changer pour l'écran. */
const VOLATILE = new Set(['updated_at', 'last_sign_in_at', 'last_ip']);

const signature = (value: unknown) =>
  JSON.stringify(value, (key, v) => (VOLATILE.has(key) ? undefined : v));

/**
 * Garde l'objet déjà affiché si le nouveau dit la même chose.
 *
 * Le compte et le profil sont relus à chaque retour sur l'application. Un objet neuf
 * mais identique relançait les formulaires, qui effaçaient la saisie en cours.
 */
export function keepSame<T>(prev: T, next: T): T {
  if (prev === next || prev == null || next == null) return next;
  return signature(prev) === signature(next) ? prev : next;
}
