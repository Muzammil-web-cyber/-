import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { getNextSaturdayAnnouncementCountdown } from '../lib/dailyQuestions';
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

  const countdown = getNextSaturdayAnnouncementCountdown(externalNow ?? internalNow);

  return (
    <div className="bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl p-4 sm:p-5 shadow-xs space-y-3">
      <div className="flex flex-wrap items-center justify-center gap-2 text-center">
        <Clock className="w-4 h-4 text-[#A67C2E] dark:text-[#F2D58C] shrink-0" />
        <p dir="ltr" className="font-ui text-xs sm:text-sm font-extrabold text-[#0F3D34] dark:text-[#F2D58C]">
          Next Position Announcement (Saturday 11:55 PM PKT)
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
            className="rounded-xl bg-[#FAF8F2] dark:bg-[#0E1A17] border border-[#E5DEC9] dark:border-[#243B35] py-2.5 px-1.5 text-center"
          >
            <p className="font-ui text-xl sm:text-2xl font-extrabold text-[#0F3D34] dark:text-[#F2D58C] tabular-nums leading-none">
              {toWesternDigits(String(item.val).padStart(2, '0'))}
            </p>
            <p className="font-ui text-[10.5px] sm:text-[11px] font-bold text-[#525E59] dark:text-[#A8B6B0] mt-1.5">
              {item.label}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
