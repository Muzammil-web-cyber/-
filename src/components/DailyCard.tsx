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
          icon: '/icons/icon-192.png',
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
      className="rounded-3xl border-[3px] border-[#C9A227] dark:border-[#D4AF37]/85 bg-gradient-to-br from-[#FFFDF8] via-[#FCF8EC] to-[#F7F1E0] dark:from-[#12241F] dark:via-[#142923] dark:to-[#0F1E1A] p-5 sm:p-8 space-y-4 shadow-[0_18px_42px_-16px_rgba(166,124,46,0.28),0_8px_20px_-10px_rgba(11,61,46,0.16)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl gold-seal-3d ring-2 ring-[#D4AF37]/45 flex items-center justify-center text-[#0B2822] shrink-0">
            <BookOpenCheck className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <p className="text-xs sm:text-[13px] font-bold text-[#9A7418] dark:text-[#E5BC5E] leading-[1.8]">
              {dailyItem.type === 'rule' ? t.dailyRuleTitle : t.dailySeeghaTitle}
            </p>
            <h2
              dir="rtl"
              className="font-editorial text-[19px] sm:text-[23px] font-bold text-[#0B3D2E] dark:text-[#F5E2A8] py-0 leading-[1.9]"
            >
              {dailyItem.title}
            </h2>
          </div>
        </div>

        <button
          type="button"
          onClick={handleToggleReminder}
          className={`touch-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl text-xs font-bold border transition-colors cursor-pointer ${
            reminderEnabled
              ? 'bg-[#E8F2EE] dark:bg-[#193B33] text-[#0B3D2E] dark:text-[#A9DFCE] border-[#0B3D2E]/30 dark:border-[#2B6356]'
              : 'bg-[#FFFDF9] dark:bg-[#12201D] text-[#52615B] dark:text-[#B9C5C0] border-[#E2DAC6] dark:border-[#2A423C] hover:border-[#C9A227]'
          }`}
        >
          {reminderEnabled ? <BellRing className="w-3.5 h-3.5 text-[#0B3D2E] dark:text-[#D4AF37]" /> : <Bell className="w-3.5 h-3.5 text-[#9A7418] dark:text-[#D4AF37]" />}
          <span>{reminderEnabled ? t.dailyReminderOn : t.enableDailyReminder}</span>
        </button>
      </div>

      {dailyItem.badge && (
        <p dir="rtl" className="text-xs sm:text-[13px] text-[#52615B] dark:text-[#A8B6B0] font-bold">
          {dailyItem.badge}
        </p>
      )}

      {dailyItem.arabic && (
        <div className="bg-[#FFFDF9] dark:bg-[#0D1A17] border border-[#E5D399] dark:border-[#D4AF37]/30 rounded-2xl px-4 sm:px-5 py-3.5 sm:py-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <p
            dir="rtl"
            lang="ar"
            className="font-arabic text-[23px] sm:text-[28px] font-bold text-[#0B3D2E] dark:text-[#F2D58C] leading-[2]"
          >
            {dailyItem.arabic}
          </p>
          <button
            type="button"
            onClick={() => speakArabic(dailyItem.arabic.replace(/[←،/]/g, ' '))}
            className="touch-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-[#0B3D2E] hover:bg-[#14532D] text-white text-xs font-bold cursor-pointer shrink-0 shadow-xs"
          >
            <Volume2 className="w-4 h-4 text-[#F5D77A]" />
            <span>{t.listenAudio}</span>
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <p
          dir="rtl"
          className="text-[13px] sm:text-[15px] text-[#24302C] dark:text-[#D9E0DC] leading-[2.25] flex-1 min-w-[200px]"
        >
          {dailyItem.text}
        </p>
        <button
          type="button"
          onClick={() => speakUrdu(`${dailyItem.title}. ${dailyItem.text}`)}
          className="touch-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-[#E8F2EE] dark:bg-[#1A332D] hover:bg-[#DAE9E3] dark:hover:bg-[#23453D] text-[#0B3D2E] dark:text-[#D9ECE5] border border-[#0B3D2E]/15 text-xs font-bold cursor-pointer shrink-0"
        >
          <Volume2 className="w-4 h-4 text-[#0B3D2E] dark:text-[#D4AF37]" />
          <span>{lang === 'ur' ? 'قاعدہ سنیں' : 'Listen Rule'}</span>
        </button>
      </div>

      {reminderNotice && (
        <p className="text-xs text-[#9A3434] dark:text-[#F09A9A] leading-[2]">{reminderNotice}</p>
      )}

      {/* آج کا سوال */}
      <div
        dir="rtl"
        className="pt-4 border-t border-[#E5D399]/70 dark:border-[#243B35] space-y-3"
      >
        <p className="text-xs sm:text-[13px] font-bold text-[#9A7418] dark:text-[#E5BC5E] leading-[1.8]">
          آج کا سوال
        </p>

        <div className="bg-[#FFFDF9] dark:bg-[#0D1A17] border border-[#E5D399] dark:border-[#D4AF37]/30 rounded-2xl px-4 sm:px-5 py-3.5 space-y-1.5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs sm:text-sm font-bold text-[#0B3D2E] dark:text-[#F2D58C] leading-[2.1]">
              سوال 1: اسم فاعل کے شروع میں ھٰذا اور اسم مفعول کے شروع میں ذٰلک لانے کی کیا وجہ ہے؟
            </p>
            <button
              type="button"
              onClick={() =>
                speakUrdu(
                  'سوال 1: اسم فاعل کے شروع میں ھٰذا اور اسم مفعول کے شروع میں ذٰلک لانے کی کیا وجہ ہے؟ جواب: ضَارِبٌ اور مَضْرُوبٌ (اسم فاعل اور اسم مفعول) صفت ہیں، اور صفت کے لیے موصوف کا ہونا ضروری ہے، ھٰذا اور ذٰلک موصوف ہے۔'
                )
              }
              aria-label={t.listenAudio}
              className="p-2 rounded-xl bg-[#E8F2EE] dark:bg-[#193B33] text-[#0B3D2E] dark:text-[#A9DFCE] hover:opacity-85 cursor-pointer shrink-0"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs sm:text-sm text-[#24302C] dark:text-[#D9E0DC] leading-[2.15]">
            <strong className="text-[#0B3D2E] dark:text-[#A9DFCE]">جواب:</strong>{' '}
            ضَارِبٌ اور مَضْرُوبٌ (اسم فاعل اور اسم مفعول) صفت ہیں، اور صفت کے لیے موصوف کا ہونا ضروری ہے، ھٰذا اور ذٰلک موصوف ہے۔
          </p>
        </div>

        <div className="bg-[#FFFDF9] dark:bg-[#0D1A17] border border-[#E5D399] dark:border-[#D4AF37]/30 rounded-2xl px-4 sm:px-5 py-3.5 space-y-1.5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs sm:text-sm font-bold text-[#0B3D2E] dark:text-[#F2D58C] leading-[2.1]">
              سوال 2: اسم فاعل کے لیے ھٰذا اور اسم مفعول کے لیے ذٰلک کیوں استعمال ہوتا ہے؟
            </p>
            <button
              type="button"
              onClick={() =>
                speakUrdu(
                  'سوال 2: اسم فاعل کے لیے ھٰذا اور اسم مفعول کے لیے ذٰلک کیوں استعمال ہوتا ہے؟ جواب: ذٰلک اسم اشارہ بعید کے لیے ہے اور مفعول بھی بعید ہوتا ہے، جبکہ فاعل قریب ہوتا ہے، اسی مناسبت سے اسم فاعل کے لیے ھٰذا اور اسم مفعول کے لیے ذٰلک لایا گیا۔'
                )
              }
              aria-label={t.listenAudio}
              className="p-2 rounded-xl bg-[#E8F2EE] dark:bg-[#193B33] text-[#0B3D2E] dark:text-[#A9DFCE] hover:opacity-85 cursor-pointer shrink-0"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs sm:text-sm text-[#24302C] dark:text-[#D9E0DC] leading-[2.15]">
            <strong className="text-[#0B3D2E] dark:text-[#A9DFCE]">جواب:</strong>{' '}
            ذٰلک اسم اشارہ بعید کے لیے ہے اور مفعول بھی بعید ہوتا ہے، جبکہ فاعل قریب ہوتا ہے، اسی مناسبت سے اسم فاعل کے لیے ھٰذا اور اسم مفعول کے لیے ذٰلک لایا گیا۔
          </p>
        </div>
      </div>
    </section>
  );
}
