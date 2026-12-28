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
      <div className="no-print bg-[#E7F0ED] border-b border-[#BFD4CC] px-3 sm:px-6 py-2.5">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#0F3D34] leading-[2.2] flex-1 min-w-0">
            <img
              src="/icons/icon-192.png"
              alt="مکتبِ صرف"
              className="w-8 h-8 rounded-lg border border-[#0F3D34]/20 shrink-0"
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
              className="touch-btn inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#0F3D34] hover:bg-[#175246] text-white text-xs sm:text-sm font-bold rounded-xl cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>ایپ انسٹال کریں</span>
            </button>

            <button
              type="button"
              onClick={dismiss}
              aria-label="بند کریں"
              className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-[#525E59] hover:text-[#1A211F] rounded-xl cursor-pointer"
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
            className="max-w-sm w-full bg-white border border-[#DED9CC] rounded-2xl p-6 space-y-4 text-center shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-editorial text-[20px] font-bold text-[#0F3D34]">
              آئی فون پر ایپ انسٹال کریں
            </h3>
            <p className="text-sm text-[#343E3B] leading-[2.2]">
              1۔ سفاری براؤزر میں نیچے <strong>شیئر</strong> بٹن دبائیں۔
              <br />
              2۔ پھر <strong>Add to Home Screen</strong> منتخب کریں۔
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="touch-btn w-full px-5 py-2.5 bg-[#0F3D34] text-white text-sm font-bold rounded-xl cursor-pointer"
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
    <div className="fixed bottom-4 inset-x-3 sm:inset-x-auto sm:right-4 z-[75] max-w-md bg-[#0F3D34] text-white rounded-2xl shadow-xl border border-[#D4AF5A]/50 px-4 py-3 flex flex-wrap items-center justify-between gap-3 no-print">
      <p className="text-xs sm:text-sm font-bold leading-[2.1]">
        نئی اپڈیٹ آ گئی ہے
      </p>
      <button
        type="button"
        onClick={applyUpdate}
        className="touch-btn inline-flex items-center gap-1.5 px-4 py-1.5 bg-[#D4AF5A] hover:bg-[#c59d45] text-[#0F3D34] text-xs sm:text-sm font-bold rounded-xl cursor-pointer whitespace-nowrap"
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
    <div className="no-print bg-[#FFF4E0] border-b border-[#D8A543]/50 text-[#664207] px-3 sm:px-6 py-2">
      <div className="max-w-6xl mx-auto flex items-center justify-center gap-2 text-xs sm:text-sm font-bold leading-[2.2] text-center">
        <WifiOff className="w-4 h-4 shrink-0" />
        <span>
          آف لائن موڈ: آپ پہلے سے کھلے ہوئے اسباق اور قوانین پڑھ سکتے ہیں۔ سائن ان، امتحان جمع کروانا اور پیش رفت محفوظ کرنا انٹرنیٹ کے بغیر ممکن نہیں۔
        </span>
      </div>
    </div>
  );
}
