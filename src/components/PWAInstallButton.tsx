import React, { useState } from 'react';
import { Download, Smartphone, Share, PlusSquare, WifiOff, X, CheckCircle2, RefreshCw } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import { checkForAppUpdate } from '../utils/pwaUpdater';
import { showToast } from '../utils/toast';

interface PWAInstallButtonProps {
  variant?: 'card' | 'compact';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'card',
  className = ''
}) => {
  const { canNativePrompt, isInstalled, isIOS, promptInstall } = usePWAInstall();
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);

  const handleManualUpdateCheck = async (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (checkingUpdate) return;
    setCheckingUpdate(true);
    try {
      await checkForAppUpdate({ manual: true });
    } finally {
      setCheckingUpdate(false);
    }
  };

  if (isInstalled) {
    if (variant === 'compact') {
      return (
        <button
          type="button"
          onClick={handleManualUpdateCheck}
          disabled={checkingUpdate}
          className={`py-2 px-3 rounded-xl bg-emerald-500/12 hover:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-60 ${className}`}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
          <span>{checkingUpdate ? 'Checking...' : 'Check App Update'}</span>
        </button>
      );
    }
    return (
      <div
        className={`p-3 rounded-2xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/70 dark:bg-emerald-950/20 flex items-center justify-between gap-2.5 text-xs ${className}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <div className="min-w-0">
            <div className="font-bold text-emerald-800 dark:text-emerald-200 truncate">
              Home Screen App Connected
            </div>
            <div className="text-[10.5px] text-emerald-700/80 dark:text-emerald-300/80 truncate">
              Auto-updates enabled · Synced automatically
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={handleManualUpdateCheck}
          disabled={checkingUpdate}
          className="px-2.5 py-1 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-[10.5px] font-bold flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-60"
        >
          <RefreshCw className={`w-3 h-3 ${checkingUpdate ? 'animate-spin' : ''}`} />
          <span>{checkingUpdate ? 'Checking' : 'Update'}</span>
        </button>
      </div>
    );
  }

  const handleInstallClick = async () => {
    if (canNativePrompt) {
      const outcome = await promptInstall();
      if (outcome === 'accepted') {
        showToast('Installing app to your home screen!', '📲');
      }
      return;
    }
    setShowGuideModal(true);
  };

  return (
    <>
      {variant === 'compact' ? (
        <button
          type="button"
          onClick={handleInstallClick}
          className={`py-2 px-3 rounded-xl bg-[#0084fe]/12 hover:bg-[#0084fe]/20 text-[#0084fe] text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${className}`}
        >
          <Download className="w-3.5 h-3.5" />
          <span>Install App</span>
        </button>
      ) : (
        <div
          onClick={handleInstallClick}
          className={`p-3.5 rounded-2xl border border-[#0084fe]/25 bg-gradient-to-r from-[#0084fe]/10 via-sky-500/8 to-[#25d366]/10 hover:from-[#0084fe]/15 hover:to-[#25d366]/15 flex items-center justify-between cursor-pointer transition shadow-2xs ${className}`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#0084fe] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Download className="w-4.5 h-4.5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-neutral-900 dark:text-white truncate">
                Download & Install App
              </div>
              <div className="text-[11px] text-neutral-600 dark:text-neutral-400 truncate">
                {canNativePrompt
                  ? 'Tap to install directly to your home screen'
                  : isIOS
                    ? 'Add to iPhone / iPad Home Screen'
                    : 'Install on mobile or desktop for full-screen app mode'}
              </div>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#0084fe] text-white text-[11px] font-bold shrink-0 ml-2">
            Install
          </span>
        </div>
      )}

      {showGuideModal && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs select-none overflow-y-auto overscroll-contain"
          onClick={() => setShowGuideModal(false)}
        >
          <div
            className="w-full max-w-sm max-h-[88dvh] overflow-y-auto overscroll-contain touch-pan-y no-scrollbar bg-white dark:bg-neutral-900 rounded-3xl border border-neutral-200 dark:border-neutral-800 shadow-2xl p-5 space-y-4 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2.5 border-b border-neutral-100 dark:border-neutral-800">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#0084fe]/15 text-[#0084fe] flex items-center justify-center">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-base text-neutral-900 dark:text-white">
                    Add to Home Screen
                  </h3>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                    Full-screen mobile app with automatic updates
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuideModal(false)}
                className="w-8 h-8 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-500 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="space-y-3 text-xs text-neutral-700 dark:text-neutral-300">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#0084fe] text-white font-bold flex items-center justify-center shrink-0 text-[11px]">
                    1
                  </span>
                  <span>
                    Tap the <strong className="inline-flex items-center gap-1 text-[#0084fe]"><Share className="w-3.5 h-3.5" /> Share</strong> button in Safari&apos;s toolbar.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#0084fe] text-white font-bold flex items-center justify-center shrink-0 text-[11px]">
                    2
                  </span>
                  <span>
                    Scroll down and tap <strong className="inline-flex items-center gap-1"><PlusSquare className="w-3.5 h-3.5" /> Add to Home Screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#0084fe] text-white font-bold flex items-center justify-center shrink-0 text-[11px]">
                    3
                  </span>
                  <span>
                    Tap <strong>Add</strong> in the top-right corner, then open Messenger from your home screen.
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="space-y-3 text-xs text-neutral-700 dark:text-neutral-300">
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#0084fe] text-white font-bold flex items-center justify-center shrink-0 text-[11px]">
                    1
                  </span>
                  <span>
                    Open your browser menu (<strong>⋮</strong> on Android Chrome/Edge, or the install icon in the address bar on desktop).
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#0084fe] text-white font-bold flex items-center justify-center shrink-0 text-[11px]">
                    2
                  </span>
                  <span>
                    Select <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="w-5 h-5 rounded-full bg-[#0084fe] text-white font-bold flex items-center justify-center shrink-0 text-[11px]">
                    3
                  </span>
                  <span>
                    Launch Messenger anytime as a standalone mobile app.
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuideModal(false)}
              className="w-full py-2.5 rounded-xl bg-neutral-900 dark:bg-white text-white dark:text-neutral-900 text-xs font-extrabold cursor-pointer hover:opacity-90"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed top-[max(0.5rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-[80] px-3.5 py-1.5 rounded-full bg-amber-500 text-white text-xs font-bold shadow-lg flex items-center gap-1.5 pointer-events-none animate-in fade-in">
      <WifiOff className="w-3.5 h-3.5" />
      <span>You are offline</span>
    </div>
  );
};
