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
      className="rounded-3xl border-2 border-[#C9A227] ring-1 ring-inset ring-[#B08D57]/55 bg-gradient-to-br from-[#0E5A4C] via-[#0C5144] to-[#083C32] p-5 sm:p-8 space-y-4 shadow-[0_20px_44px_-16px_rgba(11,79,66,0.45),0_8px_20px_-10px_rgba(176,141,87,0.28)] text-[#FFF9EB]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full gold-seal-3d ring-2 ring-[#F5D77A]/55 flex items-center justify-center text-[#083C32] shrink-0">
            <BookOpenCheck className="w-5 h-5 sm:w-6 sm:h-6" />
          </div>
          <div>
            <p className="text-xs sm:text-[13px] font-bold text-[#F5D77A] leading-[1.8]">
              {dailyItem.type === 'rule' ? t.dailyRuleTitle : t.dailySeeghaTitle}
            </p>
            <h2
              dir="rtl"
              className="font-editorial text-[19px] sm:text-[23px] font-bold text-[#FFF9EB] py-0 leading-[1.9]"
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
              ? 'bg-[#C9A227] text-[#08332B] border-[#F5D77A] hover:bg-[#B08D57] hover:text-white'
              : 'bg-[#FFF9EB]/12 text-[#FFF9EB] border-[#C9A227]/55 hover:bg-[#C9A227]/25'
          }`}
        >
          {reminderEnabled ? (
            <BellRing className="w-3.5 h-3.5" />
          ) : (
            <Bell className="w-3.5 h-3.5 text-[#F5D77A]" />
          )}
          <span>{reminderEnabled ? t.dailyReminderOn : t.enableDailyReminder}</span>
        </button>
      </div>

      {dailyItem.badge && (
        <p dir="rtl" className="text-xs sm:text-[13px] text-[#DCECE7] font-bold">
          {dailyItem.badge}
        </p>
      )}

      {dailyItem.arabic && (
        <div className="bg-[#08382F]/85 border border-[#C9A227]/50 rounded-2xl px-4 sm:px-5 py-3.5 sm:py-4 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <p
            dir="rtl"
            lang="ar"
            className="font-arabic text-[23px] sm:text-[28px] font-bold text-[#F5D77A] leading-[2]"
          >
            {dailyItem.arabic}
          </p>
          <button
            type="button"
            onClick={() => speakArabic(dailyItem.arabic.replace(/[←،/]/g, ' '))}
            className="touch-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-[#C9A227] hover:bg-[#B08D57] text-[#08332B] hover:text-white text-xs font-bold cursor-pointer shrink-0 shadow-xs transition-colors"
          >
            <Volume2 className="w-4 h-4" />
            <span>{t.listenAudio}</span>
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <p
          dir="rtl"
          className="text-[13px] sm:text-[15px] text-[#FAF5EA] leading-[2.25] flex-1 min-w-[200px]"
        >
          {dailyItem.text}
        </p>
        <button
          type="button"
          onClick={() => speakUrdu(`${dailyItem.title}. ${dailyItem.text}`)}
          className="touch-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-[#FFF9EB]/12 hover:bg-[#C9A227] text-[#FFF9EB] hover:text-[#08332B] border border-[#C9A227]/45 text-xs font-bold cursor-pointer shrink-0 transition-colors"
        >
          <Volume2 className="w-4 h-4 text-[#F5D77A]" />
          <span>{lang === 'ur' ? 'قاعدہ سنیں' : 'Listen Rule'}</span>
        </button>
      </div>

      {reminderNotice && (
        <p className="text-xs text-[#FCD5D5] leading-[2]">{reminderNotice}</p>
      )}

      {/* آج کا سوال */}
      <div
        dir="rtl"
        className="pt-4 border-t border-[#C9A227]/45 space-y-3"
      >
        <p className="text-xs sm:text-[13px] font-bold text-[#F5D77A] leading-[1.8]">
          آج کا سوال
        </p>

        <div className="bg-[#08382F]/80 border border-[#C9A227]/45 rounded-2xl px-4 sm:px-5 py-3.5 space-y-1.5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs sm:text-sm font-bold text-[#F5D77A] leading-[2.1]">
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
              className="p-2 rounded-xl bg-[#C9A227]/20 hover:bg-[#C9A227] text-[#F5D77A] hover:text-[#08332B] border border-[#C9A227]/40 transition-colors cursor-pointer shrink-0"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs sm:text-sm text-[#FAF5EA] leading-[2.15]">
            <strong className="text-[#F5D77A]">جواب:</strong>{' '}
            ضَارِبٌ اور مَضْرُوبٌ (اسم فاعل اور اسم مفعول) صفت ہیں، اور صفت کے لیے موصوف کا ہونا ضروری ہے، ھٰذا اور ذٰلک موصوف ہے۔
          </p>
        </div>

        <div className="bg-[#08382F]/80 border border-[#C9A227]/45 rounded-2xl px-4 sm:px-5 py-3.5 space-y-1.5 shadow-xs">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xs sm:text-sm font-bold text-[#F5D77A] leading-[2.1]">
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
              className="p-2 rounded-xl bg-[#C9A227]/20 hover:bg-[#C9A227] text-[#F5D77A] hover:text-[#08332B] border border-[#C9A227]/40 transition-colors cursor-pointer shrink-0"
            >
              <Volume2 className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs sm:text-sm text-[#FAF5EA] leading-[2.15]">
            <strong className="text-[#F5D77A]">جواب:</strong>{' '}
            ذٰلک اسم اشارہ بعید کے لیے ہے اور مفعول بھی بعید ہوتا ہے، جبکہ فاعل قریب ہوتا ہے، اسی مناسبت سے اسم فاعل کے لیے ھٰذا اور اسم مفعول کے لیے ذٰلک لایا گیا۔
          </p>
        </div>
      </div>
    </section>
  );
}
