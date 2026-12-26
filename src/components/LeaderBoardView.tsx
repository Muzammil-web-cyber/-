import { useEffect, useState } from 'react';
import { Award, Clock, Coins, Crown, Medal, Trophy } from 'lucide-react';
import {
  getNextRevealCountdown,
  getWeekStartDateKey,
  isLeaderBoardRevealWindow,
} from '../lib/dailyQuestions';
import { fetchWeeklyLeaderBoardTop3 } from '../lib/firestoreService';
import { toUrduDigits } from '../lib/numerals';
import type { DailyWeeklyScore, UserProfile } from '../types/sarf';

interface LeaderBoardViewProps {
  user: UserProfile | null;
  onSignIn: () => void;
}

export function LeaderBoardView({ user, onSignIn }: LeaderBoardViewProps) {
  const [now, setNow] = useState<Date>(() => new Date());
  const [top3, setTop3] = useState<DailyWeeklyScore[]>([]);
  const [loading, setLoading] = useState(false);

  const isRevealed = isLeaderBoardRevealWindow(now);
  const weekKey = getWeekStartDateKey(now);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!user || !isRevealed) {
      setTop3([]);
      return;
    }
    let active = true;
    setLoading(true);
    fetchWeeklyLeaderBoardTop3(weekKey)
      .then((rows) => {
        if (active) setTop3(rows);
      })
      .catch(() => {
        if (active) setTop3([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.uid, isRevealed, weekKey]);

  const countdown = getNextRevealCountdown(now);
  const first = top3[0] ?? null;
  const second = top3[1] ?? null;
  const third = top3[2] ?? null;

  return (
    <div
      dir="rtl"
      className="max-w-4xl mx-auto px-3 sm:px-6 pt-5 sm:pt-8 pb-20 space-y-6 page-enter"
    >
      {/* Clean Header Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-[#D4AF5A]/65 bg-gradient-to-l from-[#0B3129] via-[#0F3D34] to-[#174E42] text-white p-6 sm:p-8 text-center shadow-md space-y-2">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2 rounded-2xl border border-[#F2D58C]/20"
        />
        <div className="relative z-10 flex flex-col items-center gap-2.5">
          <div className="w-14 h-14 rounded-full gold-seal-3d flex items-center justify-center text-[#0B2822] shadow-lg">
            <Trophy className="w-7 h-7" strokeWidth={1.9} />
          </div>
          <h1
            dir="ltr"
            className="font-ui text-2xl sm:text-3xl font-extrabold tracking-tight text-[#FFF7DC]"
          >
            Leader Board
          </h1>
          <p className="text-xs sm:text-sm text-[#D7EAE4] font-semibold">
            ہفتہ وار پوزیشنز
          </p>
        </div>
      </div>

      {/* Waiting State (Outside Reveal Window) */}
      {!isRevealed ? (
        <div className="bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-3xl p-8 sm:p-12 text-center shadow-sm space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-[#FBF3E0] dark:bg-[#332712] text-[#A67C2E] dark:text-[#F2D58C] flex items-center justify-center mx-auto border border-[#D4AF5A]/40">
            <Clock className="w-7 h-7" strokeWidth={1.8} />
          </div>

          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#0F3D34] dark:text-[#F2D58C] leading-[2.1] overflow-visible">
            نتائج کا اعلان جلد
          </h2>

          <div
            dir="ltr"
            className="grid grid-cols-4 gap-2 sm:gap-3 max-w-sm mx-auto pt-1"
          >
            {[
              { val: countdown.days, label: 'دن' },
              { val: countdown.hours, label: 'گھنٹے' },
              { val: countdown.minutes, label: 'منٹ' },
              { val: countdown.seconds, label: 'سیکنڈ' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl bg-[#FAF8F2] dark:bg-[#0E1A17] border border-[#E5DEC9] dark:border-[#243B35] py-3 px-1.5"
              >
                <p className="text-xl sm:text-2xl font-extrabold text-[#0F3D34] dark:text-[#F2D58C] tabular-nums leading-none">
                  {toUrduDigits(String(item.val).padStart(2, '0'))}
                </p>
                <p className="text-[11px] font-bold text-[#525E59] dark:text-[#A8B6B0] mt-1.5">
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      ) : !user ? (
        <div className="bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-3xl p-10 text-center space-y-4">
          <Trophy className="w-10 h-10 text-[#A67C2E] mx-auto" />
          <p className="text-sm sm:text-base text-[#525E59] dark:text-[#C5D1CC]">
            پوزیشنز دیکھنے کے لیے سائن ان کریں۔
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="px-6 py-2.5 rounded-xl bg-[#0F3D34] hover:bg-[#175246] text-white text-sm font-bold cursor-pointer"
          >
            سائن ان کریں
          </button>
        </div>
      ) : loading ? (
        <div className="bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-3xl p-12 text-center text-sm text-[#525E59] dark:text-[#A8B6B0]">
          لوڈ ہو رہا ہے...
        </div>
      ) : top3.length === 0 ? (
        <div className="bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-3xl p-12 text-center text-sm sm:text-base text-[#525E59] dark:text-[#C5D1CC]">
          فی الحال کوئی نتیجہ موجود نہیں۔
        </div>
      ) : (
        <div className="space-y-5">
          {/* 1st Position Spotlight */}
          {first && (
            <div className="relative overflow-hidden rounded-3xl border-2 border-[#D4AF5A] bg-gradient-to-l from-[#FFF8E4] via-[#FCFBF7] to-[#F4E6BE] dark:from-[#2C220D] dark:via-[#16231F] dark:to-[#241B0A] p-6 sm:p-8 text-center shadow-lg space-y-2.5">
              <div className="w-16 h-16 rounded-full gold-seal-3d flex items-center justify-center text-[#0B2822] mx-auto shadow-md ring-4 ring-[#D4AF5A]/30">
                <Crown className="w-8 h-8" strokeWidth={1.9} />
              </div>
              <p className="text-xs sm:text-sm font-extrabold text-[#8A651E] dark:text-[#F2D58C]">
                ۱ — پہلی پوزیشن
              </p>
              <h2 className="font-editorial text-2xl sm:text-4xl font-bold text-[#0F3D34] dark:text-[#FFF7DC] leading-[2.1] overflow-visible">
                {first.displayName}
              </h2>
              <div
                dir="ltr"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#0F3D34] text-[#F2D58C] text-sm font-extrabold tabular-nums shadow-sm"
              >
                <Coins className="w-4 h-4" />
                <span>{toUrduDigits(first.coins)}</span>
              </div>
            </div>
          )}

          {/* 2nd & 3rd Positions */}
          {(second || third) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {second && (
                <div className="rounded-2xl border border-[#B8C0C8] dark:border-[#495763] bg-gradient-to-b from-[#F9FAFB] to-[#ECEFF2] dark:from-[#1B262B] dark:to-[#141E22] p-5 sm:p-6 text-center shadow-sm space-y-2">
                  <div className="w-12 h-12 rounded-full bg-[#DDE3E8] dark:bg-[#2F3C46] text-[#3B4854] dark:text-[#D5DEE6] border border-[#9FAAB4] flex items-center justify-center mx-auto">
                    <Medal className="w-6 h-6" strokeWidth={1.9} />
                  </div>
                  <p className="text-xs font-extrabold text-[#475569] dark:text-[#CBD5E1]">
                    ۲ — دوسری پوزیشن
                  </p>
                  <h3 className="font-editorial text-xl sm:text-2xl font-bold text-[#1A211F] dark:text-[#F4EFE3] leading-[2.1] overflow-visible">
                    {second.displayName}
                  </h3>
                  <div
                    dir="ltr"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#334155] text-white text-xs sm:text-sm font-bold tabular-nums"
                  >
                    <Coins className="w-3.5 h-3.5 text-[#FCD34D]" />
                    <span>{toUrduDigits(second.coins)}</span>
                  </div>
                </div>
              )}

              {third && (
                <div className="rounded-2xl border border-[#C99B72] dark:border-[#6E4A2E] bg-gradient-to-b from-[#FCF7F2] to-[#F2E3D4] dark:from-[#291E15] dark:to-[#1D150F] p-5 sm:p-6 text-center shadow-sm space-y-2">
                  <div className="w-12 h-12 rounded-full bg-[#EDD5BE] dark:bg-[#493221] text-[#7A4924] dark:text-[#F0C69E] border border-[#C99B72] flex items-center justify-center mx-auto">
                    <Award className="w-6 h-6" strokeWidth={1.9} />
                  </div>
                  <p className="text-xs font-extrabold text-[#8A542A] dark:text-[#E5B88E]">
                    ۳ — تیسری پوزیشن
                  </p>
                  <h3 className="font-editorial text-xl sm:text-2xl font-bold text-[#1A211F] dark:text-[#F4EFE3] leading-[2.1] overflow-visible">
                    {third.displayName}
                  </h3>
                  <div
                    dir="ltr"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#7A4924] text-[#FFF4E6] text-xs sm:text-sm font-bold tabular-nums"
                  >
                    <Coins className="w-3.5 h-3.5 text-[#FCD34D]" />
                    <span>{toUrduDigits(third.coins)}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
