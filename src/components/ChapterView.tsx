import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Camera,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Image as ImageIcon,
  Keyboard,
  RotateCw,
  Send,
  Volume2,
  XCircle,
} from 'lucide-react';
import { HARAKAAT_KEYS } from '../data/conjugatorData';
import { CURRICULUM_STAGES } from '../data/curriculum';
import { buildChapterExam20, EXAM_DURATION_SECONDS } from '../lib/examBuilder';
import { compressDataUrl, compressNotebookImage, formatBytesUrdu } from '../lib/imageUtils';
import { speakArabic, speakUrdu, formatTimestampUrdu } from '../lib/speech';
import { addMistake } from '../lib/mistakeNotebook';
import {
  addBookmark,
  fetchSubmissionPhoto,
  recordObjectiveAttempt,
  removeBookmark,
  submitWrittenAnswer,
} from '../lib/firestoreService';
import { OFFLINE_ERROR_URDU, isBrowserOnline } from '../hooks/usePWA';
import type {
  Bookmark as BookmarkType,
  SarfChapter,
  SubmissionType,
  UserProfile,
  WrittenQuestion,
  WrittenSubmission,
} from '../types/sarf';

type ChapterTab = 'lesson' | 'exam';

interface ChapterViewProps {
  chapter: SarfChapter;
  user: UserProfile | null;
  submitLabel?: string;
  submittingLabel?: string;
  submissions: WrittenSubmission[];
  bookmarks: BookmarkType[];
  onBack: () => void;
  onSignIn: () => void;
  onUserUpdated: (profile: UserProfile) => void;
  onSubmissionSaved: (sub: WrittenSubmission) => void;
  onBookmarksChanged: (items: BookmarkType[]) => void;
}

interface WrittenDraft {
  mode: SubmissionType;
  typedText: string;
  photoPreview: string | null;
  photoSize: number;
  rawPhotoUrl: string | null;
  rotation: number;
}

