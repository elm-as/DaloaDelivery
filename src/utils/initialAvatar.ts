/**
 * Avatar de secours avec l'initiale, dessiné sur place. Remplace ui-avatars.com :
 * le nom des livreurs partait vers un site tiers, et rien ne s'affichait hors ligne.
 */
export function initialAvatar(name?: string | null): string {
  const letter = (name?.trim().charAt(0) || 'L').toUpperCase().replace(/[<>&"']/g, '');
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96"><rect width="96" height="96" fill="#FFF4E6"/>` +
    `<text x="48" y="50" text-anchor="middle" dominant-baseline="central" font-family="Figtree,sans-serif" font-size="42" font-weight="600" fill="#E65100">${letter}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
