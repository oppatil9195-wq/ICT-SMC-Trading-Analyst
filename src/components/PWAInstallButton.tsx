import React, { useEffect, useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export function usePWAInstall() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);

  useEffect(() => {
    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(isStandalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const install = async () => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  };

  return {
    isInstallable: !!deferredPrompt,
    isInstalled,
    isIOS,
    install,
  };
}

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={
          compact
            ? 'px-2.5 py-1.5 text-xs font-semibold t-accent-btn rounded-lg inline-flex items-center gap-1 cursor-pointer whitespace-nowrap'
            : 'w-full px-3 py-2 text-xs font-semibold t-accent-btn rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer transition-colors'
        }
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span>{compact ? 'Install' : 'Install Android / Desktop App'}</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuideModal(true)}
        className={
          compact
            ? 'px-2.5 py-1.5 text-xs font-medium t-card-alt border t-border t-text rounded-lg inline-flex items-center gap-1 cursor-pointer whitespace-nowrap'
            : 'w-full px-3 py-2 text-xs font-medium t-card-alt border t-border t-text t-hover-row rounded-lg inline-flex items-center justify-center gap-2 cursor-pointer transition-colors'
        }
      >
        <Smartphone className="w-3.5 h-3.5 t-accent-text shrink-0" />
        <span>{compact ? 'Install App' : 'Install as Phone App'}</span>
      </button>

      {showGuideModal && (
        <div
          onClick={() => setShowGuideModal(false)}
          className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md border t-border rounded-xl p-5 space-y-4 shadow-2xl t-text text-xs"
            style={{ backgroundColor: 'var(--t-bg-solid)' }}
          >
            <div className="flex items-center justify-between border-b t-border pb-3">
              <h3 className="text-base font-semibold t-text">Install SMC Journal on Your Device</h3>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="p-1.5 t-text-muted rounded-lg border t-border cursor-pointer"
                aria-label="Close install guide"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="space-y-2 t-text-muted leading-relaxed">
                <p>1. Open the app URL directly in Safari (not an embedded preview).</p>
                <p>2. Tap the <strong className="t-text">Share</strong> button at the bottom of Safari.</p>
                <p>3. Scroll down and tap <strong className="t-text">Add to Home Screen</strong>.</p>
              </div>
            ) : (
              <div className="space-y-2 t-text-muted leading-relaxed">
                <p>
                  <strong className="t-text">Android Chrome:</strong> Open the app URL directly in a Chrome tab (outside any embedded preview), tap the <strong className="t-text">⋮ menu</strong> at top-right, and select <strong className="t-text">Install app</strong> or <strong className="t-text">Add to Home screen</strong>.
                </p>
                <p>
                  <strong className="t-text">Desktop Chrome / Edge:</strong> Click the install icon in the right side of the address bar to install SMC Journal as a standalone app.
                </p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full py-2 font-semibold t-accent-btn rounded-lg cursor-pointer"
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
};
