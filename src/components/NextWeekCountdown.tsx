import { useEffect, useState } from 'react';
import { Clock, Trophy } from 'lucide-react';
import {
  formatKarachiDateKeyUrdu,
  getNextSundayAnnouncementCountdown,
} from '../lib/dailyQuestions';
import { toWesternDigits } from '../lib/numerals';

interface NextWeekCountdownProps {
  now?: Date;
}

export function NextWeekCountdown({ now: externalNow }: NextWeekCountdownProps) {
  const [internalNow, setInternalNow] = useState<Date>(() => new Date());

  useEffect(() => {
    if (externalNow) return;
    const timer = window.setInterval(() => {
      setInternalNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [externalNow]);

  const countdown = getNextSundayAnnouncementCountdown(externalNow ?? internalNow);

  return (
    <div className="space-y-3">
      {countdown.isAnnounced && (
        <div className="maktab-card-gold p-4 sm:p-5 text-center space-y-1.5">
          <div className="inline-flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold text-[#0B3D2E] dark:text-[#F5D77A]">
            <Trophy className="w-4 h-4 text-[#C9A227] shrink-0" />
            <span>ہفتہ وار نتائج اور پوزیشنز کا اعلان کر دیا گیا ہے!</span>
          </div>
          <p className="text-xs text-[#52615B] dark:text-[#C5D1CC]">
            مکمل تعلیمی ہفتہ ({formatKarachiDateKeyUrdu(countdown.announcedWeekStartKey)} تا{' '}
            {formatKarachiDateKeyUrdu(countdown.announcedWeekEndKey)}) · اعلان: اتوار 12:00 AM / ہفتہ رات 12:00 بجے (PKT)
          </p>
        </div>
      )}

      <div className="maktab-card p-4 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-center gap-2 text-center">
          <Clock className="w-4 h-4 text-[#C9A227] dark:text-[#F2D58C] shrink-0" />
          <p dir="ltr" className="font-ui text-xs sm:text-sm font-extrabold text-[#0B3D2E] dark:text-[#F2D58C]">
            {countdown.isAnnounced
              ? 'Next Weekly Announcement (Sunday 12:00 AM PKT)'
              : 'Next Position Announcement (Sunday 12:00 AM PKT)'}
          </p>
        </div>

        <div dir="ltr" className="grid grid-cols-4 gap-2 sm:gap-3 max-w-md mx-auto">
          {[
            { val: countdown.days, label: 'Days' },
            { val: countdown.hours, label: 'Hours' },
            { val: countdown.minutes, label: 'Minutes' },
            { val: countdown.seconds, label: 'Seconds' },
          ].map((item) => (
            <div
              key={item.label}
              className="maktab-inset py-2.5 px-1.5 text-center"
            >
              <p className="font-ui text-xl sm:text-2xl font-extrabold text-[#0B3D2E] dark:text-[#F2D58C] tabular-nums leading-none">
                {toWesternDigits(String(item.val).padStart(2, '0'))}
              </p>
              <p className="font-ui text-[10.5px] sm:text-[11px] font-bold text-[#52615B] dark:text-[#A8B6B0] mt-1.5">
                {item.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
