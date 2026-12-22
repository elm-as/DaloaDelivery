/** Petits signaux entre les écrans livreur et la veille des courses. */
export const DRIVER_STATUS_CHANGED = 'driver:status-changed';
export const DRIVER_COURSES_CHANGED = 'driver:courses-changed';

const KEEP_AWAKE_KEY = 'driver_keep_awake';

export function readKeepAwake(): boolean {
  try {
    return localStorage.getItem(KEEP_AWAKE_KEY) === '1';
  } catch {
    return false;
  }
}

export function writeKeepAwake(on: boolean) {
  try {
    localStorage.setItem(KEEP_AWAKE_KEY, on ? '1' : '0');
  } catch {
    // Stockage indisponible : le réglage ne vaut que pour cette visite.
  }
  window.dispatchEvent(new Event(DRIVER_STATUS_CHANGED));
}
