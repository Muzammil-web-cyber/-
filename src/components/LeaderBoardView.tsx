import { useEffect, useState } from 'react';
import { Award, Clock, Coins, Crown, Medal, Trophy } from 'lucide-react';
import {
  formatKarachiDateKeyUrdu,
  getWeekEndDateKey,
  getWeekStartDateKey,
  isLeaderBoardRevealWindow,
} from '../lib/dailyQuestions';
import { NextWeekCountdown } from './NextWeekCountdown';
import { fetchWeeklyLeaderBoardTop3 } from '../lib/firestoreService';
import { toWesternDigits } from '../lib/numerals';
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
  const weekEndKey = getWeekEndDateKey(weekKey);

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

  const first = top3[0] ?? null;
  const second = top3[1] ?? null;
  const third = top3[2] ?? null;

  return (
    <div
      dir="rtl"
      className="max-w-4xl mx-auto px-3 sm:px-6 pt-5 sm:pt-8 pb-20 space-y-6 page-enter"
    >
      {/* Clean Header Banner */}
      <div className="maktab-hero p-6 sm:p-8 text-center space-y-2">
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
            ہفتہ وار پوزیشنز · ہر اتوار 12:00 AM / ہفتہ رات 12:00 بجے (00:00 PKT)
          </p>
        </div>
      </div>

      {/* Live Countdown to Sunday 00:00 Pakistan Time */}
      <NextWeekCountdown now={now} />

      {/* Waiting State (Outside Reveal Window: Mon 00:00 - Sat 23:59:59 PKT) */}
      {!isRevealed ? (
        <div className="maktab-card p-8 sm:p-12 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-[#FAF3DC] dark:bg-[#332712] text-[#C9A227] dark:text-[#F2D58C] flex items-center justify-center mx-auto border border-[#C9A227]/45">
            <Clock className="w-7 h-7" strokeWidth={1.8} />
          </div>

          <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#0B3D2E] dark:text-[#F2D58C] leading-[2.1] overflow-visible">
            نتائج کا اعلان ہر اتوار 12:00 AM (ہفتہ رات 12:00 بجے PKT) ہوگا
          </h2>
          <p className="text-xs sm:text-sm text-[#52615B] dark:text-[#C5D1CC] max-w-md mx-auto">
            پیر تا جمعہ کی روزانہ مشقوں کے نمبرز جمع ہو رہے ہیں۔ اتوار 12:00 AM (ہفتہ رات 12:00 بجے PKT) پر پہلی تین پوزیشنز یہاں ظاہر ہوں گی۔
          </p>
        </div>
      ) : !user ? (
        <div className="maktab-card p-10 text-center space-y-4">
          <Trophy className="w-10 h-10 text-[#C9A227] mx-auto" />
          <p className="text-sm sm:text-base text-[#52615B] dark:text-[#C5D1CC]">
            پوزیشنز دیکھنے کے لیے سائن ان کریں۔
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="maktab-btn-primary px-6 py-2.5 text-sm cursor-pointer"
          >
            سائن ان کریں
          </button>
        </div>
      ) : loading ? (
        <div className="maktab-card p-12 text-center text-sm text-[#52615B] dark:text-[#A8B6B0]">
          لوڈ ہو رہا ہے...
        </div>
      ) : top3.length === 0 ? (
        <div className="maktab-card p-12 text-center space-y-2 text-sm sm:text-base text-[#52615B] dark:text-[#C5D1CC]">
          <p className="font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
            مکمل ہونے والے ہفتے ({formatKarachiDateKeyUrdu(weekKey)} تا {formatKarachiDateKeyUrdu(weekEndKey)}) کا کوئی نتیجہ فی الحال موجود نہیں۔
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {/* 1st Position Spotlight */}
          {first && (
            <div className="maktab-card-gold p-6 sm:p-8 text-center shadow-lg space-y-2.5">
              <div className="w-16 h-16 rounded-full gold-seal-3d flex items-center justify-center text-[#0B2822] mx-auto shadow-md ring-4 ring-[#C9A227]/30">
                <Crown className="w-8 h-8" strokeWidth={1.9} />
              </div>
              <p className="text-xs sm:text-sm font-extrabold text-[#8A651E] dark:text-[#F2D58C]">
                1 — پہلی پوزیشن
              </p>
              <h2 dir="ltr" className="font-ui text-2xl sm:text-4xl font-bold text-[#0B3D2E] dark:text-[#FFF7DC] leading-[1.4]">
                Student · Rank #1
              </h2>
              <div
                dir="ltr"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#0B3D2E] text-[#F2D58C] text-sm font-extrabold tabular-nums shadow-sm"
              >
                <Coins className="w-4 h-4" />
                <span>{toWesternDigits(first.coins)}</span>
              </div>
            </div>
          )}

          {/* 2nd & 3rd Positions */}
          {(second || third) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {second && (
                <div className="maktab-card p-5 sm:p-6 text-center space-y-2">
                  <div className="w-12 h-12 rounded-full bg-[#E8F2EE] dark:bg-[#193B33] text-[#0B3D2E] dark:text-[#A9DFCE] border border-[#C9A227]/40 flex items-center justify-center mx-auto">
                    <Medal className="w-6 h-6" strokeWidth={1.9} />
                  </div>
                  <p className="text-xs font-extrabold text-[#0B3D2E] dark:text-[#A9DFCE]">
                    2 — دوسری پوزیشن
                  </p>
                  <h3 dir="ltr" className="font-ui text-xl sm:text-2xl font-bold text-[#16221E] dark:text-[#F4EFE3] leading-[1.4]">
                    Student · Rank #2
                  </h3>
                  <div
                    dir="ltr"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#0B3D2E] text-[#F5D77A] text-xs sm:text-sm font-bold tabular-nums"
                  >
                    <Coins className="w-3.5 h-3.5 text-[#FCD34D]" />
                    <span>{toWesternDigits(second.coins)}</span>
                  </div>
                </div>
              )}

              {third && (
                <div className="maktab-card p-5 sm:p-6 text-center space-y-2">
                  <div className="w-12 h-12 rounded-full bg-[#FAF3DC] dark:bg-[#332712] text-[#8A651E] dark:text-[#F2D58C] border border-[#C9A227]/45 flex items-center justify-center mx-auto">
                    <Award className="w-6 h-6" strokeWidth={1.9} />
                  </div>
                  <p className="text-xs font-extrabold text-[#8A651E] dark:text-[#F2D58C]">
                    3 — تیسری پوزیشن
                  </p>
                  <h3 dir="ltr" className="font-ui text-xl sm:text-2xl font-bold text-[#16221E] dark:text-[#F4EFE3] leading-[1.4]">
                    Student · Rank #3
                  </h3>
                  <div
                    dir="ltr"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#8A651E] text-[#FFF4E6] text-xs sm:text-sm font-bold tabular-nums"
                  >
                    <Coins className="w-3.5 h-3.5 text-[#FCD34D]" />
                    <span>{toWesternDigits(third.coins)}</span>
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
