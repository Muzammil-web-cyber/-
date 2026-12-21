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
  const rulesLockInfo = getStageLockInfo('rules', completed, isTeacher);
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
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-10 pb-20">
      {/* Header Banner */}
      <div className="relative min-h-[210px] rounded-2xl overflow-hidden border border-[#DED9CC] bg-[#0F3D34]">
        {!bannerFailed && (
          <img
            src={LIBRARY_IMG}
            alt="علم الصرف کے ابواب کی درس گاہ"
            referrerPolicy="no-referrer"
            onError={() => setBannerFailed(true)}
            className="w-full h-full object-cover absolute inset-0"
          />
        )}
        <div className="relative z-10 bg-gradient-to-l from-[#0F3D34]/92 via-[#0F3D34]/75 to-[#0F3D34]/45 flex flex-col justify-end p-6 sm:p-8 text-white space-y-2 min-h-[210px]">
          <p className="text-sm text-white/90">5 درجات · ترتیب وار نصاب · 90% امتحان پر اگلا درجہ</p>
          <h1 className="font-editorial text-[26px] sm:text-[30px] font-bold text-white">
            مکمل 12 اسباق اور 81 صرفی قوانین
          </h1>
          <p className="text-white/90 max-w-2xl leading-[2.1]">
            ہر سبق میں آسان تعریف، مثالیں، جدول، مشق اور 45 منٹ کا امتحان (5 معروضی + 15 مشقی) شامل
            ہے۔ درجہ 4 میں 81 قوانین PDF کے ساتھ ایک ایک کر کے پڑھیں۔
          </p>
        </div>
      </div>

      {/* 5-Level Filter Bar */}
      <div className="flex flex-wrap items-center gap-2 p-1.5 bg-[#EFECE4] rounded-xl w-fit">
        <button
          type="button"
          onClick={() => setStageFilter('all')}
          className={`touch-btn px-4 py-2 text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            stageFilter === 'all'
              ? 'bg-white text-[#0F3D34] shadow-sm'
              : 'text-[#525E59] hover:text-[#1A211F]'
          }`}
        >
          تمام درجات (5)
        </button>
        {CURRICULUM_STAGES.map((st) => {
          const stLock = getStageLockInfo(st.id, completed, isTeacher);
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => setStageFilter(st.id)}
              className={`touch-btn px-4 py-2 text-sm font-bold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                stageFilter === st.id
                  ? 'bg-white text-[#0F3D34] shadow-sm'
                  : 'text-[#525E59] hover:text-[#1A211F]'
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
            className={`text-start rounded-2xl p-6 flex flex-col justify-between transition-colors cursor-pointer group border-2 ${
              !rulesLockInfo.unlocked
                ? 'bg-[#F4F1E9] border-[#DED9CC] opacity-85 hover:border-[#A67C2E]/60'
                : 'bg-[#FFFBF9] border-[#5B2333]/40 hover:border-[#5B2333]'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2 text-sm text-[#5B2333]">
                <span className="font-bold">درجہ 4 · PDF رسالہ</span>
                {rulesCompleted ? (
                  <span className="inline-flex items-center gap-1 text-[#0F3D34] font-bold">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>مکمل</span>
                  </span>
                ) : !rulesLockInfo.unlocked ? (
                  <span className="inline-flex items-center gap-1 text-[#9A3434] font-bold">
                    <Lock className="w-4 h-4 shrink-0" />
                    <span className="font-ui">LOCK 🔒</span>
                  </span>
                ) : null}
              </div>

              <h2 className="font-editorial text-[24px] font-bold text-[#2D171E] group-hover:text-[#5B2333] inline-flex items-center gap-2">
                <BookOpen className="w-5 h-5 shrink-0" />
                <span>81 صرفی قوانین (8 ابواب)</span>
              </h2>
              <p className="text-sm text-[#525E59] leading-[2.1]">
                صحیح، مہموز، مضاعف و ادغام، مثال، اجوف، ناقص، لفیف اور اسماء مشتقہ کے تمام 81 قوانین
                — ہر قانون کے ساتھ واجب/جائز حکم، مشق اور امتحان۔
              </p>
            </div>

            <div className="pt-5 mt-5 border-t border-[#F0E4E7] flex items-center justify-between text-sm">
              {!rulesLockInfo.unlocked ? (
                <span className="text-[#9A3434] font-bold">
                  پہلے {rulesLockInfo.prevStageShortTitle} پاس کریں (
                  <span className="ltr-frac">
                    {rulesLockInfo.passedCount}/{rulesLockInfo.requiredCount}
                  </span>
                  )
                </span>
              ) : (
                <>
                  <span className="text-[#5B2333] font-bold">
                    {ALL_SARFI_QAWANIN.length} قوانین · PDF
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#5B2333] font-bold">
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
          const lockInfo = getStageLockInfo(chapter.stage, completed, isTeacher);
          const locked = !lockInfo.unlocked;
          const best = getBestAttempt(chapter.id);
          const written = getWrittenCount(chapter.id);

          return (
            <button
              key={chapter.id}
              type="button"
              onClick={() => onOpenChapter(chapter.id)}
              className={`text-start rounded-2xl p-6 flex flex-col justify-between transition-colors cursor-pointer group border ${
                locked
                  ? 'bg-[#F4F1E9] border-[#DED9CC] opacity-85 hover:border-[#A67C2E]/60'
                  : 'bg-white border-[#DED9CC] hover:border-[#0F3D34]'
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 text-sm text-[#525E59]">
                  <span>
                    {chapter.stageTitle.split(':')[0]} · {chapter.difficulty}
                  </span>
                  {isCompleted ? (
                    <span className="inline-flex items-center gap-1 text-[#0F3D34] font-bold">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>مکمل</span>
                    </span>
                  ) : locked ? (
                    <span className="inline-flex items-center gap-1 text-[#9A3434] font-bold">
                      <Lock className="w-4 h-4 shrink-0" />
                      <span className="font-ui">LOCK 🔒</span>
                    </span>
                  ) : null}
                </div>

                <h2
                  className={`font-editorial text-[23px] font-bold ${
                    locked ? 'text-[#525E59]' : 'text-[#1A211F] group-hover:text-[#0F3D34]'
                  }`}
                >
                  {chapter.title}
                </h2>
                <p className="text-sm text-[#525E59] leading-[2.1]">
                  {chapter.subtitle}
                </p>
              </div>

              <div className="pt-5 mt-5 border-t border-[#EFECE4] space-y-2">
                <div className="flex items-center justify-between text-sm text-[#525E59]">
                  <span>
                    معروضی:{' '}
                    {best !== null ? (
                      <span className="ltr-frac font-bold text-[#0F3D34]">
                        {best.score}/{best.total || 10}
                      </span>
                    ) : (
                      '5 سوالات'
                    )}
                  </span>
                  <span>
                    مشقی:{' '}
                    <span className="ltr-frac font-bold text-[#1A211F]">
                      {written.total}/15
                    </span>
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm pt-1">
                  {locked ? (
                    <span className="text-[#9A3434] font-bold">
                      پہلے {lockInfo.prevStageShortTitle} پاس کریں (
                      <span className="ltr-frac">
                        {lockInfo.passedCount}/{lockInfo.requiredCount}
                      </span>
                      )
                    </span>
                  ) : (
                    <>
                      <span className="text-[#525E59]">
                        تقریباً {chapter.estimatedMinutes} منٹ
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#0F3D34] font-bold">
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
        <section className="pt-6 border-t border-[#DED9CC] space-y-4">
          <div className="flex items-center gap-2">
            <BookmarkIcon className="w-5 h-5 text-[#A67C2E] shrink-0" />
            <h2 className="font-editorial text-[24px] font-bold text-[#1A211F]">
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
                  type="button"
                  onClick={() => onOpenChapter(bm.chapterId)}
                  className="text-start flex-1 cursor-pointer"
                >
                  <p className="text-base font-bold text-[#0F3D34] hover:underline">
                    {bm.title}
                  </p>
                  {bm.note && (
                    <p className="text-sm text-[#525E59] mt-1 leading-[2]">
                      {bm.note}
                    </p>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveBookmark(bm.id)}
                  aria-label="نشان حذف کریں"
                  className="min-w-[48px] min-h-[48px] p-2 text-[#525E59] hover:text-[#9A3434] hover:bg-[#FAF0F0] rounded-xl transition-colors cursor-pointer flex items-center justify-center"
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
