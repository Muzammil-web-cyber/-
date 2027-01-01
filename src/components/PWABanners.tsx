import { useState } from 'react';
import { Download, RefreshCw, WifiOff, X } from 'lucide-react';
import {
  useOnlineStatus,
  usePWAInstall,
  useServiceWorkerUpdate,
} from '../hooks/usePWA';

/** Banner inviting eligible students to install Maktab-e-Sarf as a mobile app. */
export function PWAInstallBanner() {
  const { isInstallable, isInstalled, isIOS, dismissed, install, dismiss } =
    usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled || dismissed || (!isInstallable && !isIOS)) {
    return null;
  }

  return (
    <>
      <div className="no-print bg-[#E8F2EE] dark:bg-[#13221F] border-b border-[#C9A227]/45 px-3 sm:px-6 py-2.5">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#0B3D2E] dark:text-[#F2D58C] leading-[2.2] flex-1 min-w-0">
            <img
              src="/icons/icon-192.png"
              alt="مکتبِ صرف"
              className="w-8 h-8 rounded-xl border border-[#C9A227]/50 shrink-0"
            />
            <span className="font-bold">
              مکتبِ صرف کو موبائل ایپ کے طور پر انسٹال کریں اور کھلے ہوئے اسباق بغیر انٹرنیٹ پڑھیں۔
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                if (isInstallable) {
                  void install();
                } else {
                  setShowIOSGuide(true);
                }
              }}
              className="maktab-btn-primary touch-btn px-4 py-1.5 text-xs sm:text-sm cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>ایپ انسٹال کریں</span>
            </button>

            <button
              type="button"
              onClick={dismiss}
              aria-label="بند کریں"
              className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-[#52615B] dark:text-[#B5C4BE] hover:text-[#0B3D2E] dark:hover:text-[#F2D58C] rounded-xl cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[80] bg-black/55 flex items-center justify-center p-4 no-print"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="max-w-sm w-full bg-[#FFFDF8] dark:bg-[#13221F] border-2 border-[#C9A227]/65 rounded-3xl p-6 space-y-4 text-center shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-editorial text-[20px] font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
              آئی فون پر ایپ انسٹال کریں
            </h3>
            <p className="text-sm text-[#343E3B] dark:text-[#E5E2D8] leading-[2.2]">
              1۔ سفاری براؤزر میں نیچے <strong>شیئر</strong> بٹن دبائیں۔
              <br />
              2۔ پھر <strong>Add to Home Screen</strong> منتخب کریں۔
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="maktab-btn-primary touch-btn w-full px-5 py-2.5 text-sm cursor-pointer"
            >
              ٹھیک ہے
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/** Update prompt banner shown whenever a new deployed version is waiting. */
export function PWAUpdateBanner() {
  const { updateAvailable, applyUpdate } = useServiceWorkerUpdate();
  if (!updateAvailable) return null;

  return (
    <div className="fixed bottom-4 inset-x-3 sm:inset-x-auto sm:right-4 z-[75] max-w-md bg-[#0B3D2E] text-white rounded-2xl shadow-xl border-2 border-[#C9A227]/60 px-4 py-3 flex flex-wrap items-center justify-between gap-3 no-print">
      <p className="text-xs sm:text-sm font-bold leading-[2.1]">
        نئی اپڈیٹ آ گئی ہے
      </p>
      <button
        type="button"
        onClick={applyUpdate}
        className="maktab-btn-gold touch-btn px-4 py-1.5 text-xs sm:text-sm cursor-pointer whitespace-nowrap"
      >
        <RefreshCw className="w-4 h-4 shrink-0" />
        <span>اپڈیٹ کریں</span>
      </button>
    </div>
  );
}

/** Subtle offline mode bar informing students which features still work without internet. */
export function OfflineStatusBanner() {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="no-print bg-[#FAF6EA] dark:bg-[#241C0C] border-b border-[#C9A227]/50 text-[#6B4E16] dark:text-[#F2D58C] px-3 sm:px-6 py-2">
      <div className="max-w-6xl mx-auto flex items-center justify-center gap-2 text-xs sm:text-sm font-bold leading-[2.2] text-center">
        <WifiOff className="w-4 h-4 shrink-0" />
        <span>
          آف لائن موڈ: آپ پہلے سے کھلے ہوئے اسباق اور قوانین پڑھ سکتے ہیں۔ سائن ان، امتحان جمع کروانا اور پیش رفت محفوظ کرنا انٹرنیٹ کے بغیر ممکن نہیں۔
        </span>
      </div>
    </div>
  );
}
