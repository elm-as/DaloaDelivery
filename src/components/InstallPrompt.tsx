import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Download, X, Share2, PlusSquare, CheckCircle2 } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export const InstallPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [isInstalling, setIsInstalling] = useState(false);

  useEffect(() => {
    // 1. Vérifier si l'app est déjà installée en mode Standalone
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true ||
      localStorage.getItem('pwa_installed') === 'true';

    if (isStandalone) return;

    // 2. Détecter la plateforme
    const ua = window.navigator.userAgent || '';
    const detectedIOS = /iphone|ipad|ipod/i.test(ua) && !(window as any).MSStream;
    setIsIOS(detectedIOS);

    // 3. Vérifier si le prompt a été capturé avant le montage du composant
    if ((window as any).__deferredPwaPrompt) {
      setDeferredPrompt((window as any).__deferredPwaPrompt);
      setIsVisible(true);
    }

    // 4. Écouter l'événement standard et l'événement personnalisé
    const handlePromptEvent = (e: Event) => {
      e.preventDefault();
      const promptEvent = e as BeforeInstallPromptEvent;
      (window as any).__deferredPwaPrompt = promptEvent;
      setDeferredPrompt(promptEvent);
      setIsVisible(true);
    };

    const handleAppInstalled = () => {
      (window as any).__deferredPwaPrompt = null;
      setDeferredPrompt(null);
      setIsVisible(false);
      try {
        localStorage.setItem('pwa_installed', 'true');
      } catch (err) {}
    };

    window.addEventListener('beforeinstallprompt', handlePromptEvent);
    window.addEventListener('daloa:pwa-ready', () => {
      if ((window as any).__deferredPwaPrompt) {
        setDeferredPrompt((window as any).__deferredPwaPrompt);
        setIsVisible(true);
      }
    });
    window.addEventListener('appinstalled', handleAppInstalled);

    const timer = setTimeout(() => {
      if (detectedIOS || (window as any).__deferredPwaPrompt || deferredPrompt) {
        setIsVisible(true);
      }
    }, 1500);

    return () => {
      window.removeEventListener('beforeinstallprompt', handlePromptEvent);
      window.removeEventListener('appinstalled', handleAppInstalled);
      clearTimeout(timer);
    };
  }, []);

  const handleInstall = async () => {
    const promptEvent = deferredPrompt || (window as any).__deferredPwaPrompt;

    if (promptEvent && typeof promptEvent.prompt === 'function') {
      try {
        setIsInstalling(true);
        await promptEvent.prompt();
        const choiceResult = await promptEvent.userChoice;

        if (choiceResult.outcome === 'accepted') {
          setIsVisible(false);
          try {
            localStorage.setItem('pwa_installed', 'true');
          } catch (err) {}
        }

        (window as any).__deferredPwaPrompt = null;
        setDeferredPrompt(null);
        return;
      } catch (err) {
        console.warn('[PWA] Prompt error, bascule vers guide modal:', err);
      } finally {
        setIsInstalling(false);
      }
    }

    // Fallback: Si pas de prompt direct (ex: iOS)
    setShowGuideModal(true);
  };

  const handleDismiss = () => {
    setIsDismissed(true);
    setTimeout(() => setIsVisible(false), 300);
  };

  if (!isVisible) return null;

  return (
    <>
      <AnimatePresence>
        {!isDismissed && (
          <motion.div
            className="fixed bottom-[80px] md:bottom-4 left-4 right-4 md:left-auto md:right-4 md:max-w-md z-[60]"
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          >
            <div className="bg-white/95 backdrop-blur-xl text-gray-900 rounded-2xl p-3.5 shadow-2xl border border-gray-200 flex items-center justify-between gap-3">
              {/* Logo Officiel DaloaDelivery */}
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-xl bg-[#FFF4E6] border border-[#FFE0B2] p-1.5 shadow-md flex items-center justify-center shrink-0 overflow-hidden">
                  <img
                    src="/logo.png"
                    alt="DaloaDelivery Logo"
                    className="w-full h-full object-contain rounded-lg"
                    onError={(e) => {
                      (e.target as HTMLElement).style.display = 'none';
                    }}
                  />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h4 className="font-black text-sm text-gray-900 leading-tight">DaloaDelivery</h4>
                    <span className="bg-[#FF9800]/20 text-[#FF9800] text-[11px] font-bold px-1.5 py-0.5 rounded-full border border-[#FF9800]/30">
                      Livreur
                    </span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5 truncate">
                    {isIOS ? 'Ajouter à l\'écran d\'accueil' : 'Installer l\'application coursier'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={handleInstall}
                  disabled={isInstalling}
                  className="tap-target px-3.5 py-2 bg-[#FF9800] hover:bg-[#F57C00] active:scale-95 text-white font-black text-xs rounded-xl shadow-lg shadow-[#FF9800]/25 transition-all flex items-center gap-1.5 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isInstalling ? '...' : 'Installer'}</span>
                </button>
                <button
                  onClick={handleDismiss}
                  className="tap-target p-1.5 rounded-full hover:bg-gray-100 text-gray-500 hover:text-gray-900 transition-colors"
                  aria-label="Fermer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Modal Guide pour iOS / navigateurs sans prompt direct */}
      <AnimatePresence>
        {showGuideModal && (
          <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ y: '100%', opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: '100%', opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 250 }}
              className="bg-white text-gray-900 rounded-t-3xl sm:rounded-3xl p-6 w-full max-w-md shadow-2xl relative border border-gray-200"
            >
              <button
                onClick={() => setShowGuideModal(false)}
                className="absolute top-4 right-4 p-2 rounded-full bg-gray-100 text-gray-500 hover:text-gray-900"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-2xl bg-[#FFF4E6] border border-[#FFE0B2] p-2 shadow-sm flex items-center justify-center">
                  <img src="/logo.png" alt="DaloaDelivery" className="w-full h-full object-contain" />
                </div>
                <div>
                  <h3 className="font-black text-lg text-gray-900">Installer DaloaDelivery</h3>
                  <p className="text-xs text-gray-500">Application coursier sur votre écran d'accueil</p>
                </div>
              </div>

              <div className="space-y-4 my-6">
                {isIOS ? (
                  <>
                    <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#F8F9FA] border border-gray-200">
                      <div className="w-7 h-7 rounded-lg bg-[#FF9800] text-white flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                        1
                      </div>
                      <div className="text-xs text-gray-600">
                        <p className="font-semibold text-gray-900 mb-0.5 flex items-center gap-1.5">
                          Appuyez sur Partager <Share2 className="w-3.5 h-3.5 inline text-[#FF9800]" />
                        </p>
                        <p>Dans la barre en bas de votre navigateur Safari, touchez l'icône de partage.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#F8F9FA] border border-gray-200">
                      <div className="w-7 h-7 rounded-lg bg-[#FF9800] text-white flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                        2
                      </div>
                      <div className="text-xs text-gray-600">
                        <p className="font-semibold text-gray-900 mb-0.5 flex items-center gap-1.5">
                          Sélectionnez « Sur l'écran d'accueil » <PlusSquare className="w-3.5 h-3.5 inline text-[#FF9800]" />
                        </p>
                        <p>Faites défiler le menu vers le bas et appuyez sur l'option.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#F8F9FA] border border-gray-200">
                      <div className="w-7 h-7 rounded-lg bg-[#FF9800] text-white flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                        3
                      </div>
                      <div className="text-xs text-gray-600">
                        <p className="font-semibold text-gray-900 mb-0.5 flex items-center gap-1.5">
                          Appuyez sur « Ajouter » <CheckCircle2 className="w-3.5 h-3.5 inline text-emerald-600" />
                        </p>
                        <p>Confirmez pour installer l'application sur votre iPhone.</p>
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#F8F9FA] border border-gray-200">
                      <div className="w-7 h-7 rounded-lg bg-[#FF9800] text-white flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                        1
                      </div>
                      <div className="text-xs text-gray-600">
                        <p className="font-semibold text-gray-900 mb-0.5">Ouvrez le menu Chrome</p>
                        <p>Appuyez sur les 3 points verticaux en haut à droite.</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-[#F8F9FA] border border-gray-200">
                      <div className="w-7 h-7 rounded-lg bg-[#FF9800] text-white flex items-center justify-center font-bold text-xs shrink-0 mt-0.5">
                        2
                      </div>
                      <div className="text-xs text-gray-600">
                        <p className="font-semibold text-gray-900 mb-0.5">Sélectionnez « Installer l'application »</p>
                        <p>L'icône DaloaDelivery sera immédiatement ajoutée à votre écran d'accueil.</p>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <button
                onClick={() => {
                  setShowGuideModal(false);
                  handleDismiss();
                }}
                className="w-full py-3 rounded-xl bg-[#FF9800] text-white font-black text-sm active:scale-95 transition-transform"
              >
                C'est compris
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

export default InstallPrompt;
