import { useEffect, useState } from 'react';
import { Bell, X } from 'lucide-react';
import {
  isWebPushSupported,
  optInOneSignalPush,
  syncOneSignalUser,
} from '../lib/webPush';

interface PushNotificationPromptProps {
  uid?: string | null;
}

const DISMISS_KEY_PREFIX = 'maktab_push_prompt_dismissed_v1_';

export function PushNotificationPrompt({ uid }: PushNotificationPromptProps) {
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!uid || !isWebPushSupported()) {
      setVisible(false);
      return;
    }

    if (Notification.permission === 'granted') {
      setVisible(false);
      void syncOneSignalUser(uid);
      return;
    }

    if (Notification.permission === 'denied') {
      setVisible(false);
      return;
    }

    let dismissed = false;
    try {
      dismissed = localStorage.getItem(`${DISMISS_KEY_PREFIX}${uid}`) === '1';
    } catch {
      dismissed = false;
    }

    setVisible(!dismissed);
  }, [uid]);

  if (!uid || !visible) {
    return null;
  }

  const handleDismiss = () => {
    setVisible(false);
    try {
      localStorage.setItem(`${DISMISS_KEY_PREFIX}${uid}`, '1');
    } catch {
      // ignore storage errors
    }
  };

  const handleAccept = async () => {
    if (busy) return;
    setBusy(true);
    setFeedback(null);

    const res = await optInOneSignalPush(uid);
    setBusy(false);

    if (res.ok) {
      setVisible(false);
      return;
    }

    if (res.reason === 'denied') {
      setFeedback('براؤزر میں نوٹیفکیشن کی اجازت بند کر دی گئی ہے۔');
      window.setTimeout(() => setVisible(false), 2500);
      return;
    }

    setFeedback('نوٹیفکیشن فعال کرنے میں عارضی مسئلہ پیش آیا۔');
  };

  return (
    <div className="no-print bg-[#FAF6EA] dark:bg-[#13221E] border-b border-[#C9A227]/45 px-3 sm:px-6 py-2.5">
      <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#0B3D2E] dark:text-[#F2D58C] leading-[2.1] flex-1 min-w-0">
          <div className="w-8 h-8 rounded-xl bg-[#0B3D2E] border border-[#C9A227]/50 text-[#F5D77A] flex items-center justify-center shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <p className="font-bold">
              روزانہ کے نئے سوالات کا نوٹیفکیشن حاصل کریں؟
            </p>
            {feedback && (
              <p className="text-[11px] sm:text-xs text-[#9A3434] dark:text-[#F3A6A6] font-semibold">
                {feedback}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleAccept}
            disabled={busy}
            className="maktab-btn-primary touch-btn px-4 py-1.5 disabled:opacity-60 text-xs sm:text-sm cursor-pointer whitespace-nowrap"
          >
            <Bell className="w-4 h-4 shrink-0" />
            <span>{busy ? 'فعال ہو رہا ہے...' : 'اجازت دیں'}</span>
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="ابھی نہیں"
            className="touch-btn px-3 py-1.5 text-xs sm:text-sm font-semibold text-[#52615B] dark:text-[#B5C4BE] hover:text-[#0B3D2E] dark:hover:text-[#F2D58C] rounded-xl cursor-pointer"
          >
            ابھی نہیں
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            aria-label="بند کریں"
            className="min-w-[36px] min-h-[36px] inline-flex items-center justify-center text-[#52615B] dark:text-[#B5C4BE] hover:text-[#0B3D2E] dark:hover:text-[#F2D58C] rounded-xl cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
