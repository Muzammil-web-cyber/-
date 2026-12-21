import { useState } from 'react';
import { CheckCircle2, Bookmark as BookmarkIcon, ArrowLeft, Lock, Trash2 } from 'lucide-react';
import { ALL_CHAPTERS, CURRICULUM_STAGES } from '../data/curriculum';
import { getStageLockInfo } from '../lib/stageUnlock';
import type { Bookmark, ObjectiveAttempt, StageId, UserProfile, WrittenSubmission } from '../types/sarf';

const LIBRARY_IMG = '/src/assets/images/library_abwab_banner_1797782043563.jpg';

interface CurriculumViewProps {
  user: UserProfile | null;
  isTeacher: boolean;
  attempts: ObjectiveAttempt[];
  submissions: WrittenSubmission[];
  bookmarks: Bookmark[];
  onOpenChapter: (chapterId: string) => void;
  onRemoveBookmark: (id: string) => void;
}

export function CurriculumView({
  user,
  isTeacher,
  attempts,
  submissions,
  bookmarks,
  onOpenChapter,
  onRemoveBookmark,
}: CurriculumViewProps) {
  const [stageFilter, setStageFilter] = useState<'all' | StageId>('all');
  const [bannerFailed, setBannerFailed] = useState(false);
  const completed = user?.completedChapters ?? [];

  const filtered =
    stageFilter === 'all'
      ? ALL_CHAPTERS
      : ALL_CHAPTERS.filter((c) => c.stage === stageFilter);

  const getBestAttempt = (chapterId: string): ObjectiveAttempt | null => {
    const chAttempts = attempts.filter((a) => a.chapterId === chapterId);
    if (chAttempts.length === 0) return null;
    return chAttempts.reduce((best, cur) => {
      const bp = best.score / (best.total || 10);
      const cp = cur.score / (cur.total || 10);
      return cp > bp ? cur : best;
    });
  };

  const getWrittenCount = (chapterId: string): { total: number; approved: number } => {
    const chSubs = submissions.filter((s) => s.chapterId === chapterId);
    const uniqueQ = new Set(chSubs.map((s) => s.questionId));
    const approvedQ = new Set(
      chSubs.filter((s) => s.status === 'approved').map((s) => s.questionId)
    );
    return { total: uniqueQ.size, approved: approvedQ.size };
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10 pb-20">
      {/* Architectural Header Banner */}
      <div className="relative h-52 sm:h-60 rounded-xl overflow-hidden border border-[#DED9CC] bg-[#0F3D34]">
        {!bannerFailed && (
          <img
            src={LIBRARY_IMG}
            alt="علم الصرف کے ابواب کی درس گاہ"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="w-full h-full object-cover"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-l from-[#0F3D34]/90 via-[#0F3D34]/65 to-[#0F3D34]/30 flex flex-col justify-end p-6 sm:p-8 text-white">
          <p className="text-xs text-white/80 mb-1">مرحلہ وار نصاب · آسان تا ماہرانہ</p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold">
            مکمل ۱۲ ابوابِ علم الصرف
          </h1>
          <p className="text-sm text-white/85 mt-1 max-w-xl">
            ہر باب میں مختصر قواعد اور ۴۵ منٹ کا ۲۰ سوالی امتحان (۵ معروضی + ۱۵ مشقی) شامل ہے۔
          </p>
        </div>
      </div>

      {/* Stage Filter Segmented Bar (Interactive buttons allowed) */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-[#EFECE4] rounded-lg w-fit">
        <button
          onClick={() => setStageFilter('all')}
          className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            stageFilter === 'all'
              ? 'bg-white text-[#0F3D34] shadow-sm'
              : 'text-[#525E59] hover:text-[#1A211F]'
          }`}
        >
          تمام ابواب (۱۲)
        </button>
        {CURRICULUM_STAGES.map((st) => {
          const stLock = getStageLockInfo(st.id, completed, isTeacher);
          return (
            <button
              key={st.id}
              onClick={() => setStageFilter(st.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1 ${
                stageFilter === st.id
                  ? 'bg-white text-[#0F3D34] shadow-sm'
                  : 'text-[#525E59] hover:text-[#1A211F]'
              }`}
            >
              {!stLock.unlocked && <Lock className="w-3 h-3" />}
              <span>{st.title.split(':')[0]}</span>
            </button>
          );
        })}
      </div>

      {/* Chapters Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map((chapter) => {
          const isCompleted = completed.includes(chapter.id);
          const lockInfo = getStageLockInfo(chapter.stage, completed, isTeacher);
          const locked = !lockInfo.unlocked;
          const best = getBestAttempt(chapter.id);
          const written = getWrittenCount(chapter.id);

          return (
            <button
              key={chapter.id}
              onClick={() => onOpenChapter(chapter.id)}
              className={`text-start rounded-xl p-6 flex flex-col justify-between transition-colors cursor-pointer group border ${
                locked
                  ? 'bg-[#F4F1E9] border-[#DED9CC] opacity-85 hover:border-[#A67C2E]/60'
                  : 'bg-white border-[#DED9CC] hover:border-[#0F3D34]'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-xs text-[#525E59]">
                  <span>
                    {chapter.stageTitle} · {chapter.difficulty}
                  </span>
                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1 text-[#0F3D34] font-semibold">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>✅ مکمل</span>
                    </span>
                  ) : locked ? (
                    <span className="inline-flex items-center gap-1 text-[#9A3434] font-semibold">
                      <Lock className="w-3.5 h-3.5" />
                      <span className="font-ui">LOCK 🔒</span>
                    </span>
                  ) : null}
                </div>

                <h2 className={`font-editorial text-xl font-bold leading-snug ${locked ? 'text-[#525E59]' : 'text-[#1A211F] group-hover:text-[#0F3D34]'}`}>
                  {chapter.title}
                </h2>
                <p className="text-sm text-[#525E59] leading-relaxed">
                  {chapter.subtitle}
                </p>
              </div>

              <div className="pt-5 mt-5 border-t border-[#EFECE4] space-y-2">
                <div className="flex items-center justify-between text-xs text-[#525E59] tabular-nums">
                  <span>
                    معروضی: {best !== null ? `${best.score}/${best.total || 10}` : '۵ سوالات'}
                  </span>
                  <span>
                    مشقی: {written.total}/15 جمع شدہ
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs pt-1">
                  {locked ? (
                    <span className="text-[#9A3434] font-medium">
                      پہلے {lockInfo.prevStageShortTitle} پاس کریں ({lockInfo.passedCount}/{lockInfo.requiredCount})
                    </span>
                  ) : (
                    <>
                      <span className="text-[#525E59] tabular-nums">
                        ⏱️ تقریباً {chapter.estimatedMinutes} منٹ
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#0F3D34] font-semibold">
                        <span>کھولیں</span>
                        <ArrowLeft className="w-3.5 h-3.5" />
                      </span>
                    </>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Personal Bookmarks Section */}
      {bookmarks.length > 0 && (
        <section className="pt-6 border-t border-[#DED9CC] space-y-4">
          <div className="flex items-center gap-2">
            <BookmarkIcon className="w-4 h-4 text-[#A67C2E]" />
            <h2 className="font-editorial text-2xl font-bold text-[#1A211F]">
              محفوظ کردہ نشانات اور نوٹس
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bookmarks.map((bm) => (
              <div
                key={bm.id}
                className="bg-white border border-[#DED9CC] rounded-xl p-5 flex items-start justify-between gap-4"
              >
                <button
                  onClick={() => onOpenChapter(bm.chapterId)}
                  className="text-right flex-1 cursor-pointer"
                >
                  <p className="text-sm font-bold text-[#0F3D34] hover:underline">
                    {bm.title}
                  </p>
                  {bm.note && (
                    <p className="text-xs text-[#525E59] mt-1 leading-relaxed">
                      {bm.note}
                    </p>
                  )}
                </button>
                <button
                  onClick={() => onRemoveBookmark(bm.id)}
                  aria-label="نشان حذف کریں"
                  className="p-2 text-[#525E59] hover:text-[#9A3434] hover:bg-[#FAF0F0] rounded-lg transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
