import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Download,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  variant?: 'header' | 'sidebar';
  onAfterClick?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'header',
  onAfterClick,
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [guideTab, setGuideTab] = useState<'android' | 'apple'>(() =>
    isIOS ? 'apple' : 'android'
  );
  const [installing, setInstalling] = useState(false);

  useEffect(() => {
    if (!showGuideModal) return;
    setGuideTab(isIOS ? 'apple' : 'android');
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setShowGuideModal(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showGuideModal, isIOS]);

  // Suppress install UI automatically when already running in standalone installed mode
  if (isInstalled) {
    return null;
  }

  const handleTriggerInstall = async () => {
    if (isInstallable) {
      setInstalling(true);
      try {
        await install();
      } finally {
        setInstalling(false);
      }
      onAfterClick?.();
      return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      {variant === 'sidebar' ? (
        <button
          type="button"
          onClick={() => void handleTriggerInstall()}
          disabled={installing}
          className="w-full min-h-[44px] lg:min-h-[38px] px-3 rounded-lg bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-500 hover:to-teal-500 disabled:opacity-60 text-xs font-semibold text-white shadow-xs inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span>{installing ? 'Installing...' : 'Install Mobile App'}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void handleTriggerInstall()}
          disabled={installing}
          title="Install 208 CCU Nursing Dashboard on Android or Apple mobile"
          aria-label="Install app on mobile"
          className="min-h-[40px] md:min-h-[38px] px-2.5 sm:px-3 rounded-lg bg-sky-500/25 hover:bg-sky-500/35 border border-sky-300/40 text-xs sm:text-sm font-medium text-white inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4 text-emerald-300 shrink-0" />
          <span className="hidden sm:inline">Install App</span>
          <span className="sm:hidden">Install</span>
        </button>
      )}

      {/* Guided Mobile Install Modal for Apple (iOS/iPadOS) & Android */}
      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/65 backdrop-blur-[2px]"
          onClick={() => setShowGuideModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-install-guide-title"
        >
          <div
            className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header with Official App Icon */}
            <div className="relative px-5 pt-5 pb-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-b from-sky-50/70 to-white dark:from-slate-900 dark:to-slate-900">
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                aria-label="Close install instructions"
                className="absolute top-3.5 right-3.5 w-10 h-10 inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="flex items-center gap-3.5 pr-10">
                <div className="w-14 h-14 rounded-2xl bg-white p-1.5 shadow-md ring-1 ring-slate-200 shrink-0 flex items-center justify-center">
                  <img
                    src="/pwa-192x192.png"
                    alt="208 CCU App Icon"
                    className="w-full h-full object-contain rounded-xl"
                  />
                </div>
                <div className="min-w-0">
                  <h2
                    id="pwa-install-guide-title"
                    className="font-display text-base font-bold text-slate-900 dark:text-white leading-snug"
                  >
                    Install 208 CCU Dashboard
                  </h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Add to your home screen for full-screen mobile app access.
                  </p>
                </div>
              </div>

              {/* Platform Switcher: Android vs Apple */}
              <div
                role="tablist"
                aria-label="Select mobile platform"
                className="mt-4 grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={guideTab === 'android'}
                  onClick={() => setGuideTab('android')}
                  className={`min-h-[40px] px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    guideTab === 'android'
                      ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>Android</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={guideTab === 'apple'}
                  onClick={() => setGuideTab('apple')}
                  className={`min-h-[40px] px-3 rounded-lg text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    guideTab === 'apple'
                      ? 'bg-white dark:bg-slate-900 text-sky-700 dark:text-sky-300 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  <Share className="w-4 h-4 shrink-0" />
                  <span>Apple (iPhone / iPad)</span>
                </button>
              </div>
            </div>

            {/* Platform Instructions Body */}
            <div className="px-5 py-5 space-y-4">
              {guideTab === 'apple' ? (
                <ol className="space-y-3.5 text-sm text-slate-700 dark:text-slate-200">
                  <li className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      1
                    </span>
                    <div className="leading-relaxed">
                      Open this dashboard in <strong>Safari</strong> on your iPhone or iPad, then
                      tap the{' '}
                      <span className="inline-flex items-center gap-1 font-semibold text-sky-700 dark:text-sky-300">
                        <Share className="w-4 h-4 inline" aria-hidden="true" />
                        Share
                      </span>{' '}
                      button in the browser bar.
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      2
                    </span>
                    <div className="leading-relaxed">
                      Scroll down the share sheet and tap{' '}
                      <span className="inline-flex items-center gap-1 font-semibold text-sky-700 dark:text-sky-300">
                        <PlusSquare className="w-4 h-4 inline" aria-hidden="true" />
                        Add to Home Screen
                      </span>
                      .
                    </div>
                  </li>
                  <li className="flex items-start gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      3
                    </span>
                    <div className="leading-relaxed">
                      Tap <strong>Add</strong> in the top-right corner. The{' '}
                      <strong>208 CCU</strong> icon will appear on your Home Screen and launch full
                      screen.
                    </div>
                  </li>
                </ol>
              ) : (
                <div className="space-y-4">
                  {isInstallable && (
                    <button
                      type="button"
                      onClick={() => void handleTriggerInstall()}
                      className="w-full min-h-[44px] px-4 rounded-xl bg-gradient-to-r from-sky-600 to-teal-600 hover:from-sky-500 hover:to-teal-500 text-sm font-semibold text-white inline-flex items-center justify-center gap-2 shadow-sm"
                    >
                      <Download className="w-4 h-4" />
                      <span>Install Directly on Android</span>
                    </button>
                  )}

                  <ol className="space-y-3.5 text-sm text-slate-700 dark:text-slate-200">
                    <li className="flex items-start gap-3">
                      <span className="w-7 h-7 rounded-full bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        1
                      </span>
                      <div className="leading-relaxed">
                        Open this page in <strong>Chrome</strong> or <strong>Edge</strong> on your
                        Android phone or tablet.
                      </div>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-7 h-7 rounded-full bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        2
                      </span>
                      <div className="leading-relaxed">
                        Tap the{' '}
                        <span className="inline-flex items-center gap-0.5 font-semibold text-sky-700 dark:text-sky-300">
                          <MoreVertical className="w-4 h-4 inline" aria-hidden="true" />
                          Browser Menu
                        </span>{' '}
                        in the top-right corner, then tap <strong>Install app</strong> or{' '}
                        <strong>Add to Home screen</strong>.
                      </div>
                    </li>
                    <li className="flex items-start gap-3">
                      <span className="w-7 h-7 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                        3
                      </span>
                      <div className="leading-relaxed">
                        Confirm <strong>Install</strong> to add <strong>208 CCU</strong> as a
                        standalone app on your Home Screen and app drawer.
                      </div>
                    </li>
                  </ol>
                </div>
              )}

              <div className="rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 flex items-center gap-2.5 text-xs text-slate-600 dark:text-slate-400">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  Launches full-screen with the Government Hospitals icon and caches your ward
                  links for quick loading.
                </span>
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90 flex justify-end">
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="min-h-[44px] sm:min-h-[40px] px-5 rounded-lg text-sm font-medium bg-sky-700 hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 text-white whitespace-nowrap"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
