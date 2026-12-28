import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  Bell,
  Calendar,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  Lock,
  RefreshCw,
  Send,
  X,
} from 'lucide-react';
import {
  deleteTestPhoto,
  fetchPublishedTests,
  fetchStudentTestSubmissions,
  submitTestAnswers,
  uploadTestPhoto,
} from '../lib/firestoreService';
import { compressNotebookImage } from '../lib/imageUtils';
import {
  formatDateUrdu,
  formatDeadlineUrdu,
  getStudentLevelId,
  getTestLevelLabel,
  isStudentEligibleForTest,
  isTestPastDeadline,
} from '../lib/testLevels';
import { cacheTestPhotoUrl, TestPhotoThumb } from './TestPhotoThumb';
import type { Test, TestSubmission, UserProfile } from '../types/sarf';

interface StudentTestViewProps {
  user: UserProfile | null;
  isTeacher?: boolean;
  onSignIn: () => void;
}

export function StudentTestView({ user, isTeacher = false, onSignIn }: StudentTestViewProps) {
  const [tests, setTests] = useState<Test[]>([]);
  const [submissions, setSubmissions] = useState<TestSubmission[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Active test being taken / viewed
  const [activeTest, setActiveTest] = useState<Test | null>(null);
  const [typedAnswers, setTypedAnswers] = useState<Record<string, string>>({});
  const [overallAnswer, setOverallAnswer] = useState('');
  const [answerPhotoIds, setAnswerPhotoIds] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitMsg, setSubmitMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Lightbox
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);
  const [lightboxCaption, setLightboxCaption] = useState<string>('');

  const studentLevelId = useMemo(
    () => getStudentLevelId(user?.completedChapters ?? []),
    [user?.completedChapters]
  );

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [publishedTests, mySubs] = await Promise.all([
        fetchPublishedTests(),
        fetchStudentTestSubmissions(user.uid),
      ]);
      const mySubTestIds = new Set(mySubs.map((s) => s.testId));
      // Show tests matching this student's level, 'all', or tests already submitted (or all for teacher preview)
      const relevant = publishedTests.filter(
        (t) =>
          isTeacher ||
          isStudentEligibleForTest(t.level, user.completedChapters ?? []) ||
          mySubTestIds.has(t.id)
      );
      setTests(relevant);
      setSubmissions(mySubs);
    } catch {
      setError('ٹیسٹ لوڈ کرنے میں مسئلہ پیش آیا۔ براہ کرم انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [user?.uid]);

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16">
        <div className="bg-[#FFFDF8] dark:bg-[#13221F] border border-[#E2DAC6] dark:border-[#243B35] rounded-3xl p-10 text-center space-y-5 shadow-sm">
          <Award className="w-10 h-10 text-[#0B3D2E] dark:text-[#E5BC5E] mx-auto" strokeWidth={1.5} />
          <h1 className="font-editorial text-3xl font-bold text-[#16221E] dark:text-[#F0ECE1]">
            My Test
          </h1>
          <p className="text-sm sm:text-base text-[#52615B] dark:text-[#C5D1CC] max-w-md mx-auto leading-relaxed">
            اپنے درجے کے ٹیسٹ دیکھنے، جوابات اور کاپی کی تصاویر جمع کروانے اور نتائج جاننے کے لیے سائن ان کریں۔
          </p>
          <button
            type="button"
            onClick={onSignIn}
            className="px-6 py-3 bg-[#0B3D2E] text-white text-sm font-bold rounded-2xl hover:bg-[#14532D] transition-colors cursor-pointer"
          >
            سائن ان کریں
          </button>
        </div>
      </div>
    );
  }

  const handleOpenTest = (test: Test) => {
    setActiveTest(test);
    const existingSub = submissions.find((s) => s.testId === test.id);
    const initialTyped: Record<string, string> = {};
    test.questions.forEach((q) => {
      const found = existingSub?.answers?.find((a) => a.questionId === q.id);
      initialTyped[q.id] = found?.typedAnswer || '';
    });
    setTypedAnswers(initialTyped);
    setOverallAnswer(existingSub?.overallAnswer || '');
    setAnswerPhotoIds([...(existingSub?.answerPhotoIds || [])]);
    setSubmitMsg(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUploadAnswerPhotos = async (files: FileList | null) => {
    if (!activeTest || !files || files.length === 0) return;
    setUploadingPhoto(true);
    setSubmitMsg(null);
    try {
      const remaining = 10 - answerPhotoIds.length;
      if (remaining <= 0) {
        setSubmitMsg({
          type: 'err',
          text: 'آپ زیادہ سے زیادہ 10 تصاویر اپلوڈ کر سکتے ہیں۔',
        });
        return;
      }
      const added: string[] = [];
      for (const file of Array.from(files).slice(0, remaining)) {
        const compressed = await compressNotebookImage(file);
        const photoId = await uploadTestPhoto({
          testId: activeTest.id,
          kind: 'answer',
          ownerId: user.uid,
          mimeType: compressed.mimeType,
          dataUrl: compressed.dataUrl,
        });
        cacheTestPhotoUrl(photoId, compressed.dataUrl);
        added.push(photoId);
      }
      setAnswerPhotoIds((prev) => [...prev, ...added]);
    } catch (err) {
      setSubmitMsg({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'تصویر اپلوڈ نہیں ہو سکی۔ دوبارہ کوشش کریں۔',
      });
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemoveAnswerPhoto = async (photoId: string, canDeleteRemote: boolean) => {
    setAnswerPhotoIds((prev) => prev.filter((id) => id !== photoId));
    if (canDeleteRemote) {
      try {
        await deleteTestPhoto(photoId);
      } catch {
        // Ignore if already submitted / referenced
      }
    }
  };

  const handleSubmitTest = async () => {
    if (!activeTest || submitting || uploadingPhoto) return;
    const hasAnyText =
      overallAnswer.trim().length > 0 ||
      activeTest.questions.some((q) => (typedAnswers[q.id] || '').trim().length > 0);
    const hasAnyPhoto = answerPhotoIds.length > 0;
    if (!hasAnyText && !hasAnyPhoto) {
      setSubmitMsg({
        type: 'err',
        text: 'براہ کرم کم از کم ایک جواب تحریر کریں یا اپنی کاپی کی تصویر اپلوڈ کریں۔',
      });
      return;
    }

    setSubmitting(true);
    setSubmitMsg(null);
    try {
      const existingSub = submissions.find((s) => s.testId === activeTest.id);
      const saved = await submitTestAnswers({
        test: { id: activeTest.id, totalMarks: activeTest.totalMarks || 100 },
        profile: user,
        answers: activeTest.questions.map((q) => ({
          questionId: q.id,
          typedAnswer: typedAnswers[q.id] || '',
        })),
        overallAnswer,
        answerPhotoIds,
        existsAlready: Boolean(existingSub),
      });

      setSubmissions((prev) => {
        const exists = prev.some((s) => s.id === saved.id);
        return exists ? prev.map((s) => (s.id === saved.id ? saved : s)) : [saved, ...prev];
      });
      setSubmitMsg({
        type: 'ok',
        text: 'جمع ہو گیا — آپ کا ٹیسٹ اور تصاویر کامیابی سے استادِ محترم کو ارسال کر دی گئیں۔',
      });
    } catch {
      setSubmitMsg({
        type: 'err',
        text: 'جمع کروانے میں ناکامی۔ ممکن ہے آخری تاریخ ختم ہو گئی ہو یا ٹیسٹ بند ہو چکا ہو۔',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const pendingTestsCount = tests.filter((t) => {
    const sub = submissions.find((s) => s.testId === t.id);
    return !sub && !t.isClosed && !isTestPastDeadline(t.deadline);
  }).length;

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-6 py-6 sm:py-10 pb-20 space-y-6 page-enter">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#DED9CC] dark:border-[#243B35] pb-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0F3D34] dark:text-[#E5BC5E]">
            <Bell className="w-4 h-4 text-[#A67C2E] dark:text-[#E5BC5E]" />
            <span>میرا درجہ: {getTestLevelLabel(studentLevelId, true)}</span>
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#1A211F] dark:text-[#F0ECE1]">
            My Test
          </h1>
          <p className="text-xs sm:text-sm text-[#525E59] dark:text-[#A8B6B0]">
            استادِ محترم کے دیے ہوئے ٹیسٹ حل کریں، اپنی کاپی کی تصاویر اپلوڈ کریں اور نمبر و تبصرہ دیکھیں۔
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] hover:border-[#0F3D34] text-[#0F3D34] dark:text-[#F2D58C] rounded-xl cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>تازہ کریں</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-[#FAF0F0] border border-[#9A3434]/30 rounded-xl text-sm text-[#9A3434] flex items-center gap-2 font-semibold">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {!activeTest && pendingTestsCount > 0 && (
        <div className="p-4 rounded-2xl bg-[#E7F0ED] dark:bg-[#17362F] border border-[#0F3D34]/25 dark:border-[#E5BC5E]/35 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-sm font-bold text-[#0F3D34] dark:text-[#F2D58C]">
            <Bell className="w-5 h-5 text-[#A67C2E] dark:text-[#E5BC5E] shrink-0" />
            <span>آپ کا نیا ٹیسٹ آ گیا ہے ({pendingTestsCount} ٹیسٹ منتظر)</span>
          </div>
          <span className="text-xs font-semibold text-[#525E59] dark:text-[#C5D1CC]">
            نیچے فہرست سے کھول کر حل کریں
          </span>
        </div>
      )}

      {activeTest ? (
        (() => {
          const sub = submissions.find((s) => s.testId === activeTest.id);
          const isGraded = sub?.status === 'graded';
          const deadlinePassed = isTestPastDeadline(activeTest.deadline);
          const readOnly = isGraded || activeTest.isClosed || deadlinePassed;
          const maxMarks = sub?.totalMarks || activeTest.totalMarks || 100;

          return (
            <div className="bg-[#FFFDF8] dark:bg-[#13221F] border border-[#E2DAC6] dark:border-[#243B35] rounded-3xl p-4 sm:p-7 space-y-6 shadow-sm">
              {/* Test Top Bar */}
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EFECE4] dark:border-[#243B35] pb-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-[#0F3D34] dark:text-[#A9DFCE] bg-[#E7F0ED] dark:bg-[#193B33] px-2.5 py-0.5 rounded-lg">
                      {getTestLevelLabel(activeTest.level, true)}
                    </span>
                    <span className="text-[#525E59] dark:text-[#A8B6B0] inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {formatDateUrdu(activeTest.testDate)}
                    </span>
                    <span className="text-[#A67C2E] dark:text-[#E5BC5E] font-semibold inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      آخری تاریخ: {formatDeadlineUrdu(activeTest.deadline)}
                    </span>
                    <span className="font-bold text-[#1A211F] dark:text-[#F0ECE1]">
                      کل نمبر: {activeTest.totalMarks}
                    </span>
                  </div>
                  <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1A211F] dark:text-[#F0ECE1]">
                    {activeTest.title}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTest(null)}
                  className="px-4 py-2 text-xs font-bold border border-[#DED9CC] dark:border-[#243B35] hover:border-[#0F3D34] rounded-xl text-[#525E59] dark:text-[#C5D1CC] cursor-pointer"
                >
                  ← واپس تمام ٹیسٹ
                </button>
              </div>

              {/* Graded Result OR Submitted Banner */}
              {sub && (
                <div
                  className={`p-4 rounded-xl border text-xs sm:text-sm space-y-1.5 ${
                    isGraded
                      ? 'bg-[#E7F0ED] dark:bg-[#16362E] border-[#0F3D34]/35 text-[#0F3D34] dark:text-[#A9DFCE]'
                      : 'bg-[#FBF3E0] dark:bg-[#2F2411] border-[#A67C2E]/35 text-[#7A5917] dark:text-[#F2D58C]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-bold flex items-center gap-2">
                      {isGraded ? (
                        <ClipboardCheck className="w-4 h-4 shrink-0" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      )}
                      <span>
                        {isGraded
                          ? `آپ کے ٹیسٹ کا نتیجہ آ گیا ہے — نمبر: ${sub.teacherScore}/${maxMarks}`
                          : 'جمع ہو گیا — آپ کا ٹیسٹ استادِ محترم کو موصول ہو چکا ہے۔'}
                      </span>
                    </p>
                    <span className="px-2.5 py-0.5 rounded-md bg-white/85 dark:bg-[#0E1A18] text-xs font-bold">
                      {isGraded ? 'چیک شدہ' : 'زیرِ جائزہ'}
                    </span>
                  </div>
                  {sub.teacherFeedback && (
                    <p className="text-xs sm:text-sm leading-[1.9] pt-1 border-t border-current/15">
                      <strong>استاد کا تبصرہ:</strong> {sub.teacherFeedback}
                    </p>
                  )}
                </div>
              )}

              {/* Closed / Deadline Banner */}
              {(activeTest.isClosed || deadlinePassed) && (
                <div className="p-3.5 bg-[#FAF0F0] dark:bg-[#321B1B] border border-[#9A3434]/30 rounded-xl text-xs sm:text-sm text-[#9A3434] dark:text-[#F09A9A] font-semibold flex items-center gap-2">
                  <Lock className="w-4 h-4 shrink-0" />
                  <span>
                    {activeTest.isClosed
                      ? 'یہ ٹیسٹ استادِ محترم نے بند کر دیا ہے۔ اب نیا جواب جمع نہیں ہو سکتا، البتہ آپ سوالات اور اپنا ریکارڈ دیکھ سکتے ہیں۔'
                      : `اس ٹیسٹ کی آخری تاریخ (${formatDeadlineUrdu(activeTest.deadline)}) گزر چکی ہے۔ اب جواب جمع کروانا بند ہے، لیکن آپ ٹیسٹ اور اپنا جواب دیکھ سکتے ہیں۔`}
                  </span>
                </div>
              )}

              {/* Overall Question Paper Photos (if teacher uploaded paper images) */}
              {activeTest.questionPhotoIds?.length > 0 && (
                <div className="p-4 sm:p-5 bg-[#F6F4EE] dark:bg-[#0E1A18] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl space-y-3">
                  <p className="text-xs sm:text-sm font-bold text-[#0F3D34] dark:text-[#F2D58C] flex items-center gap-1.5">
                    <Camera className="w-4 h-4" />
                    <span>سوالنامے کی تصاویر ({activeTest.questionPhotoIds.length}) — بڑا کر کے دیکھنے کے لیے کلک کریں</span>
                  </p>
                  <div className="flex flex-wrap gap-3">
                    {activeTest.questionPhotoIds.map((pid, idx) => (
                      <TestPhotoThumb
                        key={pid}
                        photoId={pid}
                        alt={`سوالنامہ صفحہ ${idx + 1}`}
                        onZoom={(url, cap) => {
                          setLightboxUrl(url);
                          setLightboxCaption(cap);
                        }}
                      />
                    ))}
                  </div>
                </div>
              )}

              {/* Written Questions + Per-Question Answers */}
              {activeTest.questions.length > 0 && (
                <div className="space-y-4">
                  {activeTest.questions.map((q, qIdx) => (
                    <div
                      key={q.id}
                      className="p-4 sm:p-5 bg-[#FAF7F0] dark:bg-[#0E1A18] border border-[#E2DAC6] dark:border-[#243B35] rounded-3xl space-y-3"
                    >
                      <div className="space-y-2">
                        <span className="inline-flex px-2.5 py-0.5 rounded-lg bg-[#E8F2EE] dark:bg-[#193B33] text-[#0B3D2E] dark:text-[#A9DFCE] text-xs font-bold">
                          سوال {qIdx + 1}
                        </span>
                        {q.questionText && (
                          <p className="text-sm sm:text-base font-bold text-[#16221E] dark:text-[#F0ECE1] leading-[2] whitespace-pre-wrap">
                            {q.questionText}
                          </p>
                        )}
                        {q.photoIds?.length > 0 && (
                          <div className="flex flex-wrap gap-3 pt-1">
                            {q.photoIds.map((pid, pIdx) => (
                              <TestPhotoThumb
                                key={pid}
                                photoId={pid}
                                alt={`سوال ${qIdx + 1} تصویر ${pIdx + 1}`}
                                onZoom={(url, cap) => {
                                  setLightboxUrl(url);
                                  setLightboxCaption(cap);
                                }}
                              />
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-[#DED9CC]/70 dark:border-[#243B35]">
                        <label className="text-xs font-bold text-[#52615B] dark:text-[#C5D1CC]">
                          آپ کا جواب:
                        </label>
                        <textarea
                          rows={3}
                          maxLength={2000}
                          disabled={readOnly}
                          value={typedAnswers[q.id] || ''}
                          onChange={(e) =>
                            setTypedAnswers((prev) => ({
                              ...prev,
                              [q.id]: e.target.value,
                            }))
                          }
                          placeholder={
                            readOnly
                              ? 'کوئی تحریری جواب درج نہیں کیا گیا۔'
                              : 'اپنا جواب یہاں اردو یا عربی میں لکھیں...'
                          }
                          className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FFFDF8] dark:bg-[#13221F] border border-[#E2DAC6] dark:border-[#243B35] text-sm text-[#16221E] dark:text-[#F0ECE1] focus:outline-none focus:border-[#0B3D2E] leading-[2] disabled:opacity-75"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Overall Answer Box */}
              <div className="p-4 sm:p-5 bg-[#FAF7F0] dark:bg-[#0E1A18] border border-[#E2DAC6] dark:border-[#243B35] rounded-3xl space-y-2">
                <label className="text-xs sm:text-sm font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
                  مجموعی تحریری جواب / اضافی نوٹ (اختیاری)
                </label>
                <textarea
                  rows={3}
                  maxLength={4000}
                  disabled={readOnly}
                  value={overallAnswer}
                  onChange={(e) => setOverallAnswer(e.target.value)}
                  placeholder={
                    readOnly
                      ? 'کوئی اضافی تحریری نوٹ نہیں۔'
                      : 'اگر آپ تمام سوالات کا جواب اکٹھا لکھنا چاہیں یا استاد کے لیے کوئی نوٹ لکھنا چاہیں تو یہاں تحریر کریں...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-2xl bg-[#FFFDF8] dark:bg-[#13221F] border border-[#E2DAC6] dark:border-[#243B35] text-sm text-[#16221E] dark:text-[#F0ECE1] focus:outline-none focus:border-[#0B3D2E] leading-[2] disabled:opacity-75"
                />
              </div>

              {/* Copy / Notebook Photos Upload */}
              <div className="p-4 sm:p-5 bg-[#FAF7F0] dark:bg-[#0E1A18] border border-[#E2DAC6] dark:border-[#243B35] rounded-3xl space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-[#0F3D34] dark:text-[#F2D58C] flex items-center gap-1.5">
                      <Camera className="w-4 h-4" />
                      <span>اپنی کاپی کی تصاویر ({answerPhotoIds.length}/10)</span>
                    </p>
                    <p className="text-[11px] text-[#525E59] dark:text-[#A8B6B0]">
                      ہاتھ سے لکھی ہوئی کاپی یا رجسٹر کی ایک یا زیادہ تصاویر اپلوڈ کریں۔
                    </p>
                  </div>

                  {!readOnly && (
                    <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white dark:bg-[#13221F] border border-[#0F3D34]/35 hover:bg-[#E7F0ED] text-xs font-bold text-[#0F3D34] dark:text-[#F2D58C] cursor-pointer">
                      <Camera className="w-4 h-4" />
                      <span>{uploadingPhoto ? 'تصویر اپلوڈ ہو رہی ہے...' : 'کاپی کی تصویر اپلوڈ کریں'}</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        disabled={uploadingPhoto}
                        onChange={(e) => {
                          void handleUploadAnswerPhotos(e.target.files);
                          e.target.value = '';
                        }}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {answerPhotoIds.length > 0 ? (
                  <div className="flex flex-wrap gap-3 pt-1">
                    {answerPhotoIds.map((pid, idx) => (
                      <TestPhotoThumb
                        key={pid}
                        photoId={pid}
                        alt={`کاپی صفحہ ${idx + 1}`}
                        onZoom={(url, cap) => {
                          setLightboxUrl(url);
                          setLightboxCaption(cap);
                        }}
                        onRemove={
                          !readOnly
                            ? () => void handleRemoveAnswerPhoto(pid, !sub)
                            : undefined
                        }
                      />
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#525E59] dark:text-[#A8B6B0] italic">
                    ابھی تک کوئی تصویر منسلک نہیں کی گئی۔
                  </p>
                )}
              </div>

              {submitMsg && (
                <div
                  className={`p-4 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-2 ${
                    submitMsg.type === 'ok'
                      ? 'bg-[#E7F0ED] dark:bg-[#16362E] border-[#0F3D34]/35 text-[#0F3D34] dark:text-[#A9DFCE]'
                      : 'bg-[#FAF0F0] border-[#9A3434]/30 text-[#9A3434]'
                  }`}
                >
                  {submitMsg.type === 'ok' ? (
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 shrink-0" />
                  )}
                  <span>{submitMsg.text}</span>
                </div>
              )}

              {!readOnly && (
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    disabled={submitting || uploadingPhoto}
                    onClick={handleSubmitTest}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-50 text-white text-sm font-bold rounded-xl cursor-pointer shadow-md"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {submitting
                        ? 'جمع ہو رہا ہے...'
                        : sub
                          ? 'جوابات اپڈیٹ کر کے جمع کروائیں'
                          : 'جوابات جمع کروائیں'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          );
        })()
      ) : (
        <div className="space-y-4">
          {loading ? (
            <div className="bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl p-12 text-center text-sm text-[#525E59] dark:text-[#A8B6B0]">
              ٹیسٹ لوڈ ہو رہے ہیں...
            </div>
          ) : tests.length === 0 ? (
            <div className="bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl p-12 text-center space-y-3">
              <FileText className="w-10 h-10 text-[#0F3D34] dark:text-[#E5BC5E] mx-auto" strokeWidth={1.5} />
              <p className="font-editorial text-xl font-bold text-[#1A211F] dark:text-[#F0ECE1]">
                فی الحال آپ کے لیے کوئی ٹیسٹ موجود نہیں
              </p>
              <p className="text-sm text-[#525E59] dark:text-[#A8B6B0]">
                جب استادِ محترم آپ کے درجے کا نیا ٹیسٹ جاری کریں گے تو گھنٹی (Bell) پر اطلاع کے ساتھ وہ یہاں ظاہر ہوگا۔
              </p>
            </div>
          ) : (
            tests.map((test) => {
              const sub = submissions.find((s) => s.testId === test.id);
              const isGraded = sub?.status === 'graded';
              const deadlinePassed = isTestPastDeadline(test.deadline);
              const closedNow = test.isClosed || deadlinePassed;
              const maxMarks = sub?.totalMarks || test.totalMarks || 100;

              return (
                <div
                  key={test.id}
                  className="bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] hover:border-[#0F3D34] dark:hover:border-[#E5BC5E] rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-[#0F3D34] dark:text-[#A9DFCE] bg-[#E7F0ED] dark:bg-[#193B33] px-2.5 py-0.5 rounded-lg">
                        {getTestLevelLabel(test.level, true)}
                      </span>
                      <span className="text-[#525E59] dark:text-[#A8B6B0] inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatDateUrdu(test.testDate)}
                      </span>
                      <span className="text-[#A67C2E] dark:text-[#E5BC5E] inline-flex items-center gap-1 font-semibold">
                        <Clock className="w-3.5 h-3.5" />
                        آخری تاریخ: {formatDeadlineUrdu(test.deadline)}
                      </span>
                    </div>

                    <h3 className="font-editorial text-xl font-bold text-[#1A211F] dark:text-[#F0ECE1]">
                      {test.title}
                    </h3>

                    <p className="text-xs text-[#525E59] dark:text-[#A8B6B0] tabular-nums">
                      سوالات: {test.questions.length}
                      {test.questionPhotoIds?.length > 0
                        ? ` · سوالنامہ تصاویر: ${test.questionPhotoIds.length}`
                        : ''}
                      {' · '}کل نمبر: {test.totalMarks}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {isGraded ? (
                      <span className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#E7F0ED] dark:bg-[#16362E] text-[#0F3D34] dark:text-[#A9DFCE]">
                        نتیجہ: {sub!.teacherScore}/{maxMarks}
                      </span>
                    ) : sub ? (
                      <span className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#FBF3E0] dark:bg-[#2F2411] text-[#7A5917] dark:text-[#F2D58C]">
                        جمع ہو گیا
                      </span>
                    ) : closedNow ? (
                      <span className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#FAF0F0] dark:bg-[#321B1B] text-[#9A3434] dark:text-[#F09A9A]">
                        {test.isClosed ? 'بند شدہ' : 'آخری تاریخ ختم'}
                      </span>
                    ) : (
                      <span className="text-xs font-bold px-3 py-1.5 rounded-lg bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#F2D58C] inline-flex items-center gap-1">
                        <Bell className="w-3.5 h-3.5 text-[#A67C2E] dark:text-[#E5BC5E]" />
                        <span>نیا ٹیسٹ</span>
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => handleOpenTest(test)}
                      className="px-4 py-2 bg-[#0F3D34] hover:bg-[#175246] text-white text-xs font-bold rounded-xl cursor-pointer"
                    >
                      {isGraded
                        ? 'نتیجہ دیکھیں'
                        : sub
                          ? closedNow
                            ? 'جواب دیکھیں'
                            : 'جواب دیکھیں / ترمیم'
                          : closedNow
                            ? 'ٹیسٹ دیکھیں'
                            : 'ٹیسٹ کھولیں'}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Fullscreen Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightboxUrl(null)}
        >
          <div
            className="max-w-4xl w-full bg-white dark:bg-[#13221F] rounded-2xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-5 py-3 border-b border-[#DED9CC] dark:border-[#243B35] bg-[#F6F4EE] dark:bg-[#0D1816]">
              <p className="text-sm font-bold text-[#1A211F] dark:text-[#F0ECE1] truncate">
                {lightboxCaption || 'تصویر کا مشاہدہ'}
              </p>
              <button
                type="button"
                onClick={() => setLightboxUrl(null)}
                className="p-1.5 text-[#525E59] hover:text-[#1A211F] rounded-lg cursor-pointer"
                aria-label="بند کریں"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 bg-[#1A211F] flex items-center justify-center max-h-[78vh] overflow-auto">
              <img
                src={lightboxUrl}
                alt={lightboxCaption || 'تصویر'}
                className="max-w-full max-h-[74vh] object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
