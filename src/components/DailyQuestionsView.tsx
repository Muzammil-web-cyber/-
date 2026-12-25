import { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  CheckCircle2,
  Coins,
  HelpCircle,
  Sparkles,
  Trophy,
} from 'lucide-react';
import {
  DAILY_CORRECT_COINS,
  DAILY_QUESTIONS_COUNT,
  DAILY_WRONG_PENALTY,
  formatUrduDateLabel,
  getLocalDateKey,
  getWeeklyCutoffDateKey,
  loadLocalDailyAttempt,
  saveLocalDailyAttempt,
} from '../lib/dailyQuestions';
import { fetchStudentDailyQuizAttempts } from '../lib/firestoreService';
import { toUrduDigits } from '../lib/numerals';
import { DailyQuestionsRunner } from './DailyQuestionsRunner';
import type { DailyQuizAttempt, UserProfile } from '../types/sarf';

interface DailyQuestionsViewProps {
  user: UserProfile | null;
}

export function DailyQuestionsView({ user }: DailyQuestionsViewProps) {
  const dateKey = useMemo(() => getLocalDateKey(), []);
  const cutoffKey = useMemo(() => getWeeklyCutoffDateKey(7), [dateKey]);
  const [history, setHistory] = useState<DailyQuizAttempt[]>([]);
  const [loading, setLoading] = useState(false);
  const [todayAttempt, setTodayAttempt] = useState<DailyQuizAttempt | null>(() =>
    loadLocalDailyAttempt(user?.uid, dateKey)
  );

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    fetchStudentDailyQuizAttempts(user.uid)
      .then((list) => {
        setHistory(list);
        const foundToday = list.find((item) => item.dateKey === dateKey);
        if (foundToday) {
          saveLocalDailyAttempt(user.uid, foundToday);
          setTodayAttempt(foundToday);
        }
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [user?.uid, dateKey]);

  const weeklyCoins = useMemo(() => {
    return history
      .filter((h) => h.dateKey >= cutoffKey)
      .reduce((sum, h) => sum + (h.coinsEarned || 0), 0);
  }, [history, cutoffKey]);

  const weeklyAttemptsCount = useMemo(
    () => history.filter((h) => h.dateKey >= cutoffKey).length,
    [history, cutoffKey]
  );

  return (
    <div
      dir="rtl"
      className="max-w-4xl mx-auto px-3 sm:px-6 py-6 sm:py-9 pb-20 space-y-6 page-enter"
    >
      {/* Header Banner */}
      <div className="bg-gradient-to-l from-[#0F3D34] via-[#155246] to-[#0B2E27] text-white rounded-2xl p-5 sm:p-8 border border-[#D4AF5A]/50 shadow-md flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F5E0A3]">
            <CalendarDays className="w-3.5 h-3.5" />
            <span>{formatUrduDateLabel()}</span>
          </div>
          <h1 className="font-editorial text-2xl sm:text-4xl font-bold text-white">
            آج کے سوالات
          </h1>
          <p className="text-xs sm:text-sm text-[#D7E8E3] leading-[1.95]">
            ہر روز {toUrduDigits(DAILY_QUESTIONS_COUNT)} نئے صرفی سوالات — درست جواب پر +{DAILY_CORRECT_COINS} کوائن اور غلط جواب پر -{DAILY_WRONG_PENALTY} کوائن۔
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div className="bg-white/10 border border-[#F2D58C]/40 rounded-xl px-4 py-2.5 text-center min-w-[104px]">
            <p className="text-[10.5px] text-[#F5E0A3]">ہفتہ وار کوائن</p>
            <p className="text-2xl font-bold text-[#FFF4CE] tabular-nums" dir="ltr">
              {weeklyCoins >= 0 ? `+${weeklyCoins}` : weeklyCoins}
            </p>
          </div>
        </div>
      </div>

      {/* Interactive 5 Questions Runner */}
      <DailyQuestionsRunner
        user={user}
        existingAttempt={todayAttempt}
        onCompleted={(att) => {
          setTodayAttempt(att);
          setHistory((prev) => [att, ...prev.filter((p) => p.dateKey !== att.dateKey)]);
        }}
      />

      {/* Instructions Box (ہدایات) */}
      <section className="glass-card border border-[#D4AF5A]/50 dark:border-[#3A311A] rounded-2xl p-5 sm:p-6 space-y-3 bg-[#FFFBF0]/80 dark:bg-[#19160E]">
        <div className="flex items-center gap-2 text-[#7A5917] dark:text-[#F2D58C]">
          <HelpCircle className="w-5 h-5 shrink-0" />
          <h2 className="font-editorial text-xl font-bold">
            آج کے سوالات کے اصول و ہدایات
          </h2>
        </div>

        <ul className="space-y-2 text-xs sm:text-sm text-[#2A3330] dark:text-[#E5E2D8] leading-[2] list-disc pr-5">
          <li>
            روزانہ کی صحیح حدیث پڑھنے یا بند کرنے کے بعد <strong>آج کے سوالات</strong> کا پاپ اپ خودکار سامنے آتا ہے، اور آپ اسے کسی بھی وقت اس فولڈر سے بھی کھول سکتے ہیں۔
          </li>
          <li>
            ہر روز <strong>{toUrduDigits(DAILY_QUESTIONS_COUNT)} نئے سوالات</strong> آتے ہیں تاکہ آپ کی صرفی یادداشت روزانہ تازہ ہوتی رہے۔
          </li>
          <li>
            ہر درست جواب پر <strong>+{DAILY_CORRECT_COINS} کوائن</strong> ملتے ہیں۔
          </li>
          <li>
            ہر غلط جواب پر <strong>-{DAILY_WRONG_PENALTY} کوائن</strong> کٹ جاتا ہے اور غلط سوال خودکار آپ کی <strong>غلطیوں کی بیاض</strong> میں محفوظ ہو جاتا ہے۔
          </li>
          <li>
            ہر طالب علم دن میں صرف ایک بار آج کے ۵ سوالات مکمل کر سکتا ہے تاکہ مقابلہ سب کے لیے منصفانہ رہے۔
          </li>
          <li>
            ہر ہفتے کے آخر میں انہی جمع شدہ <strong>ہفتہ وار کوائن</strong> کی بنیاد پر استادِ محترم کی جانب سے <strong>نمایاں طالب علم (پہلی پوزیشن)</strong> کا اعلان کیا جاتا ہے، جو ہفتہ اور اتوار کو ڈسپلے پر نمایاں رہتا ہے۔
          </li>
        </ul>
      </section>

      {/* Recent 7-Day History */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-[#A67C2E] dark:text-[#E5BC5E]" />
            <h2 className="font-editorial text-xl font-bold text-[#1A211F] dark:text-[#F0ECE1]">
              گزشتہ دنوں کی کارکردگی ({toUrduDigits(weeklyAttemptsCount)} دن اس ہفتے)
            </h2>
          </div>
        </div>

        {loading ? (
          <div className="glass-card border border-[#DED9CC] dark:border-[#243B35] rounded-xl p-6 text-center text-xs sm:text-sm text-[#525E59] dark:text-[#A8B6B0]">
            ریکارڈ لوڈ ہو رہا ہے...
          </div>
        ) : history.length === 0 ? (
          <div className="glass-card border border-[#DED9CC] dark:border-[#243B35] rounded-xl p-6 text-center text-xs sm:text-sm text-[#525E59] dark:text-[#A8B6B0] flex flex-col items-center gap-2">
            <BookOpen className="w-6 h-6 text-[#A67C2E]/70" />
            <span>ابھی تک کوئی روزانہ کوئز ریکارڈ نہیں ہے۔ آج کے ۵ سوالات حل کر کے آغاز کریں!</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {history.slice(0, 10).map((item) => (
              <div
                key={item.id}
                className="glass-card border border-[#DED9CC] dark:border-[#243B35] rounded-xl px-4 py-3 flex items-center justify-between gap-3"
              >
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-[#1A211F] dark:text-[#F0ECE1] inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#0F3D34] dark:text-[#A9DFCE]" />
                    <span dir="ltr">{item.dateKey}</span>
                  </p>
                  <p className="text-[11px] text-[#525E59] dark:text-[#A8B6B0]">
                    درست: {toUrduDigits(item.correctCount)} · غلط: {toUrduDigits(item.wrongCount)}
                  </p>
                </div>

                <span
                  dir="ltr"
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold tabular-nums ${
                    item.coinsEarned >= 0
                      ? 'bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#A9DFCE]'
                      : 'bg-[#FAF0F0] dark:bg-[#3A1E1E] text-[#9A3434] dark:text-[#F6B4B4]'
                  }`}
                >
                  <Coins className="w-3 h-3" />
                  {item.coinsEarned >= 0 ? `+${item.coinsEarned}` : item.coinsEarned}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <p className="text-center text-[11px] text-[#525E59] dark:text-[#A8B6B0] inline-flex items-center justify-center gap-1 w-full">
        <Sparkles className="w-3 h-3 text-[#A67C2E]" />
        <span>ہر روز نئے سوالات کے لیے «آج کے سوالات» فولڈر ضرور کھولیں۔</span>
      </p>
    </div>
  );
}
