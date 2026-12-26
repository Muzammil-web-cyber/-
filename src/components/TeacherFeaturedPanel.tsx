import { useMemo, useState } from 'react';
import {
  Award,
  CalendarDays,
  Check,
  Coins,
  Crown,
  Eye,
  EyeOff,
  Search,
  Star,
  Sun,
  Trash2,
  Trophy,
} from 'lucide-react';
import { TOTAL_REQUIRED_MODULES } from '../data/curriculum';
import {
  getDefaultWeekLabel,
  isWeekendDisplayDay,
  nominateFeaturedStudent,
  removeFeaturedStudent,
} from '../lib/firestoreService';
import { StudentAvatar } from './StudentAvatar';
import { getRankForLights } from '../lib/ranks';
import type {
  DailyQuizAttempt,
  FeaturedStudent,
  LeaderboardEntry,
  UserProfile,
} from '../types/sarf';

interface TeacherFeaturedPanelProps {
  teacherUid: string;
  students: UserProfile[];
  leaderboard: LeaderboardEntry[];
  featured: FeaturedStudent[];
  weeklyDailyAttempts?: DailyQuizAttempt[];
  onFeaturedChanged: (next: FeaturedStudent[]) => void;
  onOpenLightbox?: (url: string, caption: string) => void;
}

interface MergedStudentRow {
  uid: string;
  displayName: string;
  email: string;
  photoUrl?: string;
  rankTitle: string;
  knowledgeLights: number;
  chaptersCompleted: number;
  sealsCount: number;
  weeklyCoins: number;
  weeklyDays: number;
}

