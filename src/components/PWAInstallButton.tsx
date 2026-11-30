import { useState } from 'react';
import { Download, Share, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';
import type { ThemeTokens } from '../types/kinetix';

interface PWAInstallButtonProps {
  theme: ThemeTokens;
  compact?: boolean;
}

export function PWAInstallButton({ theme, compact = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`${
          compact ? 'min-h-[40px] px-4 text-xs' : 'w-full min-h-[46px] px-4 text-xs'
        } rounded-2xl font-semibold text-[#F1F5F9] flex items-center justify-center gap-2 neu-btn-primary`}
        style={{
          background: theme.gradientCss,
        }}
      >
        <Download className="w-4 h-4" />
        <span>Install Gym Freak App</span>
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setShowGuide(true)}
        className={`${
          compact ? 'min-h-[40px] px-4 text-xs' : 'w-full min-h-[46px] px-4 text-xs'
        } rounded-2xl neu-btn font-semibold text-[#F1F5F9] flex items-center justify-center gap-2`}
      >
        <Smartphone className="w-4 h-4" style={{ color: '#2DD4BF' }} />
        <span>{isIOS ? 'Install on iPhone / iPad' : 'Install as Standalone App'}</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[10000] flex items-end sm:items-center justify-center bg-[#14161B]/80 backdrop-blur-sm p-3"
          role="dialog"
          aria-modal="true"
          onClick={() => setShowGuide(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[380px] neu-raised rounded-3xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Smartphone className="w-4 h-4" style={{ color: theme.primary }} />
                <h3 className="text-base font-bold text-[#F1F5F9]">Install Gym Freak</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="Close install instructions"
                className="min-w-[36px] min-h-[36px] rounded-xl neu-btn flex items-center justify-center text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <div className="space-y-2.5 text-xs text-[#94A3B8] leading-relaxed">
                <p>1. Tap the <strong className="text-[#F1F5F9] inline-flex items-center gap-1"><Share className="w-3.5 h-3.5 inline" /> Share</strong> button in Safari&apos;s bottom toolbar.</p>
                <p>2. Scroll down and select <strong className="text-[#F1F5F9]">Add to Home Screen</strong>.</p>
                <p>3. Tap <strong className="text-[#F1F5F9]">Add</strong> to launch Gym Freak full-screen without browser bars.</p>
              </div>
            ) : (
              <div className="space-y-2.5 text-xs text-[#94A3B8] leading-relaxed">
                <p>1. Open your browser menu (<strong className="text-[#F1F5F9]">⋮</strong> in Chrome or Edge).</p>
                <p>2. Tap <strong className="text-[#F1F5F9]">Install app</strong> or <strong className="text-[#F1F5F9]">Add to Home screen</strong>.</p>
                <p>3. Launch Gym Freak directly from your home screen in standalone mode.</p>
              </div>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="w-full min-h-[44px] rounded-2xl text-xs font-semibold text-[#F1F5F9] neu-btn-primary"
              style={{ background: theme.gradientCss }}
            >
              Got It
            </button>
          </div>
        </div>
      )}
    </>
  );
}
