/**
 * Destination après connexion, lue dans l'adresse (`?redirect=`) : chemin interne
 * uniquement. Sans ce contrôle, un lien piégé renvoyait vers un autre site juste
 * après la connexion (`//site`, ou `/\site`, que les navigateurs lisent pareil).
 */
export function safeRedirect(target: string | null, fallback = '/dashboard'): string {
  if (!target) return fallback;
  const path = target.startsWith('/') ? target : `/${target}`;
  return path.startsWith('//') || /[\\\u0000-\u001f]/.test(path) ? fallback : path;
}
