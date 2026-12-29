import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { supportWhatsAppUrl } from '../../lib/support';

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Si un écran plante, on affiche ceci au lieu d'une page blanche.
 * Après un déploiement, un ancien fichier JS peut manquer : on recharge une fois automatiquement.
 */
export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error) {
    console.error('[ErrorBoundary]', error);
    const isChunkError =
      error?.name === 'ChunkLoadError' ||
      /dynamically imported module|Importing a module script failed|Loading chunk/i.test(error?.message || '');
    if (isChunkError && !sessionStorage.getItem('dd_chunk_retry')) {
      sessionStorage.setItem('dd_chunk_retry', '1');
      window.location.reload();
    }
  }

  handleReload = () => {
    sessionStorage.removeItem('dd_chunk_retry');
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-gray-50">
        <div className="text-center max-w-sm">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary-50 mb-4">
            <AlertTriangle className="h-8 w-8 text-primary-600" strokeWidth={2} />
          </div>
          <h1 className="text-xl font-bold text-gray-900 mb-2">Cette page a eu un souci</h1>
          <p className="text-sm text-gray-600 mb-6">
            Vos courses et vos gains sont en sécurité. Rechargez la page pour continuer.
          </p>
          <button
            onClick={this.handleReload}
            className="tap-target inline-flex items-center justify-center rounded-xl bg-primary-600 px-6 py-2.5 text-sm font-semibold text-white shadow-md active:scale-[0.97] transition-transform"
          >
            Recharger
          </button>
          <a
            href={supportWhatsAppUrl("Bonjour, une page de DaloaDelivery ne s'affiche pas.")}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 block text-sm text-gray-500 underline underline-offset-2"
          >
            Le problème continue ? Écrire au support
          </a>
        </div>
      </div>
    );
  }
}
