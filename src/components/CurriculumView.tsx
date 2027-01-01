import { useState } from 'react';
import { CheckCircle2, Bookmark as BookmarkIcon, ArrowLeft, Lock, Trash2, BookOpen } from 'lucide-react';
import { ALL_CHAPTERS, CURRICULUM_STAGES, RULES_LEVEL_COMPLETE_ID } from '../data/curriculum';
import { ALL_SARFI_QAWANIN } from '../data/sarfiQawanin';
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
  onOpenRulesLevel: () => void;
  onRemoveBookmark: (id: string) => void;
}

export function CurriculumView({
  user,
  isTeacher,
  attempts,
  submissions,
  bookmarks,
  onOpenChapter,
  onOpenRulesLevel,
  onRemoveBookmark,
}: CurriculumViewProps) {
  const [stageFilter, setStageFilter] = useState<'all' | StageId>('all');
  const [bannerFailed, setBannerFailed] = useState(false);
  const completed = user?.completedChapters ?? [];

  const filtered =
    stageFilter === 'all'
      ? ALL_CHAPTERS
      : stageFilter === 'rules'
        ? []
        : ALL_CHAPTERS.filter((c) => c.stage === stageFilter);

  const showRulesCard = stageFilter === 'all' || stageFilter === 'rules';
  const rulesLockInfo = getStageLockInfo('rules', completed, isTeacher, user?.uid, undefined, user?.teacherUnlockedLevels);
  const rulesCompleted = completed.includes(RULES_LEVEL_COMPLETE_ID);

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
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10 pb-20 page-enter">
      {/* Header Banner */}
      <div className="relative min-h-[210px] rounded-3xl overflow-hidden border-2 border-[#C9A227]/50 bg-[#0B3D2E] shadow-lg">
        {!bannerFailed && (
          <img
            src={LIBRARY_IMG}
            alt="علم الصرف کے ابواب کی درس گاہ"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="w-full h-full object-cover absolute inset-0 opacity-35"
          />
        )}
        <div className="relative z-10 bg-gradient-to-l from-[#093326]/95 via-[#0B3D2E]/85 to-[#14532D]/70 flex flex-col justify-end p-6 sm:p-8 text-white space-y-2 min-h-[210px]">
          <p className="text-sm text-[#F5D77A] font-semibold">درجات · ترتیب وار نصاب</p>
          <h1 className="font-editorial text-[26px] sm:text-[30px] font-bold text-[#FFF7DC]">
            مکمل نصاب اور اسباق
          </h1>
          <p className="text-[#E2F0EC] max-w-2xl leading-[2.1]">
            ہر سبق میں آسان تعریف، مثالیں، جدول، مشق اور امتحان شامل ہے۔
          </p>
        </div>
      </div>

      {/* 5-Level Filter Bar */}
      <div className="maktab-tab-bar">
        <button
          type="button"
          onClick={() => setStageFilter('all')}
          className={`touch-btn px-4 py-2 text-sm whitespace-nowrap shrink-0 cursor-pointer ${
            stageFilter === 'all' ? 'maktab-tab-active' : 'maktab-tab-idle'
          }`}
        >
          تمام درجات
        </button>
        {CURRICULUM_STAGES.map((st) => {
          const stLock = getStageLockInfo(st.id, completed, isTeacher, user?.uid, undefined, user?.teacherUnlockedLevels);
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setStageFilter(st.id)}
              className={`touch-btn px-4 py-2 text-sm whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                stageFilter === st.id ? 'maktab-tab-active' : 'maktab-tab-idle'
              }`}
            >
              {!stLock.unlocked && <Lock className="w-3.5 h-3.5 shrink-0" />}
              <span>{st.title.split(':')[0]}</span>
            </button>
          );
        })}
      </div>

      {/* Chapters + Level 4 Rules Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {showRulesCard && (
          <button
            type="button"
            onClick={onOpenRulesLevel}
            className={`text-start p-6 flex flex-col justify-between transition-all cursor-pointer group ${
              !rulesLockInfo.unlocked
                ? 'maktab-card opacity-85 hover:border-[#C9A227]/60'
                : 'maktab-card-gold hover:shadow-lg'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-sm text-[#8A651E] dark:text-[#F2D58C]">
                <span className="font-bold">درجہ 4 · PDF رسالہ</span>
                {rulesCompleted ? (
                  <span className="inline-flex items-center gap-1 text-[#0B3D2E] dark:text-[#A9DFCE] font-bold">
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-[#C9A227]" />
                    <span>مکمل</span>
                  </span>
                ) : !rulesLockInfo.unlocked ? (
                  <span className="inline-flex items-center gap-1 text-[#9A3434] dark:text-[#F09A9A] font-bold">
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>بند ہے</span>
                  </span>
                ) : null}
              </div>

              <h2 className="font-editorial text-[24px] font-bold text-[#0B3D2E] dark:text-[#FFF7DC] group-hover:text-[#14532D] dark:group-hover:text-[#F5D77A] inline-flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-[#C9A227] shrink-0" />
                <span>صرفی قوانین</span>
              </h2>
              <p className="text-sm text-[#52615B] dark:text-[#C5D1CC] leading-[2.1]">
                مہموز، مضاعف، مثال، اجوف، ناقص، لفیف اور اسماء مشتقہ کے قواعد، مشقیں اور امتحانات۔
              </p>
            </div>

            <div className="pt-5 mt-5 border-t border-[#C9A227]/30 flex items-center justify-between text-sm">
              {!rulesLockInfo.unlocked ? (
                <span className="text-[#9A3434] dark:text-[#F09A9A] font-bold">
                  پہلے {rulesLockInfo.prevStageShortTitle} پاس کریں (
                  <span className="ltr-frac">
                    {rulesLockInfo.passedCount}/{rulesLockInfo.requiredCount}
                  </span>
                  )
                </span>
              ) : (
                <>
                  <span className="text-[#8A651E] dark:text-[#F2D58C] font-bold">
                    {ALL_SARFI_QAWANIN.length} قوانین · PDF
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#0B3D2E] dark:text-[#F5D77A] font-bold">
                    <span>کھولیں</span>
                    <ArrowLeft className="w-4 h-4 shrink-0" />
                  </span>
                </>
              )}
            </div>
          </button>
        )}

        {filtered.map((chapter) => {
          const isCompleted = completed.includes(chapter.id);
          const lockInfo = getStageLockInfo(chapter.stage, completed, isTeacher, user?.uid, undefined, user?.teacherUnlockedLevels);
          const locked = !lockInfo.unlocked;
          const best = getBestAttempt(chapter.id);
          const written = getWrittenCount(chapter.id);

          return (
            <button
              key={chapter.id}
              type="button"
              onClick={() => onOpenChapter(chapter.id)}
              className={`text-start p-6 flex flex-col justify-between transition-all cursor-pointer group ${
                locked
                  ? 'maktab-card opacity-85 hover:border-[#C9A227]/60'
                  : 'maktab-card-interactive'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-sm text-[#52615B] dark:text-[#A8B6B0]">
                  <span>
                    {chapter.stageTitle.split(':')[0]} · {chapter.difficulty}
                  </span>
                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1 text-[#0B3D2E] dark:text-[#A9DFCE] font-bold">
                      <CheckCircle2 className="w-4 h-4 shrink-0 text-[#C9A227]" />
                      <span>مکمل</span>
                    </span>
                  ) : locked ? (
                    <span className="inline-flex items-center gap-1 text-[#9A3434] dark:text-[#F09A9A] font-bold">
                      <Lock className="w-4 h-4 shrink-0" />
                      <span>بند ہے</span>
                    </span>
                  ) : null}
                </div>

                <h2
                  className={`font-editorial text-[23px] font-bold ${
                    locked
                      ? 'text-[#52615B] dark:text-[#8E9B96]'
                      : 'text-[#16221E] dark:text-[#F0ECE1] group-hover:text-[#0B3D2E] dark:group-hover:text-[#F2D58C]'
                  }`}
                >
                  {chapter.title}
                </h2>
                <p className="text-sm text-[#52615B] dark:text-[#B5C4BE] leading-[2.1]">
                  {chapter.subtitle}
                </p>
              </div>

              <div className="pt-5 mt-5 border-t border-[#E2DAC6] dark:border-[#243B35] space-y-2">
                <div className="flex items-center justify-between text-sm text-[#52615B] dark:text-[#B5C4BE]">
                  <span>
                    معروضی:{' '}
                    {best !== null ? (
                      <span className="ltr-frac font-bold text-[#0B3D2E] dark:text-[#A9DFCE]">
                        {best.score}/{best.total || 10}
                      </span>
                    ) : (
                      '5 سوالات'
                    )}
                  </span>
                  <span>
                    مشقی:{' '}
                    <span className="ltr-frac font-bold text-[#16221E] dark:text-[#F0ECE1]">
                      {written.total}/15
                    </span>
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm pt-1">
                  {locked ? (
                    <span className="text-[#9A3434] dark:text-[#F09A9A] font-bold">
                      پہلے {lockInfo.prevStageShortTitle} پاس کریں (
                      <span className="ltr-frac">
                        {lockInfo.passedCount}/{lockInfo.requiredCount}
                      </span>
                      )
                    </span>
                  ) : (
                    <>
                      <span className="text-[#52615B] dark:text-[#A8B6B0]">
                        تقریباً {chapter.estimatedMinutes} منٹ
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#0B3D2E] dark:text-[#F2D58C] font-bold">
                        <span>کھولیں</span>
                        <ArrowLeft className="w-4 h-4 shrink-0" />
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
        <section className="pt-6 border-t border-[#E2DAC6] dark:border-[#243B35] space-y-4">
          <div className="flex items-center gap-2">
            <BookmarkIcon className="w-5 h-5 text-[#C9A227] shrink-0" />
            <h2 className="font-editorial text-[24px] font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
              محفوظ کردہ نشانات اور نوٹس
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bookmarks.map((bm) => (
              <div
                key={bm.id}
                className="maktab-card p-5 flex items-start justify-between gap-4"
              >
                <button
                  type="button"
                  onClick={() => onOpenChapter(bm.chapterId)}
                  className="text-start flex-1 cursor-pointer"
                >
                  <p className="text-base font-bold text-[#0B3D2E] dark:text-[#F2D58C] hover:underline">
                    {bm.title}
                  </p>
                  {bm.note && (
                    <p className="text-sm text-[#52615B] dark:text-[#B5C4BE] mt-1 leading-[2]">
                      {bm.note}
                    </p>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveBookmark(bm.id)}
                  aria-label="نشان حذف کریں"
                  className="min-w-[48px] min-h-[48px] p-2 text-[#52615B] dark:text-[#A8B6B0] hover:text-[#9A3434] hover:bg-[#FAF0F0] dark:hover:bg-[#321B1B] rounded-xl transition-colors cursor-pointer flex items-center justify-center"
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
