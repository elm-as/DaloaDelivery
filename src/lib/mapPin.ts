import L from 'leaflet';

/** Épingle de carte dessinée sur place : aucune image à charger depuis un site tiers. */
export function mapPin(color: string): L.DivIcon {
  return L.divIcon({
    className: '',
    html:
      '<svg width="28" height="40" viewBox="0 0 28 40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
      `<path d="M14 1.5C7 1.5 1.5 7 1.5 14c0 9 12.5 24 12.5 24s12.5-15 12.5-24C26.5 7 21 1.5 14 1.5z" fill="${color}" stroke="#fff" stroke-width="2"/>` +
      '<circle cx="14" cy="14" r="4.5" fill="#fff"/></svg>',
    iconSize: [28, 40],
    iconAnchor: [14, 38],
    popupAnchor: [0, -34],
  });
}