function formatTimer(seconds: number): string {
  const s = Math.max(0, seconds);
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function ChapterView({
  chapter,
  user,
  submitLabel = 'اپنا جواب جمع کروائیں',
  submittingLabel = 'جمع ہو رہا ہے...',
  submissions,
  bookmarks,
  onBack,
  onSignIn,
  onUserUpdated,
  onSubmissionSaved,
  onBookmarksChanged,
}: ChapterViewProps) {
  const exam = useMemo(() => buildChapterExam20(chapter), [chapter]);
  const [tab, setTab] = useState<ChapterTab>('lesson');

  // Lesson section stepper (keeps lesson short and uncluttered)
  const [lessonIdx, setLessonIdx] = useState(0);

  // Unified 45-minute Exam state (5 Objective + 15 Written = 20 total)
  const [examStarted, setExamStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(EXAM_DURATION_SECONDS);
  const [examStep, setExamStep] = useState(0); // 0..4 objective, 5..19 written
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, number>>({});
  const [writtenDrafts, setWrittenDrafts] = useState<Record<string, WrittenDraft>>({});
  const [examSubmitted, setExamSubmitted] = useState(false);
  const [examSaving, setExamSaving] = useState(false);
  const [timeExpired, setTimeExpired] = useState(false);
  const [examResult, setExamResult] = useState<{
    objScore: number;
    objTotal: number;
    objPassed: boolean;
    writtenSent: number;
    lightsEarned: number;
    savedRemote: boolean;
  } | null>(null);

  // Bookmark state
  const [bmSaving, setBmSaving] = useState(false);
  const [bmNoteOpen, setBmNoteOpen] = useState(false);
  const [bmNote, setBmNote] = useState('');
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const autoSubmitTriggeredRef = useRef(false);
  const existingBookmark = bookmarks.find((b) => b.chapterId === chapter.id);
  const chapterSubs = useMemo(
    () => submissions.filter((s) => s.chapterId === chapter.id),
    [submissions, chapter.id]
  );

  // Reset state when switching chapter
  useEffect(() => {
    setTab('lesson');
    setLessonIdx(0);
    setExamStarted(false);
    setTimeLeft(EXAM_DURATION_SECONDS);
    setExamStep(0);
    setSelectedAnswers({});
    setWrittenDrafts({});
    setExamSubmitted(false);
    setExamResult(null);
    setTimeExpired(false);
    setNotice(null);
    autoSubmitTriggeredRef.current = false;
  }, [chapter.id]);

  const handleSubmitFullExam = useCallback(
    async (triggeredByTimer = false) => {
      if (examSaving || examSubmitted) return;
      if (!isBrowserOnline()) {
        setNotice({ type: 'err', text: OFFLINE_ERROR_URDU });
        return;
      }

      const objQuestions = exam.objective5;
      const answerList = objQuestions.map((q) => selectedAnswers[q.id] ?? -1);
      const objScore = objQuestions.reduce(
        (acc, q, i) => (answerList[i] === q.correctIndex ? acc + 1 : acc),
        0
      );
      const objTotal = objQuestions.length;
      const objPassed = objScore >= exam.objectivePassScore; // 5/5 (90%+)

      // Automatically save missed objective questions to Mistake Notebook
      objQuestions.forEach((q, idx) => {
        const picked = answerList[idx];
        if (picked !== q.correctIndex) {
          addMistake(user?.uid, {
            id: `ch-${chapter.id}-${q.id}`,
            source: 'chapter',
            sourceTitle: chapter.title,
            question: q.question,
            arabicPrompt: q.arabicPrompt,
            yourAnswer: picked >= 0 ? q.options[picked] : 'خالی چھوڑا گیا',
            correctAnswer: q.options[q.correctIndex],
            explanation: q.explanation,
            options: [...q.options],
            correctOptionIndex: q.correctIndex,
          });
        }
      });

      setExamSaving(true);
      setExamSubmitted(true);
      if (triggeredByTimer) setTimeExpired(true);

      let lightsEarned = objScore * 10 + (objScore === objTotal ? 40 : objPassed ? 15 : 0);
      let writtenSent = 0;
      let writtenFailed = 0;
      let savedRemote = false;

      if (user) {
        try {
          const objRes = await recordObjectiveAttempt({
            profile: user,
            chapterId: chapter.id,
            chapterNumber: chapter.number,
            chapterTitle: chapter.title,
            score: objScore,
            total: objTotal,
            answers: answerList,
          });
          onUserUpdated(objRes.updatedProfile);
          lightsEarned = objRes.lightsEarned;
          savedRemote = true;
        } catch {
          savedRemote = false;
        }

        // Submit every filled-in written answer
        for (const wq of exam.written15) {
          const draft = writtenDrafts[wq.id];
          if (!draft) continue;
          const hasTyped = draft.mode === 'typed' && draft.typedText.trim().length >= 1;
          const hasPhoto = draft.mode === 'photo' && Boolean(draft.photoPreview);
          if (!hasTyped && !hasPhoto) continue;

          const existingSub = chapterSubs.find((s) => s.questionId === wq.id);
          try {
            const saved = await submitWrittenAnswer({
              existingSubmissionId:
                existingSub && existingSub.status !== 'approved' ? existingSub.id : undefined,
              profile: user,
              chapterId: chapter.id,
              chapterTitle: chapter.title,
              questionId: wq.id,
              questionIndex: wq.index,
              questionText: wq.arabicReference
                ? `${wq.prompt} (${wq.arabicReference})`
                : wq.prompt,
              submissionType: draft.mode,
              typedAnswer: draft.typedText,
              photoData:
                draft.mode === 'photo' && draft.photoPreview
                  ? { dataUrl: draft.photoPreview, mimeType: 'image/jpeg' }
                  : null,
            });
            onSubmissionSaved(saved);
            writtenSent += 1;
          } catch {
            writtenFailed += 1;
          }
        }
      }

      setExamResult({
        objScore,
        objTotal,
        objPassed,
        writtenSent,
        lightsEarned,
        savedRemote,
      });
      setExamSaving(false);

      const hasWriteError = Boolean(user && (!savedRemote || writtenFailed > 0));
      setNotice({
        type: hasWriteError ? 'err' : 'ok',
        text: hasWriteError
          ? `انتباہ: کچھ جوابات سرور پر محفوظ نہیں ہو سکے (${!savedRemote ? 'معروضی نتیجہ محفوظ نہیں ہوا' : ''}${!savedRemote && writtenFailed > 0 ? ' · ' : ''}${writtenFailed > 0 ? `${writtenFailed} مشقی جوابات ناکام` : ''})۔ براہ کرم انٹرنیٹ چیک کریں اور دوبارہ کوشش کریں۔`
          : triggeredByTimer
            ? `45 منٹ مکمل ہونے پر امتحان خودکار جمع ہو گیا! معروضی: ${objScore}/${objTotal} · مشقی جمع شدہ: ${writtenSent}`
            : `مکمل امتحان جمع ہو گیا! معروضی: ${objScore}/${objTotal} · مشقی جمع شدہ: ${writtenSent}`,
      });
    },
    [
      chapter.id,
      chapter.number,
      chapter.title,
      chapterSubs,
      exam.objective5,
      exam.objectivePassScore,
      exam.written15,
      examSaving,
      examSubmitted,
      onSubmissionSaved,
      onUserUpdated,
      selectedAnswers,
      user,
      writtenDrafts,
    ]
  );

  // 45-minute countdown timer
  useEffect(() => {
    if (!examStarted || examSubmitted) return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          if (!autoSubmitTriggeredRef.current) {
            autoSubmitTriggeredRef.current = true;
            void handleSubmitFullExam(true);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [examStarted, examSubmitted, handleSubmitFullExam]);

  const handleToggleBookmark = async () => {
    if (!user) {
      onSignIn();
      return;
    }
    setBmSaving(true);
    try {
      if (existingBookmark) {
        await removeBookmark(existingBookmark.id);
        onBookmarksChanged(bookmarks.filter((b) => b.id !== existingBookmark.id));
        setNotice({ type: 'ok', text: 'نشانِ مطالعہ ہٹا دیا گیا۔' });
      } else {
        const bm = await addBookmark({
          userId: user.uid,
          chapterId: chapter.id,
          title: chapter.title,
          note: bmNote.trim(),
        });
        onBookmarksChanged([bm, ...bookmarks]);
        setBmNote('');
        setBmNoteOpen(false);
        setNotice({ type: 'ok', text: 'یہ باب آپ کے محفوظ نشانات میں شامل ہو گیا۔' });
      }
    } catch {
      setNotice({ type: 'err', text: 'نشان محفوظ کرنے میں مسئلہ پیش آیا۔' });
    } finally {
      setBmSaving(false);
    }
  };

  const updateDraft = (qId: string, patch: Partial<WrittenDraft>) => {
    setWrittenDrafts((prev) => ({
      ...prev,
      [qId]: {
        mode: prev[qId]?.mode ?? 'typed',
        typedText: prev[qId]?.typedText ?? '',
        photoPreview: prev[qId]?.photoPreview ?? null,
        photoSize: prev[qId]?.photoSize ?? 0,
        rawPhotoUrl: prev[qId]?.rawPhotoUrl ?? null,
        rotation: prev[qId]?.rotation ?? 0,
        ...patch,
      },
    }));
  };

  const answeredObjCount = exam.objective5.filter(
    (q) => selectedAnswers[q.id] !== undefined
  ).length;
  const filledWrittenCount = exam.written15.filter((q) => {
    const d = writtenDrafts[q.id];
    const existing = chapterSubs.some((s) => s.questionId === q.id);
    return (
      existing ||
      (d && ((d.mode === 'typed' && d.typedText.trim().length >= 1) || Boolean(d.photoPreview)))
    );
  }).length;
  const totalAnswered = answeredObjCount + filledWrittenCount;

  const activeLessonSection = chapter.sections[lessonIdx] ?? chapter.sections[0];
  const stageMeta = CURRICULUM_STAGES.find((s) => s.id === chapter.stage);
  const isObjStep = examStep < exam.objective5.length;
  const activeObjQ = isObjStep ? exam.objective5[examStep] : null;
  const activeWrittenQ = !isObjStep
    ? exam.written15[examStep - exam.objective5.length]
    : null;

  const timerColor =
    timeLeft <= 300
      ? 'bg-[#FAF0F0] border-[#9A3434]/40 text-[#9A3434]'
      : timeLeft <= 600
        ? 'bg-[#FAF3E1] border-[#A67C2E]/40 text-[#7A5615]'
        : 'bg-[#E7F0ED] border-[#0F3D34]/25 text-[#0F3D34]';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 pb-16 space-y-5 page-enter">
      {/* Compact Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0B3D2E] dark:text-[#A9DFCE] hover:underline cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>واپس</span>
        </button>

        <div className="flex items-center gap-2">
          {!existingBookmark && user && (
            <button
              onClick={() => setBmNoteOpen((v) => !v)}
              className="maktab-btn-secondary px-3 py-1.5 text-xs cursor-pointer"
            >
              یادداشت
            </button>
          )}
          <button
            onClick={handleToggleBookmark}
            disabled={bmSaving}
            className="maktab-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer"
          >
            {existingBookmark ? (
              <BookmarkCheck className="w-4 h-4 text-[#C9A227]" />
            ) : (
              <Bookmark className="w-4 h-4" />
            )}
            <span>{existingBookmark ? 'محفوظ' : 'نشان'}</span>
          </button>
        </div>
      </div>

      {bmNoteOpen && !existingBookmark && (
        <div className="maktab-card p-3 flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={bmNote}
            onChange={(e) => setBmNote(e.target.value)}
            placeholder="ذاتی یادداشت (اختیاری)..."
            className="maktab-input flex-1 px-3 py-2 text-sm"
          />
          <button
            onClick={handleToggleBookmark}
            disabled={bmSaving}
            className="maktab-btn-primary px-4 py-2 text-xs cursor-pointer"
          >
            محفوظ کریں
          </button>
        </div>
      )}

      {/* Compact Title + 2 Focused Tabs */}
      <div className="maktab-card p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs text-[#52615B] dark:text-[#A8B6B0]">
            {chapter.stageTitle} · {chapter.difficulty} · 5 معروضی + 15 مشقی (20 سوالات · 45 منٹ)
          </p>
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#16221E] dark:text-[#F0ECE1]">
            {chapter.title}
          </h1>
        </div>

        <div className="maktab-tab-bar flex items-center gap-1.5 shrink-0 w-fit">
          <button
            onClick={() => setTab('lesson')}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
              tab === 'lesson' ? 'maktab-tab-active' : 'maktab-tab-idle'
            }`}
          >
            📖 سبق و قواعد
          </button>
          <button
            onClick={() => setTab('exam')}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
              tab === 'exam' ? 'maktab-tab-active' : 'maktab-tab-idle'
            }`}
          >
            ⏱️ مکمل امتحان (20 · 45 منٹ)
          </button>
        </div>
      </div>

      {notice && (
        <div
          className={`px-4 py-2.5 rounded-2xl border text-xs sm:text-sm flex items-center gap-2 ${
            notice.type === 'ok'
              ? 'bg-[#E8F2EE] dark:bg-[#19382F] border-[#0B3D2E]/25 text-[#0B3D2E] dark:text-[#A9DFCE]'
              : 'bg-[#FAF0F0] dark:bg-[#321B1B] border-[#9A3434]/30 text-[#9A3434] dark:text-[#F09A9A]'
          }`}
        >
          {notice.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 shrink-0" />
          )}
          <span>{notice.text}</span>
        </div>
      )}

      {/* ──────────────────────────────────────────
          TAB 1: LESSON (Compact Stepper — No Long Scroll!)
          ────────────────────────────────────────── */}
      {tab === 'lesson' && activeLessonSection && (
        <div className="maktab-card p-5 sm:p-7 space-y-5">
          {stageMeta?.revisionHint && lessonIdx === 0 && (
            <div className="maktab-card-gold px-4 py-3 text-sm text-[#563E10] dark:text-[#F2D58C] leading-[2.1]">
              <strong>اعادہ: </strong>
              {stageMeta.revisionHint}
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2DAC6] dark:border-[#243B35] pb-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {chapter.sections.map((sec, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setLessonIdx(idx)}
                  className={`touch-btn px-3.5 py-2 text-sm font-bold rounded-xl cursor-pointer transition-colors ${
                    idx === lessonIdx
                      ? 'bg-[#0B3D2E] text-white'
                      : 'bg-[#FAF6EA] dark:bg-[#101C19] text-[#52615B] dark:text-[#B5C4BE] hover:text-[#16221E] border border-[#E2DAC6] dark:border-[#243B35]'
                  }`}
                >
                  حصہ {idx + 1}
                </button>
              ))}
            </div>
            <span className="text-sm text-[#52615B] dark:text-[#A8B6B0] ltr-frac font-bold">
              {lessonIdx + 1}/{chapter.sections.length}
            </span>
          </div>

          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 className="font-editorial text-2xl font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
                {activeLessonSection.heading}
              </h2>
              <button
                type="button"
                onClick={() =>
                  speakUrdu(`${activeLessonSection.heading}. ${activeLessonSection.body}`)
                }
                className="touch-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-2xl bg-[#E8F2EE] dark:bg-[#193B33] hover:bg-[#d8e7e2] text-[#0B3D2E] dark:text-[#A9DFCE] border border-[#0B3D2E]/15 text-xs font-bold cursor-pointer shrink-0"
              >
                <Volume2 className="w-4 h-4 shrink-0" />
                <span>سبق سنیں</span>
              </button>
            </div>
            <p className="text-sm sm:text-base text-[#343E3B] dark:text-[#D9E0DC] leading-[2]">
              {activeLessonSection.body}
            </p>

            {activeLessonSection.examples && activeLessonSection.examples.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {activeLessonSection.examples.map((ex, eIdx) => (
                  <div
                    key={eIdx}
                    className="maktab-inset p-3.5 space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-arabic text-xl text-[#0B3D2E] dark:text-[#F2D58C]">{ex.arabic}</p>
                      <button
                        onClick={() => speakArabic(ex.arabic.replace(/←/g, ' '))}
                        className="p-1.5 text-[#0B3D2E] dark:text-[#A9DFCE] hover:bg-[#FFFDF8] dark:hover:bg-[#19302A] rounded-lg cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#16221E] dark:text-[#E6EFEA]">{ex.meaning}</p>
                    {ex.pattern && <p className="text-[11px] text-[#52615B] dark:text-[#A8B6B0]">{ex.pattern}</p>}
                  </div>
                ))}
              </div>
            )}

            {activeLessonSection.table && (
              <div className="scroll-table-wrap pt-1 border border-[#E2DAC6] dark:border-[#243B35] rounded-2xl overflow-hidden bg-[#FFFDF8] dark:bg-[#101C19]">
                <table className="w-full text-sm border-collapse min-w-[520px]">
                  <thead>
                    <tr className="bg-[#FAF6EA] dark:bg-[#19302A] border-b border-[#E2DAC6] dark:border-[#243B35]">
                      {activeLessonSection.table.headers.map((h, hIdx) => (
                        <th
                          key={hIdx}
                          className="py-2.5 px-3 text-right font-semibold text-xs text-[#0B3D2E] dark:text-[#F2D58C]"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE4] dark:divide-[#1E332E]">
                    {activeLessonSection.table.rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td
                            key={cIdx}
                            className={`py-2.5 px-3 ${
                              /[\u064B-\u0652]/.test(cell)
                                ? 'font-arabic text-lg text-[#0B3D2E] dark:text-[#F2D58C]'
                                : 'text-xs sm:text-sm text-[#16221E] dark:text-[#E6EFEA]'
                            }`}
                          >
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E2DAC6] dark:border-[#243B35]">
            <div className="flex items-center gap-2">
              <button
                disabled={lessonIdx === 0}
                onClick={() => setLessonIdx((i) => Math.max(0, i - 1))}
                className="maktab-btn-secondary inline-flex items-center gap-1 px-3.5 py-2 text-xs disabled:opacity-40 cursor-pointer"
              >
                <ArrowRight className="w-3.5 h-3.5" />
                <span>پچھلا حصہ</span>
              </button>
              <button
                disabled={lessonIdx === chapter.sections.length - 1}
                onClick={() => setLessonIdx((i) => Math.min(chapter.sections.length - 1, i + 1))}
                className="maktab-btn-secondary inline-flex items-center gap-1 px-3.5 py-2 text-xs disabled:opacity-40 cursor-pointer"
              >
                <span>اگلا حصہ</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
            </div>
            <button
              type="button"
              onClick={() => setTab('exam')}
              className="maktab-btn-primary touch-btn px-5 py-2.5 text-sm cursor-pointer"
            >
              اب مکمل امتحان (20 سوالات · 45 منٹ) شروع کریں ←
            </button>
          </div>
        </div>
      )}

      {/* ──────────────────────────────────────────
          TAB 2: UNIFIED 20-QUESTION EXAM (5 OBJ + 15 WRITTEN · 45 MIN)
          ────────────────────────────────────────── */}
      {tab === 'exam' && !examStarted && (
        <div className="maktab-card p-7 sm:p-10 text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-[#E8F2EE] dark:bg-[#19382F] border border-[#C9A227]/35 text-[#0B3D2E] dark:text-[#F2D58C] flex items-center justify-center mx-auto">
            <Clock className="w-7 h-7" />
          </div>
          <h2 className="font-editorial text-3xl font-bold text-[#16221E] dark:text-[#F0ECE1]">
            باب {chapter.number} کا مکمل امتحان
          </h2>
          <p className="text-sm sm:text-base text-[#52615B] dark:text-[#A8B6B0] max-w-lg mx-auto leading-[2]">
            اس امتحان میں کل <strong>20 سوالات</strong> ایک ہی وقت میں حل کرنے ہیں:{' '}
            <strong>5 معروضی سوالات</strong> اور <strong>15 مشقی/تحریری سوالات</strong>۔
            کل مقررہ وقت صرف <strong>45 منٹ</strong> ہے۔ وقت ختم ہونے پر حل شدہ سوالات خودکار جمع ہو جائیں گے۔
          </p>
          <div className="grid grid-cols-3 gap-3 max-w-md mx-auto text-xs sm:text-sm">
            <div className="maktab-inset p-3">
              <p className="text-[#52615B] dark:text-[#A8B6B0]">معروضی</p>
              <p className="font-bold text-[#0B3D2E] dark:text-[#A9DFCE] text-lg tabular-nums">5</p>
            </div>
            <div className="maktab-inset p-3">
              <p className="text-[#52615B] dark:text-[#A8B6B0]">مشقی</p>
              <p className="font-bold text-[#0B3D2E] dark:text-[#A9DFCE] text-lg tabular-nums">15</p>
            </div>
            <div className="maktab-inset p-3">
              <p className="text-[#52615B] dark:text-[#A8B6B0]">مقررہ وقت</p>
              <p className="font-bold text-[#C9A227] dark:text-[#F2D58C] text-lg tabular-nums">45 منٹ</p>
            </div>
          </div>
          <div className="pt-2">
            <button
              onClick={() => {
                setExamStarted(true);
                setTimeLeft(EXAM_DURATION_SECONDS);
                autoSubmitTriggeredRef.current = false;
              }}
              className="maktab-btn-primary px-7 py-3 text-sm cursor-pointer"
            >
              ⏱️ امتحان شروع کریں (45:00)
            </button>
          </div>
        </div>
      )}

      {tab === 'exam' && examStarted && (
        <div className="space-y-4">
          {/* Compact Sticky Timer + Progress + Numbered Pills */}
          <div className="maktab-card p-4 space-y-3 sticky top-16 z-20">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-2xl border text-sm font-bold tabular-nums ${timerColor}`}>
                <Clock className="w-4 h-4" />
                <span>{formatTimer(timeLeft)}</span>
              </div>

              <div className="flex items-center gap-3 text-xs sm:text-sm text-[#52615B] dark:text-[#A8B6B0]">
                <span>معروضی: <strong className="ltr-frac">{answeredObjCount}/5</strong></span>
                <span>مشقی: <strong className="ltr-frac">{filledWrittenCount}/15</strong></span>
                <span className="font-bold text-[#0B3D2E] dark:text-[#F2D58C]">کل: <span className="ltr-frac">{totalAnswered}/20</span></span>
              </div>

              {!examSubmitted ? (
                <button
                  onClick={() => void handleSubmitFullExam(false)}
                  disabled={examSaving}
                  className="maktab-btn-primary px-4 py-2 text-xs cursor-pointer"
                >
                  {examSaving ? 'جمع ہو رہا ہے...' : submitLabel}
                </button>
              ) : (
                <button
                  onClick={() => {
                    setSelectedAnswers({});
                    setWrittenDrafts({});
                    setExamSubmitted(false);
                    setExamResult(null);
                    setTimeExpired(false);
                    setTimeLeft(EXAM_DURATION_SECONDS);
                    setExamStep(0);
                    autoSubmitTriggeredRef.current = false;
                  }}
                  className="maktab-btn-secondary px-4 py-2 text-xs cursor-pointer"
                >
                  دوبارہ امتحان دیں
                </button>
              )}
            </div>

            {/* Numbered Pills 1..20 */}
            <div className="flex flex-wrap gap-1.5">
              {Array.from({ length: exam.totalCount }).map((_, idx) => {
                const isObj = idx < 5;
                const done = isObj
                  ? selectedAnswers[exam.objective5[idx].id] !== undefined
                  : (() => {
                      const wq = exam.written15[idx - 5];
                      const d = writtenDrafts[wq.id];
                      return (
                        chapterSubs.some((s) => s.questionId === wq.id) ||
                        Boolean(
                          d &&
                            ((d.mode === 'typed' && d.typedText.trim().length >= 1) ||
                              d.photoPreview)
                        )
                      );
                    })();
                const active = idx === examStep;
                return (
                  <button
                    key={idx}
                    onClick={() => setExamStep(idx)}
                    title={isObj ? `معروضی ${idx + 1}` : `مشقی ${idx - 4}`}
                    className={`w-8 h-8 rounded-xl text-[11px] font-bold tabular-nums border cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#0B3D2E] border-[#0B3D2E] text-white'
                        : done
                          ? 'bg-[#E8F2EE] dark:bg-[#19382F] border-[#0B3D2E]/40 text-[#0B3D2E] dark:text-[#A9DFCE]'
                          : isObj
                            ? 'bg-[#FAF6EA] dark:bg-[#241C0C] border-[#C9A227]/50 text-[#6B4E16] dark:text-[#F2D58C]'
                            : 'bg-[#FAF6EA]/60 dark:bg-[#101C19] border-[#E2DAC6] dark:border-[#243B35] text-[#52615B] dark:text-[#A8B6B0]'
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Result Banner after Submit */}
          {examResult && (
            <div
              className={`rounded-2xl p-5 border space-y-1 ${
                examResult.objPassed
                  ? 'bg-[#E8F2EE] dark:bg-[#19382F] border-[#0B3D2E]/30 text-[#0B3D2E] dark:text-[#A9DFCE]'
                  : 'bg-[#FAF0F0] dark:bg-[#321B1B] border-[#9A3434]/30 text-[#9A3434] dark:text-[#F09A9A]'
              }`}
            >
              <p className="font-editorial text-2xl font-bold">
                {timeExpired ? 'وقت ختم — ' : ''}
                معروضی نتیجہ:{' '}
                <span className="ltr-frac">
                  {examResult.objScore}/{examResult.objTotal} ({Math.round((examResult.objScore / examResult.objTotal) * 100)}%)
                </span>
              </p>
              <p className="text-sm text-[#16221E] dark:text-[#DCE8E3] leading-[2]">
                {examResult.objPassed
                  ? 'ماشاءاللہ! آپ 90% یا اس سے زائد نمبروں کے ساتھ کامیاب ہو گئے ہیں۔'
                  : 'کامیابی اور اگلا درجہ کھولنے کے لیے کم از کم 5/5 (90%+) نمبر ضروری ہیں۔'}{' '}
                مشقی جمع شدہ سوالات: <strong>{examResult.writtenSent}</strong>
                {examResult.savedRemote ? ` · +${examResult.lightsEarned} انوارِ علم محفوظ ہوئے۔` : ' · نتیجہ محفوظ کرنے کے لیے سائن ان کریں۔'}
              </p>
            </div>
          )}

          {/* Active Question Card (1 of 20) */}
          {isObjStep && activeObjQ && (
            <div className="maktab-card p-5 sm:p-7 space-y-4">
              <div className="flex items-center justify-between text-xs text-[#6B4E16] dark:text-[#F2D58C]">
                <span className="font-bold">
                  حصہ اول: معروضی سوال {examStep + 1} / 5 (کل سوال {examStep + 1} / 20)
                </span>
              </div>
              <p className="text-base sm:text-lg font-semibold text-[#16221E] dark:text-[#F0ECE1] leading-relaxed">
                {activeObjQ.question}
              </p>
              {activeObjQ.arabicPrompt && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 maktab-inset">
                  <span className="font-arabic text-2xl text-[#0B3D2E] dark:text-[#F2D58C]">
                    {activeObjQ.arabicPrompt}
                  </span>
                  <button
                    onClick={() => speakArabic(activeObjQ.arabicPrompt!.replace(/·/g, ' '))}
                    className="p-1 text-[#0B3D2E] dark:text-[#A9DFCE] cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4" />
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeObjQ.options.map((opt, optIdx) => {
                  const picked = selectedAnswers[activeObjQ.id];
                  const alreadyAnswered = picked !== undefined;
                  const active = picked === optIdx;
                  const isCorrect = optIdx === activeObjQ.correctIndex;
                  const isLocked = examSubmitted || alreadyAnswered;
                  let btnStyle =
                    'bg-[#FAF6EA]/80 dark:bg-[#101C19] border-[#E2DAC6] dark:border-[#243B35] text-[#16221E] dark:text-[#F0ECE1] hover:border-[#C9A227]';
                  if (examSubmitted) {
                    if (isCorrect) {
                      btnStyle = 'bg-[#E8F2EE] dark:bg-[#19382F] border-[#0B3D2E] text-[#0B3D2E] dark:text-[#A9DFCE] font-semibold';
                    } else if (active && !isCorrect) {
                      btnStyle = 'bg-[#FAF0F0] dark:bg-[#321B1B] border-[#9A3434] text-[#9A3434] dark:text-[#F09A9A]';
                    }
                  } else if (active) {
                    btnStyle = 'bg-[#0B3D2E] border-[#0B3D2E] text-white font-semibold';
                  } else if (alreadyAnswered) {
                    btnStyle = 'bg-[#F4F3EF] dark:bg-[#0D1614] border-[#E2DAC6] dark:border-[#1E332E] text-[#7D8582] opacity-70';
                  }
                  return (
                    <button
                      key={optIdx}
                      disabled={isLocked}
                      onClick={() => {
                        if (selectedAnswers[activeObjQ.id] !== undefined || examSubmitted) return;
                        setSelectedAnswers((prev) => ({
                          ...prev,
                          [activeObjQ.id]: optIdx,
                        }));
                      }}
                      className={`text-right px-4 py-3 rounded-2xl border text-sm flex items-center justify-between gap-2 cursor-pointer disabled:cursor-not-allowed ${btnStyle}`}
                    >
                      <span>{opt}</span>
                      {examSubmitted && isCorrect && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                      {examSubmitted && active && !isCorrect && (
                        <XCircle className="w-4 h-4 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {!examSubmitted && selectedAnswers[activeObjQ.id] !== undefined && (
                <p className="text-xs text-[#6B4E16] dark:text-[#F2D58C] bg-[#FAF6EA] dark:bg-[#241C0C] border border-[#C9A227]/45 rounded-xl px-3 py-2">
                  آپ کا جواب محفوظ ہو چکا ہے — منتخب ہونے کے بعد تبدیل نہیں کیا جا سکتا۔
                </p>
              )}

              {examSubmitted && (
                <p className="text-xs text-[#52615B] dark:text-[#A8B6B0] pt-2 border-t border-[#E2DAC6] dark:border-[#243B35]">
                  <strong>وضاحت:</strong> {activeObjQ.explanation}
                </p>
              )}
            </div>
          )}

          {!isObjStep && activeWrittenQ && (
            <WrittenQuestionCard
              key={activeWrittenQ.id}
              chapter={chapter}
              question={activeWrittenQ}
              user={user}
              submitLabel={submitLabel}
              submittingLabel={submittingLabel}
              existingSub={chapterSubs.find((s) => s.questionId === activeWrittenQ.id)}
              draft={writtenDrafts[activeWrittenQ.id]}
              locked={examSubmitted}
              onDraftChange={(patch) => updateDraft(activeWrittenQ.id, patch)}
              onSignIn={onSignIn}
              onSaved={(sub) => {
                onSubmissionSaved(sub);
                setNotice({
                  type: 'ok',
                  text: `مشقی سوال ${activeWrittenQ.index} محفوظ ہو گیا۔`,
                });
              }}
            />
          )}

          {/* Stepper Footer */}
          <div className="flex items-center justify-between gap-3">
            <button
              disabled={examStep === 0}
              onClick={() => setExamStep((i) => Math.max(0, i - 1))}
              className="maktab-btn-secondary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm disabled:opacity-40 cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
              <span>پچھلا سوال</span>
            </button>
            <button
              disabled={examStep === exam.totalCount - 1}
              onClick={() => setExamStep((i) => Math.min(exam.totalCount - 1, i + 1))}
              className="maktab-btn-primary inline-flex items-center gap-1.5 px-4 py-2.5 text-xs sm:text-sm disabled:opacity-40 cursor-pointer"
            >
              <span>اگلا سوال</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function WrittenQuestionCard({
  chapter,
  question,
  user,
  submitLabel,
  submittingLabel,
  existingSub,
  draft,
  locked,
  onDraftChange,
  onSignIn,
  onSaved,
}: {
  chapter: SarfChapter;
  question: WrittenQuestion;
  user: UserProfile | null;
  submitLabel: string;
  submittingLabel: string;
  existingSub?: WrittenSubmission;
  draft?: WrittenDraft;
  locked: boolean;
  onDraftChange: (patch: Partial<WrittenDraft>) => void;
  onSignIn: () => void;
  onSaved: (sub: WrittenSubmission) => void;
}) {
  const mode = draft?.mode ?? existingSub?.submissionType ?? 'typed';
  const typedText = draft?.typedText ?? existingSub?.typedAnswer ?? '';
  const photoPreview = draft?.photoPreview ?? null;
  const photoSize = draft?.photoSize ?? 0;
  const rawPhotoUrl = draft?.rawPhotoUrl ?? null;
  const rotation = draft?.rotation ?? 0;

  const [showKeyboard, setShowKeyboard] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [existingPhotoUrl, setExistingPhotoUrl] = useState<string | null>(null);
  const [loadingExistingPhoto, setLoadingExistingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleLoadExistingPhoto = async () => {
    if (!existingSub?.hasPhoto || existingPhotoUrl) return;
    setLoadingExistingPhoto(true);
    try {
      const p = await fetchSubmissionPhoto(existingSub.id);
      if (p?.dataUrl) setExistingPhotoUrl(p.dataUrl);
    } catch {
      setError('تصویر نہیں کھل سکی۔');
    } finally {
      setLoadingExistingPhoto(false);
    }
  };

  const insertChar = (ch: string) => {
    const el = textareaRef.current;
    if (ch === '←') {
      onDraftChange({ typedText: typedText.slice(0, -1) });
      return;
    }
    if (!el) {
      onDraftChange({ typedText: typedText + ch });
      return;
    }
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const next = typedText.slice(0, start) + ch + typedText.slice(end);
    onDraftChange({ typedText: next });
    setTimeout(() => {
      el.focus();
      el.setSelectionRange(start + ch.length, start + ch.length);
    }, 0);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setCompressing(true);
    try {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onDraftChange({ rawPhotoUrl: reader.result });
        }
      };
      reader.readAsDataURL(file);
      const compressed = await compressNotebookImage(file, 0);
      onDraftChange({
        photoPreview: compressed.dataUrl,
        photoSize: compressed.byteSize,
        rotation: 0,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تصویر لوڈ کرنے میں مسئلہ پیش آیا۔');
    } finally {
      setCompressing(false);
    }
  };

  const handleRotate = async () => {
    const source = rawPhotoUrl || photoPreview;
    if (!source) return;
    const nextRot = (rotation + 90) % 360;
    setCompressing(true);
    try {
      const compressed = await compressDataUrl(source, nextRot);
      onDraftChange({
        photoPreview: compressed.dataUrl,
        photoSize: compressed.byteSize,
        rotation: nextRot,
      });
    } catch {
      setError('تصویر گھمانے میں مسئلہ پیش آیا۔');
    } finally {
      setCompressing(false);
    }
  };

  const handleSaveSingle = async () => {
    if (!user) {
      onSignIn();
      return;
    }
    setError(null);
    if (mode === 'typed' && typedText.trim().length < 1) {
      setError('براہ کرم اپنا تحریری جواب ٹائپ کریں۔');
      return;
    }
    if (mode === 'photo' && !photoPreview && !(existingSub?.hasPhoto && existingPhotoUrl)) {
      setError('براہ کرم تصویر منتخب کریں۔');
      return;
    }
    setSaving(true);
    try {
      const sub = await submitWrittenAnswer({
        existingSubmissionId:
          existingSub && existingSub.status !== 'approved' ? existingSub.id : undefined,
        profile: user,
        chapterId: chapter.id,
        chapterTitle: chapter.title,
        questionId: question.id,
        questionIndex: question.index,
        questionText: question.arabicReference
          ? `${question.prompt} (${question.arabicReference})`
          : question.prompt,
        submissionType: mode,
        typedAnswer: typedText,
        photoData:
          mode === 'photo' && photoPreview
            ? { dataUrl: photoPreview, mimeType: 'image/jpeg' }
            : null,
      });
      onSaved(sub);
    } catch {
      setError('جواب جمع نہیں ہو سکا۔ دوبارہ کوشش کریں۔');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="maktab-card p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#52615B] dark:text-[#A8B6B0]">
        <span className="font-bold text-[#0B3D2E] dark:text-[#F2D58C] tabular-nums">
          حصہ دوم: مشقی سوال {question.index} / 15 (کل سوال {question.index + 5} / 20)
        </span>
        {existingSub && (
          <span className="font-semibold text-[#0B3D2E] dark:text-[#A9DFCE]">
            {existingSub.status === 'approved'
              ? `منظور شدہ · ${existingSub.teacherScore}/10`
              : existingSub.status === 'needs_revision'
                ? 'اصلاح درکار ہے'
                : `محفوظ · ${formatTimestampUrdu(existingSub.updatedAt)}`}
          </span>
        )}
      </div>

      <p className="text-base font-semibold text-[#16221E] dark:text-[#F0ECE1] leading-relaxed">
        {question.prompt}
      </p>

      {question.arabicReference && (
        <div className="p-3 maktab-inset flex items-center justify-between gap-3">
          <span className="font-arabic text-xl text-[#0B3D2E] dark:text-[#F2D58C]">{question.arabicReference}</span>
          <button
            onClick={() => speakArabic(question.arabicReference!.replace(/·/g, ' '))}
            className="p-1.5 text-[#0B3D2E] dark:text-[#A9DFCE] cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
          </button>
        </div>
      )}

      {existingSub?.teacherFeedback && (
        <div className="p-3 bg-[#E8F2EE] dark:bg-[#19382F] border border-[#0B3D2E]/20 rounded-2xl text-xs text-[#16221E] dark:text-[#DCE8E3]">
          <strong className="text-[#0B3D2E] dark:text-[#F2D58C]">استاد کا تبصرہ: </strong>
          {existingSub.teacherFeedback}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="maktab-tab-bar flex items-center gap-1.5">
          <button
            type="button"
            disabled={locked}
            onClick={() => onDraftChange({ mode: 'typed' })}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              mode === 'typed' ? 'maktab-tab-active' : 'maktab-tab-idle'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>ٹائپ کریں</span>
          </button>
          <button
            type="button"
            disabled={locked}
            onClick={() => onDraftChange({ mode: 'photo' })}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold cursor-pointer ${
              mode === 'photo' ? 'maktab-tab-active' : 'maktab-tab-idle'
            }`}
          >
            <Camera className="w-3.5 h-3.5" />
            <span>تصویر اپلوڈ کریں</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setShowHint((v) => !v)}
          className="text-xs text-[#0B3D2E] dark:text-[#F2D58C] font-medium hover:underline cursor-pointer"
        >
          {showHint ? 'رہنمائی چھپائیں' : 'رہنمائی دیکھیں'}
        </button>
      </div>

      {showHint && (
        <div className="p-3 maktab-card-gold text-xs text-[#16221E] dark:text-[#DCE8E3] space-y-1">
          <p><strong>معیار:</strong> {question.rubricHint}</p>
          {question.sampleAnswerPreview && (
            <p><strong>اشارہ:</strong> {question.sampleAnswerPreview}</p>
          )}
        </div>
      )}

      {mode === 'typed' ? (
        <div className="space-y-2">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => setShowKeyboard((v) => !v)}
              className="inline-flex items-center gap-1 text-xs text-[#0B3D2E] dark:text-[#A9DFCE] cursor-pointer"
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span>{showKeyboard ? 'اعراب پٹی بند کریں' : 'اعراب کی بورڈ'}</span>
            </button>
          </div>
          {showKeyboard && (
            <div className="flex flex-wrap gap-1 p-2 maktab-inset">
              {HARAKAAT_KEYS.map((k) => (
                <button
                  key={k.label}
                  type="button"
                  onClick={() => insertChar(k.char)}
                  className="px-2 py-1 min-w-[34px] bg-[#FFFDF8] dark:bg-[#14221F] border border-[#E2DAC6] dark:border-[#243B35] rounded-lg text-sm font-arabic text-[#0B3D2E] dark:text-[#F2D58C] cursor-pointer"
                >
                  {k.label === '←' ? 'حذف' : k.char}
                </button>
              ))}
            </div>
          )}
          <textarea
            ref={textareaRef}
            disabled={locked}
            value={typedText}
            onChange={(e) => onDraftChange({ typedText: e.target.value })}
            rows={4}
            maxLength={4000}
            className="maktab-input w-full px-3.5 py-2.5 text-base font-arabic leading-[2]"
          />
        </div>
      ) : (
        <div className="space-y-3">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            disabled={locked}
            onChange={handleFileChange}
            className="hidden"
          />
          {!photoPreview ? (
            <button
              type="button"
              disabled={compressing || locked}
              onClick={() => fileInputRef.current?.click()}
              className="w-full border-2 border-dashed border-[#C9A227]/60 hover:border-[#0B3D2E] bg-[#FAF6EA]/70 dark:bg-[#101C19] rounded-2xl p-6 flex flex-col items-center gap-1.5 cursor-pointer"
            >
              <ImageIcon className="w-7 h-7 text-[#0B3D2E] dark:text-[#F2D58C]" />
              <span className="text-xs sm:text-sm font-semibold text-[#16221E] dark:text-[#F0ECE1]">
                {compressing ? 'تصویر تیار ہو رہی ہے...' : 'رجسٹر یا کاپی کی تصویر منتخب کریں'}
              </span>
            </button>
          ) : (
            <div className="space-y-2">
              <div className="maktab-inset p-2 flex justify-center">
                <img src={photoPreview} alt="رجسٹر تصویر" className="max-h-60 rounded-xl object-contain" />
              </div>
              <div className="flex items-center justify-between text-xs text-[#52615B] dark:text-[#A8B6B0]">
                <span>{formatBytesUrdu(photoSize)}</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRotate}
                    className="maktab-btn-secondary inline-flex items-center gap-1 px-2.5 py-1 cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>گھمائیں</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="maktab-btn-secondary px-2.5 py-1 cursor-pointer"
                  >
                    تبدیل کریں
                  </button>
                </div>
              </div>
            </div>
          )}

          {existingSub?.hasPhoto && !photoPreview && (
            existingPhotoUrl ? (
              <img src={existingPhotoUrl} alt="محفوظ تصویر" className="max-h-52 rounded-xl border border-[#E2DAC6] dark:border-[#243B35]" />
            ) : (
              <button
                type="button"
                onClick={handleLoadExistingPhoto}
                disabled={loadingExistingPhoto}
                className="maktab-btn-secondary inline-flex items-center gap-1.5 px-3 py-1.5 text-xs cursor-pointer"
              >
                <Eye className="w-3.5 h-3.5" />
                <span>{loadingExistingPhoto ? 'کھل رہی ہے...' : 'پچھلی تصویر دیکھیں'}</span>
              </button>
            )
          )}
        </div>
      )}

      {error && <p className="text-xs text-[#9A3434] dark:text-[#F09A9A]">{error}</p>}

      {!locked && (
        <div className="flex justify-end">
          <button
            type="button"
            disabled={saving || compressing}
            onClick={handleSaveSingle}
            className="maktab-btn-primary inline-flex items-center gap-1.5 px-4 py-2 text-xs cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{saving ? submittingLabel : submitLabel}</span>
          </button>
        </div>
      )}
    </div>
  );
}