export function TeacherFeaturedPanel({
  teacherUid,
  students,
  leaderboard,
  featured,
  weeklyDailyAttempts = [],
  onFeaturedChanged,
  onOpenLightbox,
}: TeacherFeaturedPanelProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState<'weeklyCoins' | 'lights'>('weeklyCoins');
  const [defaultWeekLabel, setDefaultWeekLabel] = useState<string>(() => getDefaultWeekLabel());
  const [busyId, setBusyId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const weekendLive = isWeekendDisplayDay();

  // Sum weekly coins from daily 5-question attempts
  const weeklyCoinsMap = useMemo(() => {
    const m = new Map<string, { coins: number; days: number }>();
    for (const att of weeklyDailyAttempts) {
      const prev = m.get(att.studentId) ?? { coins: 0, days: 0 };
      m.set(att.studentId, {
        coins: prev.coins + (att.coinsEarned || 0),
        days: prev.days + 1,
      });
    }
    return m;
  }, [weeklyDailyAttempts]);

  // Merge complete teacher-only student records with leaderboard entries
  const mergedStandings = useMemo<MergedStudentRow[]>(() => {
    const map = new Map<string, MergedStudentRow>();

    for (const st of students) {
      const lights = Math.max(0, st.knowledgeLights ?? 0);
      const w = weeklyCoinsMap.get(st.uid) ?? { coins: 0, days: 0 };
      map.set(st.uid, {
        uid: st.uid,
        displayName: st.displayName || st.username || 'طالب علم',
        email: st.email || '',
        photoUrl: st.photoUrl,
        rankTitle: getRankForLights(lights).title,
        knowledgeLights: lights,
        chaptersCompleted: st.completedChapters?.length ?? 0,
        sealsCount: st.earnedSeals?.length ?? 0,
        weeklyCoins: w.coins,
        weeklyDays: w.days,
      });
    }

    for (const lb of leaderboard) {
      const existing = map.get(lb.uid);
      const w = weeklyCoinsMap.get(lb.uid) ?? { coins: 0, days: 0 };
      if (existing) {
        const lights = Math.max(existing.knowledgeLights, lb.knowledgeLights ?? 0);
        map.set(lb.uid, {
          ...existing,
          displayName: existing.displayName || lb.displayName,
          rankTitle: lb.rankTitle || getRankForLights(lights).title,
          knowledgeLights: lights,
          chaptersCompleted: Math.max(existing.chaptersCompleted, lb.chaptersCompleted ?? 0),
          sealsCount: Math.max(existing.sealsCount, lb.sealsCount ?? 0),
          weeklyCoins: w.coins,
          weeklyDays: w.days,
        });
      } else {
        const lights = Math.max(0, lb.knowledgeLights ?? 0);
        map.set(lb.uid, {
          uid: lb.uid,
          displayName: lb.displayName || 'طالب علم',
          email: '',
          rankTitle: lb.rankTitle || getRankForLights(lights).title,
          knowledgeLights: lights,
          chaptersCompleted: lb.chaptersCompleted ?? 0,
          sealsCount: lb.sealsCount ?? 0,
          weeklyCoins: w.coins,
          weeklyDays: w.days,
        });
      }
    }

    const list = Array.from(map.values());
    list.sort((a, b) => {
      if (sortBy === 'weeklyCoins') {
        return (
          b.weeklyCoins - a.weeklyCoins ||
          b.knowledgeLights - a.knowledgeLights ||
          a.displayName.localeCompare(b.displayName)
        );
      }
      return (
        b.knowledgeLights - a.knowledgeLights ||
        b.weeklyCoins - a.weeklyCoins ||
        a.displayName.localeCompare(b.displayName)
      );
    });
    return list;
  }, [students, leaderboard, weeklyCoinsMap, sortBy]);

  const featuredByStudentId = useMemo(() => {
    const m = new Map<string, FeaturedStudent>();
    for (const f of featured) {
      m.set(f.studentId, f);
    }
    return m;
  }, [featured]);

  const sortedFeatured = useMemo(() => {
    return [...featured].sort(
      (a, b) =>
        Number(b.isActive) - Number(a.isActive) ||
        a.position - b.position ||
        b.knowledgeLights - a.knowledgeLights
    );
  }, [featured]);

  const filteredStandings = useMemo(() => {
    if (!searchTerm.trim()) return mergedStandings;
    const q = searchTerm.trim().toLowerCase();
    return mergedStandings.filter(
      (row) =>
        row.displayName.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q) ||
        row.rankTitle.toLowerCase().includes(q)
    );
  }, [mergedStandings, searchTerm]);

  const getNextPosition = (): number => {
    const used = new Set(featured.filter((f) => f.isActive).map((f) => f.position));
    let pos = 1;
    while (used.has(pos) && pos < 50) pos += 1;
    return pos;
  };

  const handleQuickNominate = async (row: MergedStudentRow, positionOverride?: number) => {
    setBusyId(row.uid);
    setStatusMsg(null);
    const nextPos = positionOverride ?? getNextPosition();
    const defaultNote =
      nextPos === 1
        ? 'ما شاء اللہ! اس ہفتے شاندار محنت اور پہلی پوزیشن حاصل کی۔'
        : 'اس ہفتے بہترین کارکردگی اور محنت پر نمایاں نامزدگی۔';

    try {
      const saved = await nominateFeaturedStudent({
        studentId: row.uid,
        displayName: row.displayName,
        rankTitle: row.rankTitle,
        position: nextPos,
        note: defaultNote,
        weekLabel: defaultWeekLabel.trim() || getDefaultWeekLabel(),
        knowledgeLights: row.knowledgeLights,
        chaptersCompleted: row.chaptersCompleted,
        isActive: true,
        teacherUid,
      });
      const updated = [...featured.filter((f) => f.id !== saved.id), saved].sort(
        (a, b) => Number(b.isActive) - Number(a.isActive) || a.position - b.position
      );
      onFeaturedChanged(updated);
      setStatusMsg({
        type: 'ok',
        text: `${row.displayName} کو پوزیشن ${nextPos} پر نامزد کر دیا گیا۔`,
      });
    } catch {
      setStatusMsg({
        type: 'err',
        text: 'نامزدگی محفوظ نہیں ہو سکی۔ دوبارہ کوشش کریں۔',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdateFeatured = async (item: FeaturedStudent) => {
    setBusyId(item.id);
    setStatusMsg(null);
    try {
      const saved = await nominateFeaturedStudent({
        studentId: item.studentId,
        displayName: item.displayName,
        rankTitle: item.rankTitle,
        position: item.position,
        note: item.note,
        weekLabel: item.weekLabel,
        knowledgeLights: item.knowledgeLights,
        chaptersCompleted: item.chaptersCompleted,
        isActive: item.isActive,
        teacherUid,
      });
      const updated = [...featured.filter((f) => f.id !== saved.id), saved].sort(
        (a, b) => Number(b.isActive) - Number(a.isActive) || a.position - b.position
      );
      onFeaturedChanged(updated);
      setStatusMsg({
        type: 'ok',
        text: `${saved.displayName} کی تفصیل محفوظ کر دی گئی۔`,
      });
    } catch {
      setStatusMsg({
        type: 'err',
        text: 'تبدیلیاں محفوظ کرنے میں مسئلہ پیش آیا۔',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleRemoveFeatured = async (item: FeaturedStudent) => {
    setBusyId(item.id);
    setStatusMsg(null);
    try {
      await removeFeaturedStudent(item.id);
      onFeaturedChanged(featured.filter((f) => f.id !== item.id));
      setStatusMsg({
        type: 'ok',
        text: `${item.displayName} کو نمایاں فہرست سے ہٹا دیا گیا۔`,
      });
    } catch {
      setStatusMsg({
        type: 'err',
        text: 'نامزدگی حذف کرنے میں مسئلہ پیش آیا۔',
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Privacy & Weekend Display Notice */}
      <div className="bg-gradient-to-l from-[#6B4E16] via-[#7E5D1E] to-[#563E10] text-white rounded-2xl p-5 sm:p-6 border border-[#E5BC5E]/40 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#F8E2A6]">
              <Crown className="w-4 h-4" />
              <span>صرف استاد کے پینل کے لیے مکمل فہرست</span>
            </div>
            <h2 className="font-editorial text-xl sm:text-2xl font-bold text-white">
              نمایاں طالب علم کی نامزدگی اور ہفتہ وار پہلی پوزیشن
            </h2>
            <p className="text-xs sm:text-sm text-[#F5E4BE]/95 leading-[1.95] max-w-2xl">
              مکمل فہرست صرف آپ کو یہاں نظر آتی ہے۔ دیگر تمام طلباء کو صرف وہی نام دکھائی دیتے ہیں جنہیں آپ نامزد کریں۔ ہوم ڈسپلے پر یہ نام ہفتہ اور اتوار (2 دن) خودکار نظر آتے ہیں، اور «نمایاں طالب علم» فولڈر میں پہلی پوزیشن والے طالب علم کا نام خوبصورت انداز میں نمایاں رہتا ہے۔
            </p>
          </div>
          <div
            className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 shrink-0 border ${
              weekendLive
                ? 'bg-[#0F3D34] border-[#A9DFCE]/50 text-[#A9DFCE]'
                : 'bg-black/25 border-[#F5E4BE]/35 text-[#F8E2A6]'
            }`}
          >
            <CalendarDays className="w-4 h-4" />
            <span>
              {weekendLive
                ? 'آج ہفتہ / اتوار: ہوم ڈسپلے پر فعال'
                : 'آئندہ ہفتہ اور اتوار کو ہوم پر دکھے گا'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-white/15">
          <label className="text-xs font-semibold text-[#F5E4BE]">
            ہفتہ کا عنوان (نئی نامزدگی کے لیے):
          </label>
          <input
            type="text"
            value={defaultWeekLabel}
            onChange={(e) => setDefaultWeekLabel(e.target.value)}
            maxLength={60}
            className="px-3 py-1.5 text-xs sm:text-sm rounded-lg bg-white/95 text-[#1A211F] border border-[#E5BC5E]/40 focus:outline-none focus:border-[#F2D58C] w-full sm:w-72"
          />
        </div>
      </div>

      {statusMsg && (
        <div
          className={`p-3.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-2 ${
            statusMsg.type === 'ok'
              ? 'bg-[#E7F0ED] border-[#0F3D34]/25 text-[#0F3D34]'
              : 'bg-[#FAF0F0] border-[#9A3434]/30 text-[#9A3434]'
          }`}
        >
          {statusMsg.type === 'ok' ? (
            <Check className="w-4 h-4 shrink-0" />
          ) : (
            <Award className="w-4 h-4 shrink-0" />
          )}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Section 1: Currently Nominated Featured Students */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-[#A67C2E]" />
          <h3 className="font-editorial text-xl font-bold text-[#1A211F] dark:text-[#F0ECE1]">
            اس وقت نامزد نمایاں طالب علم ({sortedFeatured.length})
          </h3>
        </div>

        {sortedFeatured.length === 0 ? (
          <div className="bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl p-8 text-center text-sm text-[#525E59] dark:text-[#C5D1CC]">
            ابھی کوئی طالب علم نامزد نہیں ہے۔ نیچے مکمل فہرست سے «پوزیشن 1» یا «نامزد کریں» دبائیں تاکہ وہ «نمایاں طالب علم» فولڈر اور ہفتہ / اتوار کے ڈسپلے پر ظاہر ہو۔
          </div>
        ) : (
          <div className="space-y-3">
            {sortedFeatured.map((item) => (
              <NominatedStudentEditorCard
                key={item.id}
                item={item}
                studentPhotoUrl={students.find((s) => s.uid === item.studentId)?.photoUrl}
                busy={busyId === item.id}
                onSave={handleUpdateFeatured}
                onRemove={handleRemoveFeatured}
                onOpenLightbox={onOpenLightbox}
              />
            ))}
          </div>
        )}
      </section>

      {/* Section 2: Complete Teacher-Only Leaderboard of ALL Students */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Star className="w-5 h-5 text-[#0F3D34]" />
            <h3 className="font-editorial text-xl font-bold text-[#1A211F] dark:text-[#F0ECE1]">
              تمام طلباء کی مکمل فہرست — صرف استاد کے لیے ({mergedStandings.length})
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex p-1 rounded-lg bg-[#EFECE4] dark:bg-[#192A26] border border-[#DED9CC] dark:border-[#243B35]">
              <button
                type="button"
                onClick={() => setSortBy('weeklyCoins')}
                className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer ${
                  sortBy === 'weeklyCoins'
                    ? 'bg-[#A67C2E] text-white'
                    : 'text-[#525E59] dark:text-[#C5D1CC]'
                }`}
              >
                ہفتہ وار کوائن
              </button>
              <button
                type="button"
                onClick={() => setSortBy('lights')}
                className={`px-2.5 py-1 rounded-md text-xs font-bold cursor-pointer ${
                  sortBy === 'lights'
                    ? 'bg-[#0F3D34] text-white'
                    : 'text-[#525E59] dark:text-[#C5D1CC]'
                }`}
              >
                انوارِ علم
              </button>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#525E59] absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="نام یا ای میل تلاش کریں..."
                className="pr-8 pl-3 py-2 text-xs border border-[#DED9CC] dark:border-[#243B35] rounded-lg bg-white dark:bg-[#13221F] text-[#1A211F] dark:text-[#F0ECE1] focus:outline-none focus:border-[#0F3D34] w-48 sm:w-56"
              />
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-[860px]">
              <thead>
                <tr className="bg-[#EFECE4] dark:bg-[#192A26] border-b border-[#DED9CC] dark:border-[#243B35]">
                  <th className="py-3 px-4 text-right font-semibold">درجہ</th>
                  <th className="py-3 px-4 text-right font-semibold">طالب علم</th>
                  <th className="py-3 px-4 text-right font-semibold">ہفتہ وار کوائن (7 دن)</th>
                  <th className="py-3 px-4 text-right font-semibold">علمی مقام</th>
                  <th className="py-3 px-4 text-right font-semibold">مکمل اسباق</th>
                  <th className="py-3 px-4 text-right font-semibold">مہریں</th>
                  <th className="py-3 px-4 text-right font-semibold">انوارِ علم</th>
                  <th className="py-3 px-4 text-right font-semibold">نامزدگی</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFECE4] dark:divide-[#20332F]">
                {filteredStandings.map((row, idx) => {
                  const existingNom = featuredByStudentId.get(row.uid);
                  const isBusy = busyId === row.uid;
                  return (
                    <tr
                      key={row.uid}
                      className={
                        existingNom?.isActive
                          ? 'bg-[#FFF9E8]/70 dark:bg-[#2C2312]/40'
                          : 'hover:bg-[#F6F4EE]/60 dark:hover:bg-[#192E29]/60'
                      }
                    >
                      <td className="py-3 px-4 font-bold tabular-nums text-[#1A211F] dark:text-[#F0ECE1]">
                        {idx === 0 ? '1 ★' : idx + 1}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <StudentAvatar
                            name={row.displayName}
                            photoUrl={row.photoUrl}
                            size="sm"
                            onZoom={onOpenLightbox}
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#1A211F] dark:text-[#F0ECE1]">
                              {row.displayName}
                            </p>
                            {row.email && (
                              <p
                                className="text-[11px] text-[#525E59] dark:text-[#A8B6B0]"
                                dir="ltr"
                              >
                                {row.email}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span
                          dir="ltr"
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#FEF3C7] dark:bg-[#3A280A] text-[#92400E] dark:text-[#FCD34D] text-xs font-bold tabular-nums"
                        >
                          <Coins className="w-3.5 h-3.5" />
                          {row.weeklyCoins >= 0 ? `+${row.weeklyCoins}` : row.weeklyCoins}
                        </span>
                        <span className="text-[10.5px] text-[#525E59] dark:text-[#A8B6B0] mr-1.5">
                          ({row.weeklyDays} دن)
                        </span>
                      </td>
                      <td className="py-3 px-4 text-[#0F3D34] dark:text-[#A9DFCE] font-medium">
                        {row.rankTitle}
                      </td>
                      <td className="py-3 px-4 tabular-nums">
                        {row.chaptersCompleted}/{TOTAL_REQUIRED_MODULES}
                      </td>
                      <td className="py-3 px-4 tabular-nums font-semibold">
                        {row.sealsCount}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 font-bold text-[#A67C2E] dark:text-[#F2D58C] tabular-nums">
                          <Sun className="w-3.5 h-3.5" />
                          {row.knowledgeLights}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {existingNom ? (
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold ${
                              existingNom.isActive
                                ? existingNom.position === 1
                                  ? 'bg-[#D4AF5A]/30 text-[#6B4E16] dark:text-[#F2D58C]'
                                  : 'bg-[#E7F0ED] text-[#0F3D34] dark:bg-[#193B33] dark:text-[#A9DFCE]'
                                : 'bg-[#EFECE4] text-[#525E59]'
                            }`}
                          >
                            {existingNom.position === 1 && <Crown className="w-3.5 h-3.5" />}
                            <span>
                              {existingNom.isActive
                                ? `نامزد (پوزیشن ${existingNom.position})`
                                : `مخفی (پوزیشن ${existingNom.position})`}
                            </span>
                          </span>
                        ) : (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleQuickNominate(row, 1)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#A67C2E] hover:bg-[#8E6822] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                            >
                              <Crown className="w-3 h-3" />
                              <span>پہلی پوزیشن</span>
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleQuickNominate(row)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                            >
                              <Trophy className="w-3 h-3" />
                              <span>نامزد کریں</span>
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredStandings.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-8 text-center text-sm text-[#525E59] dark:text-[#A8B6B0]"
                    >
                      کوئی طالب علم نہیں ملا۔
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}

function NominatedStudentEditorCard({
  item,
  studentPhotoUrl,
  busy,
  onSave,
  onRemove,
  onOpenLightbox,
}: {
  item: FeaturedStudent;
  studentPhotoUrl?: string;
  busy: boolean;
  onSave: (next: FeaturedStudent) => void;
  onRemove: (item: FeaturedStudent) => void;
  onOpenLightbox?: (url: string, caption: string) => void;
}) {
  const [position, setPosition] = useState<number>(item.position);
  const [weekLabel, setWeekLabel] = useState<string>(item.weekLabel);
  const [note, setNote] = useState<string>(item.note);
  const [isActive, setIsActive] = useState<boolean>(item.isActive);

  const isFirst = position === 1;

  return (
    <div
      className={`rounded-2xl p-4 sm:p-5 border space-y-3 ${
        isFirst && isActive
          ? 'bg-gradient-to-l from-[#FFF9E8] via-white to-[#F7EBCB]/70 dark:from-[#2C2312] dark:via-[#17211E] dark:to-[#241C0D] border-[#D4AF5A]'
          : 'bg-white dark:bg-[#13221F] border-[#DED9CC] dark:border-[#243B35]'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 font-bold ${
              isFirst && isActive
                ? 'gold-seal-3d text-[#0B2822]'
                : 'bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#A9DFCE]'
            }`}
          >
            {isFirst ? <Crown className="w-5 h-5" /> : <span className="tabular-nums">{position}</span>}
          </div>
          <StudentAvatar
            name={item.displayName}
            photoUrl={studentPhotoUrl}
            size="md"
            onZoom={onOpenLightbox}
          />
          <div>
            <p className="font-editorial text-lg font-bold text-[#1A211F] dark:text-[#F0ECE1] leading-snug">
              {item.displayName}
            </p>
            <p className="text-xs text-[#525E59] dark:text-[#A8B6B0]">
              {item.rankTitle || 'طالب علم'} · {item.knowledgeLights} انوارِ علم · {item.chaptersCompleted}/{TOTAL_REQUIRED_MODULES} اسباق
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsActive((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
              isActive
                ? 'bg-[#E7F0ED] border-[#0F3D34]/30 text-[#0F3D34]'
                : 'bg-[#EFECE4] border-[#DED9CC] text-[#525E59]'
            }`}
          >
            {isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{isActive ? 'فعال' : 'مخفی'}</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => onRemove(item)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#FAF0F0] hover:bg-[#f4dfdf] text-[#9A3434] border border-[#9A3434]/20 text-xs font-bold cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>ہٹائیں</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-2 space-y-1">
          <label className="text-[11px] font-bold text-[#525E59] dark:text-[#C5D1CC]">
            پوزیشن
          </label>
          <input
            type="number"
            min={1}
            max={50}
            value={position}
            onChange={(e) => setPosition(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
            className="w-full px-3 py-2 text-sm font-bold border border-[#DED9CC] dark:border-[#243B35] rounded-lg bg-[#F6F4EE] dark:bg-[#0D1816] text-[#1A211F] dark:text-[#F0ECE1] focus:outline-none focus:border-[#0F3D34]"
          />
        </div>
        <div className="sm:col-span-4 space-y-1">
          <label className="text-[11px] font-bold text-[#525E59] dark:text-[#C5D1CC]">
            ہفتہ / دورانیہ
          </label>
          <input
            type="text"
            value={weekLabel}
            onChange={(e) => setWeekLabel(e.target.value)}
            maxLength={60}
            className="w-full px-3 py-2 text-xs sm:text-sm border border-[#DED9CC] dark:border-[#243B35] rounded-lg bg-[#F6F4EE] dark:bg-[#0D1816] text-[#1A211F] dark:text-[#F0ECE1] focus:outline-none focus:border-[#0F3D34]"
          />
        </div>
        <div className="sm:col-span-6 space-y-1">
          <label className="text-[11px] font-bold text-[#525E59] dark:text-[#C5D1CC]">
            تعریفی جملہ / کامیابی کی وجہ
          </label>
          <input
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={300}
            placeholder="مثلاً: اس ہفتے بہترین کارکردگی اور پہلی پوزیشن..."
            className="w-full px-3 py-2 text-xs sm:text-sm border border-[#DED9CC] dark:border-[#243B35] rounded-lg bg-[#F6F4EE] dark:bg-[#0D1816] text-[#1A211F] dark:text-[#F0ECE1] focus:outline-none focus:border-[#0F3D34]"
          />
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            onSave({
              ...item,
              position,
              weekLabel,
              note,
              isActive,
            })
          }
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
        >
          <Check className="w-3.5 h-3.5" />
          <span>{busy ? 'محفوظ ہو رہا ہے...' : 'تبدیلیاں محفوظ کریں'}</span>
        </button>
      </div>
    </div>
  );
}
