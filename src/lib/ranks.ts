export interface ScholarRank {
  id: string;
  title: string;
  subtitle: string;
  minLights: number;
  maxLights: number | null;
}

/**
 * Scholarly Ranks — authentic alternative to coins (انوارِ علم و مدارجِ فضیلت).
 */
export const SCHOLAR_RANKS: ScholarRank[] = [
  {
    id: 'mubtadi',
    title: 'مبتدی',
    subtitle: 'علم الصرف کی پہلی سیڑھی',
    minLights: 0,
    maxLights: 149,
  },
  {
    id: 'talib',
    title: 'طالبِ علم',
    subtitle: 'بنیادی قواعد و گردانوں کا متعلم',
    minLights: 150,
    maxLights: 349,
  },
  {
    id: 'mumaris',
    title: 'ممارس',
    subtitle: 'مسلسل مشق و صیغہ سازی کا سالک',
    minLights: 350,
    maxLights: 649,
  },
  {
    id: 'fazil',
    title: 'فاضلِ صرف',
    subtitle: 'ابوابِ ثلاثی و مشتقات پر دسترس',
    minLights: 650,
    maxLights: 999,
  },
  {
    id: 'mahir',
    title: 'ماہرِ تصریف',
    subtitle: 'تعلیلات و غیر صحیح افعال کا شناسا',
    minLights: 1000,
    maxLights: 1499,
  },
  {
    id: 'ustad',
    title: 'استاذِ فن',
    subtitle: 'جامع علم الصرف کی تکمیل یافتہ منزل',
    minLights: 1500,
    maxLights: null,
  },
];

export function getRankForLights(lights: number): ScholarRank {
  for (let i = SCHOLAR_RANKS.length - 1; i >= 0; i--) {
    if (lights >= SCHOLAR_RANKS[i].minLights) {
      return SCHOLAR_RANKS[i];
    }
  }
  return SCHOLAR_RANKS[0];
}

export function getNextRank(lights: number): {
  current: ScholarRank;
  next: ScholarRank | null;
  progressPercent: number;
} {
  const current = getRankForLights(lights);
  const currentIndex = SCHOLAR_RANKS.findIndex((r) => r.id === current.id);
  const next = SCHOLAR_RANKS[currentIndex + 1] ?? null;
  if (!next) {
    return { current, next: null, progressPercent: 100 };
  }
  const span = next.minLights - current.minLights;
  const done = Math.max(0, lights - current.minLights);
  return {
    current,
    next,
    progressPercent: Math.min(100, Math.round((done / span) * 100)),
  };
}

export function getSealLabel(sealId: string): { title: string; tier: 'gold' | 'emerald' } {
  if (sealId.endsWith('_gold')) {
    const ch = sealId.replace('ch_', '').replace('_gold', '');
    return { title: `مہرِ طلائی — باب ${ch}`, tier: 'gold' };
  }
  if (sealId.startsWith('written_')) {
    const ch = sealId.replace('written_', '');
    return { title: `مہرِ تحریر — باب ${ch}`, tier: 'gold' };
  }
  const ch = sealId.replace('ch_', '').replace('_emerald', '');
  return { title: `مہرِ زمردی — باب ${ch}`, tier: 'emerald' };
}

export function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function computeUpdatedStreak(lastDate: string, currentStreak: number): {
  streakDays: number;
  lastStudyDate: string;
} {
  const today = todayIsoDate();
  if (lastDate === today) {
    return { streakDays: Math.max(1, currentStreak), lastStudyDate: today };
  }
  if (!lastDate) {
    return { streakDays: 1, lastStudyDate: today };
  }
  const prev = new Date(`${lastDate}T00:00:00`);
  const now = new Date(`${today}T00:00:00`);
  const diffDays = Math.round((now.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
  if (diffDays === 1) {
    return { streakDays: currentStreak + 1, lastStudyDate: today };
  }
  return { streakDays: 1, lastStudyDate: today };
}
