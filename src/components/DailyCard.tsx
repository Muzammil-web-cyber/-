import { useEffect, useMemo, useState } from 'react';
import { Bell, BellRing, BookOpenCheck, Volume2 } from 'lucide-react';
import { ALL_ABWAB_GARDAN } from '../data/abwabCurriculum';
import { ALL_SARFI_QAWANIN, QAWANIN_ABWAB } from '../data/sarfiQawanin';
import type { AppLanguage, UIStrings } from '../lib/i18n';
import { speakArabic, speakUrdu } from '../lib/speech';

const REMINDER_KEY = 'maktab-sarf-daily-reminder';
const REMINDER_SHOWN_KEY = 'maktab-sarf-daily-reminder-date';

interface DailyCardProps {
  lang: AppLanguage;
  t: UIStrings;
}

export function DailyCard({ lang, t }: DailyCardProps) {
  const [reminderEnabled, setReminderEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.localStorage.getItem(REMINDER_KEY) === 'on';
    } catch {
      return false;
    }
  });
  const [reminderNotice, setReminderNotice] = useState('');

  const dailyItem = useMemo(() => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 0);
    const dayOfYear = Math.floor((now.getTime() - start.getTime()) / 86400000);
    const showRule = dayOfYear % 2 === 0;

    if (showRule && ALL_SARFI_QAWANIN.length > 0) {
      const rule = ALL_SARFI_QAWANIN[dayOfYear % ALL_SARFI_QAWANIN.length];
      const bab = QAWANIN_ABWAB.find((b) => b.id === rule.babId);
      return {
        type: 'rule' as const,
        title: `قانون ${rule.id} — ${rule.rulingLabel}`,
        badge: bab?.title || '',
        arabic: rule.example,
        text: rule.ruleText,
      };
    }

    const bab = ALL_ABWAB_GARDAN[dayOfYear % ALL_ABWAB_GARDAN.length];
    const form = bab.maadi14[dayOfYear % bab.maadi14.length];
    return {
      type: 'seegha' as const,
      title: form.label,
      badge: `${bab.babName} · مادہ: ${bab.root}`,
      arabic: form.seegha,
      text: `${bab.maadi} / ${bab.mudari} — معنی: ${bab.meaning}`,
    };
  }, []);

  useEffect(() => {
    if (!reminderEnabled || typeof window === 'undefined' || !('Notification' in window)) return;
    if (Notification.permission !== 'granted') return;
    const today = new Date().toISOString().slice(0, 10);
    try {
      if (window.localStorage.getItem(REMINDER_SHOWN_KEY) === today) return;
      window.localStorage.setItem(REMINDER_SHOWN_KEY, today);
      new Notification(
        dailyItem.type === 'rule'
          ? 'آج کا صرفی قاعدہ — Maktab-e-Sarf'
          : 'آج کا صیغہ — Maktab-e-Sarf',
        {
          body: `${dailyItem.arabic} — ${dailyItem.title}`,
          icon: '/pwa-192x192.png',
        },
      );
    } catch {
      // Ignore notification restrictions in embedded webviews
    }
  }, [reminderEnabled, dailyItem]);

  const handleToggleReminder = async () => {
    setReminderNotice('');
    if (reminderEnabled) {
      setReminderEnabled(false);
      try {
        window.localStorage.setItem(REMINDER_KEY, 'off');
      } catch {
        // Ignore
      }
      return;
    }

    if (typeof window === 'undefined' || !('Notification' in window)) {
      setReminderNotice(t.dailyReminderUnsupported);
      return;
    }

    try {
      let permission = Notification.permission;
      if (permission === 'default') {
        permission = await Notification.requestPermission();
      }
      if (permission === 'granted') {
        setReminderEnabled(true);
        window.localStorage.setItem(REMINDER_KEY, 'on');
      } else {
        setReminderNotice(
          lang === 'ur'
            ? 'نوٹیفکیشن کی اجازت نہیں ملی، مگر آج کا سبق ہمیشہ یہاں دستیاب رہے گا۔'
            : 'Notification permission was denied; your daily lesson will always appear here.',
        );
      }
    } catch {
      setReminderNotice(t.dailyReminderUnsupported);
    }
  };

  return (
    <section
      dir={t.dir}
      className="glass-card rounded-2xl border border-[#DED9CC] dark:border-[#243B35] p-4 sm:p-6 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-xl gold-seal-3d flex items-center justify-center text-[#0B2822] shrink-0">
            <BookOpenCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] sm:text-xs font-bold text-[#A67C2E] dark:text-[#E5BC5E] leading-[1.8]">
              {dailyItem.type === 'rule' ? t.dailyRuleTitle : t.dailySeeghaTitle}
            </p>
            <h2
              dir="rtl"
              className="font-editorial text-[18px] sm:text-[21px] font-bold text-[#0F3D34] dark:text-[#F0ECE1] py-0 leading-[1.9]"
            >
              {dailyItem.title}
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleReminder}
          className={`touch-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors cursor-pointer ${
            reminderEnabled
              ? 'bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#A9DFCE] border-[#0F3D34]/25 dark:border-[#2B6356]'
              : 'bg-white/80 dark:bg-[#12201D] text-[#525E59] dark:text-[#B9C5C0] border-[#DED9CC] dark:border-[#2A423C] hover:border-[#0F3D34]'
          }`}
        >
          {reminderEnabled ? <BellRing className="w-3.5 h-3.5" /> : <Bell className="w-3.5 h-3.5" />}
          <span>{reminderEnabled ? t.dailyReminderOn : t.enableDailyReminder}</span>
        </button>
      </div>

      {dailyItem.badge && (
        <p dir="rtl" className="text-xs text-[#525E59] dark:text-[#A8B6B0] font-bold">
          {dailyItem.badge}
        </p>
      )}

      {dailyItem.arabic && (
        <div className="bg-[#FAF8F2] dark:bg-[#0E1A18] border border-[#E5DEC9] dark:border-[#223833] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <p
            dir="rtl"
            lang="ar"
            className="font-arabic text-[22px] sm:text-[26px] font-bold text-[#0F3D34] dark:text-[#F2D58C] leading-[2]"
          >
            {dailyItem.arabic}
          </p>
          <button
            type="button"
            onClick={() => speakArabic(dailyItem.arabic.replace(/[←،/]/g, ' '))}
            className="touch-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0F3D34] hover:bg-[#175246] text-white text-xs font-bold cursor-pointer shrink-0"
          >
            <Volume2 className="w-4 h-4" />
            <span>{t.listenAudio}</span>
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <p
          dir="rtl"
          className="text-xs sm:text-sm text-[#2A3330] dark:text-[#D9E0DC] leading-[2.2] flex-1 min-w-[200px]"
        >
          {dailyItem.text}
        </p>
        <button
          type="button"
          onClick={() => speakUrdu(`${dailyItem.title}. ${dailyItem.text}`)}
          className="touch-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#E7F0ED] dark:bg-[#1A332D] hover:bg-[#d8e7e2] dark:hover:bg-[#23453D] text-[#0F3D34] dark:text-[#D9ECE5] text-xs font-bold cursor-pointer shrink-0"
        >
          <Volume2 className="w-4 h-4" />
          <span>{lang === 'ur' ? 'قاعدہ سنیں' : 'Listen Rule'}</span>
        </button>
      </div>

      {reminderNotice && (
        <p className="text-xs text-[#9A3434] dark:text-[#F09A9A] leading-[2]">{reminderNotice}</p>
      )}
    </section>
  );
}
