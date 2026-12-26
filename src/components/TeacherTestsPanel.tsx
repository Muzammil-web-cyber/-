import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Lock,
  Plus,
  Send,
  Trash2,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import {
  generateTestId,
  gradeTestSubmission,
  notifyStudentsOfNewTest,
  saveTest,
  setTestStatus,
  uploadTestPhoto,
} from '../lib/firestoreService';
import { compressNotebookImage } from '../lib/imageUtils';
import {
  formatDateUrdu,
  formatDeadlineUrdu,
  getDefaultDeadlineInput,
  getTestLevelLabel,
  getTodayInputDate,
  isStudentEligibleForTest,
  isTestPastDeadline,
  TEST_LEVEL_OPTIONS,
  toDatetimeLocalValue,
} from '../lib/testLevels';
import { StudentAvatar } from './StudentAvatar';
import { cacheTestPhotoUrl, TestPhotoThumb } from './TestPhotoThumb';
import type {
  Test,
  TestLevelId,
  TestQuestion,
  TestSubmission,
  UserProfile,
} from '../types/sarf';

interface TeacherTestsPanelProps {
  teacherUid: string;
  tests: Test[];
  testSubmissions: TestSubmission[];
  students: UserProfile[];
  onRefresh: () => Promise<void>;
  onTestsChanged: (next: Test[]) => void;
  onSubmissionsChanged: (next: TestSubmission[]) => void;
  onOpenLightbox: (url: string, caption: string) => void;
}

export function TeacherTestsPanel({
  teacherUid,
  tests,
  testSubmissions,
  students,
  onTestsChanged,
  onSubmissionsChanged,
  onOpenLightbox,
}: TeacherTestsPanelProps) {
  // Creator / Editor Modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingTest, setEditingTest] = useState<Test | null>(null);
  const [draftId, setDraftId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [testDate, setTestDate] = useState(getTodayInputDate());
  const [level, setLevel] = useState<TestLevelId>('all');
  const [deadline, setDeadline] = useState(getDefaultDeadlineInput(3));
  const [totalMarks, setTotalMarks] = useState(100);
  const [questions, setQuestions] = useState<TestQuestion[]>([
    { id: 'q_1', questionText: '', photoIds: [] },
  ]);
  const [questionPhotoIds, setQuestionPhotoIds] = useState<string[]>([]);
  const [publishNow, setPublishNow] = useState(true);
  const [isClosed, setIsClosed] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);

  // Checking / Grading view for selected test
  const [checkingTest, setCheckingTest] = useState<Test | null>(null);
  const [checkFilter, setCheckFilter] = useState<'all' | 'submitted' | 'graded' | 'missing'>('all');

  // Record filter
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'closed' | 'draft'>('all');

  const openNewTest = () => {
    setEditingTest(null);
    setDraftId(generateTestId());
    setTitle('');
    setTestDate(getTodayInputDate());
    setLevel('all');
    setDeadline(getDefaultDeadlineInput(3));
    setTotalMarks(100);
    setQuestions([{ id: `q_1_${Date.now().toString(36)}`, questionText: '', photoIds: [] }]);
    setQuestionPhotoIds([]);
    setPublishNow(true);
    setIsClosed(false);
    setFormError(null);
    setEditorOpen(true);
  };

  const openEditTest = (test: Test) => {
    setEditingTest(test);
    setDraftId(test.id);
    setTitle(test.title);
    setTestDate(test.testDate || getTodayInputDate());
    setLevel(test.level || 'all');
    setDeadline(toDatetimeLocalValue(test.deadline));
    setTotalMarks(test.totalMarks || 100);
    setQuestions(
      test.questions.length > 0
        ? test.questions.map((q) => ({ ...q, photoIds: [...(q.photoIds || [])] }))
        : [{ id: `q_1_${Date.now().toString(36)}`, questionText: '', photoIds: [] }]
    );
    setQuestionPhotoIds([...(test.questionPhotoIds || [])]);
    setPublishNow(test.isPublished);
    setIsClosed(test.isClosed);
    setFormError(null);
    setEditorOpen(true);
  };

  const handleUploadPaperPhotos = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingPhoto('paper');
    setFormError(null);
    try {
      const remaining = 10 - questionPhotoIds.length;
      if (remaining <= 0) {
        setFormError('سوالنامے کی زیادہ سے زیادہ 10 تصاویر اپلوڈ کی جا سکتی ہیں۔');
        return;
      }
      const added: string[] = [];
      for (const file of Array.from(files).slice(0, remaining)) {
        const compressed = await compressNotebookImage(file);
        const photoId = await uploadTestPhoto({
          testId: draftId,
          kind: 'question',
          ownerId: teacherUid,
          mimeType: compressed.mimeType,
          dataUrl: compressed.dataUrl,
        });
        cacheTestPhotoUrl(photoId, compressed.dataUrl);
        added.push(photoId);
      }
      setQuestionPhotoIds((prev) => [...prev, ...added]);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'تصویر اپلوڈ نہیں ہو سکی۔');
    } finally {
      setUploadingPhoto(null);
    }
  };

  const handleUploadQuestionPhoto = async (qId: string, files: FileList | null) => {
    if (!files || files.length === 0) return;
    setUploadingPhoto(qId);
    setFormError(null);
    try {
      const target = questions.find((q) => q.id === qId);
      const currentLen = target?.photoIds.length ?? 0;
      const remaining = 5 - currentLen;
      if (remaining <= 0) {
        setFormError('ایک سوال میں زیادہ سے زیادہ 5 تصاویر شامل کی جا سکتی ہیں۔');
        return;
      }
      const added: string[] = [];
      for (const file of Array.from(files).slice(0, remaining)) {
        const compressed = await compressNotebookImage(file);
        const photoId = await uploadTestPhoto({
          testId: draftId,
          kind: 'question',
          ownerId: teacherUid,
          mimeType: compressed.mimeType,
          dataUrl: compressed.dataUrl,
        });
        cacheTestPhotoUrl(photoId, compressed.dataUrl);
        added.push(photoId);
      }
      setQuestions((prev) =>
        prev.map((q) => (q.id === qId ? { ...q, photoIds: [...q.photoIds, ...added] } : q))
      );
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'تصویر اپلوڈ نہیں ہو سکی۔');
    } finally {
      setUploadingPhoto(null);
    }
  };

  const handleSaveTest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setFormError(null);

    if (!title.trim()) {
      setFormError('براہ کرم ٹیسٹ کا نام تحریر کریں۔');
      return;
    }
    if (!deadline) {
      setFormError('براہ کرم آخری تاریخ اور وقت منتخب کریں۔');
      return;
    }
    const validQuestions = questions.filter(
      (q) => q.questionText.trim().length > 0 || q.photoIds.length > 0
    );
    if (validQuestions.length === 0 && questionPhotoIds.length === 0) {
      setFormError('کم از کم ایک تحریری سوال لکھیں یا سوال کی تصویر اپلوڈ کریں۔');
      return;
    }

    setSaving(true);
    try {
      const wasUnpublished = !editingTest || !editingTest.isPublished;
      const saved = await saveTest({
        id: draftId,
        isNew: !editingTest,
        title: title.trim(),
        testDate: testDate || getTodayInputDate(),
        level,
        deadline,
        totalMarks,
        questions: validQuestions,
        questionPhotoIds,
        teacherUid,
        isPublished: publishNow,
        isClosed,
      });

      if (editingTest) {
        onTestsChanged(tests.map((t) => (t.id === saved.id ? saved : t)));
      } else {
        onTestsChanged([saved, ...tests]);
      }

      let notifiedCount = 0;
      if (saved.isPublished && !saved.isClosed && wasUnpublished) {
        try {
          notifiedCount = await notifyStudentsOfNewTest({ test: saved, students });
        } catch {
          // Test saved even if notification batch partially fails
        }
      }

      setEditorOpen(false);
      setBannerMsg(
        editingTest
          ? `ٹیسٹ "${saved.title}" اپڈیٹ کر دیا گیا ہے۔${
              notifiedCount > 0 ? ` ${notifiedCount} طلباء کو اطلاع بھیج دی گئی۔` : ''
            }`
          : saved.isPublished
            ? `ٹیسٹ "${saved.title}" شائع ہو گیا! ${
                notifiedCount > 0
                  ? `${notifiedCount} طلباء کو "آپ کا نیا ٹیسٹ آ گیا ہے" کی اطلاع بھیج دی گئی۔`
                  : 'متعلقہ طلباء کو اب یہ ٹیسٹ نظر آئے گا۔'
              }`
            : `ٹیسٹ "${saved.title}" بطور مسودہ محفوظ ہو گیا۔`
      );
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'ٹیسٹ محفوظ کرنے میں خرابی پیش آئی۔'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleToggleClosed = async (test: Test) => {
    const nextClosed = !test.isClosed;
    try {
      await setTestStatus({ testId: test.id, isClosed: nextClosed });
      onTestsChanged(
        tests.map((t) => (t.id === test.id ? { ...t, isClosed: nextClosed } : t))
      );
      setBannerMsg(
        nextClosed
          ? `ٹیسٹ "${test.title}" بند کر دیا گیا ہے۔ طلباء اب اسے صرف دیکھ سکیں گے، نیا جواب جمع نہیں کر سکیں گے۔`
          : `ٹیسٹ "${test.title}" دوبارہ کھول دیا گیا ہے۔`
      );
    } catch {
      setBannerMsg('ٹیسٹ کی حالت تبدیل نہیں ہو سکی۔');
    }
  };

  const handleTogglePublish = async (test: Test) => {
    const nextPub = !test.isPublished;
    try {
      await setTestStatus({ testId: test.id, isPublished: nextPub });
      onTestsChanged(
        tests.map((t) => (t.id === test.id ? { ...t, isPublished: nextPub } : t))
      );
      let notified = 0;
      if (nextPub && !test.isClosed) {
        notified = await notifyStudentsOfNewTest({ test, students });
      }
      setBannerMsg(
        nextPub
          ? `ٹیسٹ "${test.title}" طلباء کے لیے شائع کر دیا گیا۔${
              notified > 0 ? ` (${notified} طلباء کو اطلاع بھیجی گئی)` : ''
            }`
          : `ٹیسٹ "${test.title}" طلباء سے مخفی کر دیا گیا ہے۔`
      );
    } catch {
      setBannerMsg('اشاعت کی حالت تبدیل نہیں ہو سکی۔');
    }
  };

  const filteredTests = useMemo(() => {
    return tests.filter((t) => {
      const past = isTestPastDeadline(t.deadline);
      if (statusFilter === 'draft') return !t.isPublished;
      if (statusFilter === 'closed') return t.isPublished && (t.isClosed || past);
      if (statusFilter === 'active') return t.isPublished && !t.isClosed && !past;
      return true;
    });
  }, [tests, statusFilter]);

  // If teacher opened a specific test for Checking & Grading
  if (checkingTest) {
    const freshTest = tests.find((t) => t.id === checkingTest.id) ?? checkingTest;
    const subsForTest = testSubmissions.filter((s) => s.testId === freshTest.id);
    const eligibleStudents = students.filter(
      (s) =>
        s.role !== 'teacher' &&
        isStudentEligibleForTest(freshTest.level, s.completedChapters ?? [])
    );
    const submittedIds = new Set(subsForTest.map((s) => s.studentId));
    const missingStudents = eligibleStudents.filter((s) => !submittedIds.has(s.uid));
    const gradedSubs = subsForTest.filter((s) => s.status === 'graded');
    const pendingSubs = subsForTest.filter((s) => s.status !== 'graded');

    return (
      <div className="space-y-6">
        <div className="bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-0.5 rounded-lg bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#A9DFCE] font-bold">
                  {getTestLevelLabel(freshTest.level)}
                </span>
                <span className="text-[#525E59] dark:text-[#A8B6B0]">
                  تاریخ: {formatDateUrdu(freshTest.testDate)}
                </span>
                <span className="text-[#A67C2E] dark:text-[#E5BC5E] font-semibold">
                  آخری تاریخ: {formatDeadlineUrdu(freshTest.deadline)}
                </span>
              </div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1A211F] dark:text-[#F0ECE1]">
                {freshTest.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setCheckingTest(null)}
              className="px-4 py-2 rounded-xl border border-[#DED9CC] dark:border-[#243B35] hover:border-[#0F3D34] text-xs font-bold text-[#0F3D34] dark:text-[#F2D58C] cursor-pointer"
            >
              ← تمام ٹیسٹ
            </button>
          </div>

          {/* Attendance & Submission KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="rounded-xl bg-[#F6F4EE] dark:bg-[#0E1A18] border border-[#DED9CC] dark:border-[#243B35] p-3">
              <p className="text-[11px] text-[#525E59] dark:text-[#A8B6B0]">کل متعلقہ طلباء</p>
              <p className="text-2xl font-bold text-[#1A211F] dark:text-[#F0ECE1] tabular-nums">
                {eligibleStudents.length}
              </p>
            </div>
            <div className="rounded-xl bg-[#E7F0ED] dark:bg-[#16312B] border border-[#0F3D34]/20 p-3">
              <p className="text-[11px] text-[#0F3D34] dark:text-[#A9DFCE]">جمع کروا دیے</p>
              <p className="text-2xl font-bold text-[#0F3D34] dark:text-[#A9DFCE] tabular-nums">
                {subsForTest.length}
              </p>
            </div>
            <div className="rounded-xl bg-[#FBF3E0] dark:bg-[#2F2411] border border-[#A67C2E]/25 p-3">
              <p className="text-[11px] text-[#7A5917] dark:text-[#F2D58C]">چیک ہو گئے</p>
              <p className="text-2xl font-bold text-[#7A5917] dark:text-[#F2D58C] tabular-nums">
                {gradedSubs.length}
              </p>
            </div>
            <div className="rounded-xl bg-[#FAF0F0] dark:bg-[#321B1B] border border-[#9A3434]/25 p-3">
              <p className="text-[11px] text-[#9A3434] dark:text-[#F09A9A]">نہیں بھیجا</p>
              <p className="text-2xl font-bold text-[#9A3434] dark:text-[#F09A9A] tabular-nums">
                {missingStudents.length}
              </p>
            </div>
          </div>

          {/* Filter pills */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {(
              [
                ['all', `تمام جمع شدہ (${subsForTest.length})`],
                ['submitted', `چیکنگ کی منتظر (${pendingSubs.length})`],
                ['graded', `چیک ہو گئے (${gradedSubs.length})`],
                ['missing', `جنہوں نے نہیں بھیجا (${missingStudents.length})`],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setCheckFilter(k)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                  checkFilter === k
                    ? 'bg-[#0F3D34] text-white'
                    : 'bg-[#F6F4EE] dark:bg-[#0E1A18] text-[#525E59] dark:text-[#C5D1CC] hover:text-[#0F3D34]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Question Paper Reference Preview */}
        {(freshTest.questionPhotoIds?.length > 0 || freshTest.questions.length > 0) && (
          <details className="bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl p-4">
            <summary className="text-xs sm:text-sm font-bold text-[#0F3D34] dark:text-[#F2D58C] cursor-pointer">
              سوالنامہ دیکھیں ({freshTest.questions.length} سوالات
              {freshTest.questionPhotoIds?.length > 0
                ? ` · ${freshTest.questionPhotoIds.length} تصاویر`
                : ''}
              )
            </summary>
            <div className="mt-4 space-y-3 border-t border-[#EFECE4] dark:border-[#243B35] pt-3">
              {freshTest.questionPhotoIds?.length > 0 && (
                <div className="flex flex-wrap gap-3">
                  {freshTest.questionPhotoIds.map((pid, idx) => (
                    <TestPhotoThumb
                      key={pid}
                      photoId={pid}
                      alt={`سوالنامہ صفحہ ${idx + 1}`}
                      onZoom={onOpenLightbox}
                      compact
                    />
                  ))}
                </div>
              )}
              {freshTest.questions.map((q, idx) => (
                <div key={q.id} className="text-xs sm:text-sm space-y-1.5">
                  <p className="font-bold text-[#1A211F] dark:text-[#F0ECE1]">
                    سوال {idx + 1}: {q.questionText}
                  </p>
                  {q.photoIds?.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {q.photoIds.map((pid) => (
                        <TestPhotoThumb
                          key={pid}
                          photoId={pid}
                          alt={`سوال ${idx + 1}`}
                          onZoom={onOpenLightbox}
                          compact
                        />
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </details>
        )}

        {/* Who Did NOT Submit */}
        {checkFilter === 'missing' ? (
          <div className="bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl p-5 space-y-3">
            <h3 className="font-bold text-[#9A3434] dark:text-[#F09A9A] text-sm flex items-center gap-2">
              <Users className="w-4 h-4" />
              <span>جن طلباء نے ابھی تک یہ ٹیسٹ جمع نہیں کروایا ({missingStudents.length})</span>
            </h3>
            {missingStudents.length === 0 ? (
              <p className="text-sm text-[#0F3D34] dark:text-[#9CE0C9] font-semibold">
                ما شاء اللہ! اس درجے کے تمام طلباء نے ٹیسٹ جمع کروا دیا ہے۔
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {missingStudents.map((st) => (
                  <div
                    key={st.uid}
                    className="p-3 rounded-xl bg-[#FAF0F0]/70 dark:bg-[#2C1818] border border-[#9A3434]/20 flex items-center gap-2.5"
                  >
                    <StudentAvatar
                      name={st.displayName}
                      photoUrl={st.photoUrl}
                      size="sm"
                      onZoom={(url, name) => onOpenLightbox(url, `طالب علم کی تصویر: ${name}`)}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#1A211F] dark:text-[#F0ECE1] truncate">
                        {st.displayName}
                      </p>
                      <p className="text-[11px] text-[#525E59] dark:text-[#C5D1CC] truncate" dir="ltr">
                        {st.email}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {subsForTest
              .filter((s) =>
                checkFilter === 'submitted'
                  ? s.status !== 'graded'
                  : checkFilter === 'graded'
                    ? s.status === 'graded'
                    : true
              )
              .map((sub) => (
                <TestSubmissionGradeCard
                  key={sub.id}
                  test={freshTest}
                  submission={sub}
                  studentPhotoUrl={students.find((st) => st.uid === sub.studentId)?.photoUrl}
                  teacherUid={teacherUid}
                  onOpenLightbox={onOpenLightbox}
                  onGraded={(updated) => {
                    onSubmissionsChanged(
                      testSubmissions.map((item) =>
                        item.id === updated.id ? updated : item
                      )
                    );
                  }}
                />
              ))}

            {subsForTest.filter((s) =>
              checkFilter === 'submitted'
                ? s.status !== 'graded'
                : checkFilter === 'graded'
                  ? s.status === 'graded'
                  : true
            ).length === 0 && (
              <div className="bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl p-10 text-center text-sm text-[#525E59] dark:text-[#A8B6B0]">
                اس زمرے میں ابھی کوئی جمع شدہ ٹیسٹ موجود نہیں۔
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Top Action Bar */}
      <div className="bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#1A211F] dark:text-[#F0ECE1]">
            ٹیسٹ اور امتحانات کا انتظام
          </h2>
          <p className="text-xs text-[#525E59] dark:text-[#A8B6B0]">
            نیا ٹیسٹ تحریری یا تصویری سوالات کے ساتھ بنائیں، ڈیڈ لائن مقرر کریں، اور طلباء کی کاپیاں چیک کریں۔
          </p>
        </div>

        <button
          type="button"
          onClick={openNewTest}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F3D34] hover:bg-[#175246] text-white text-sm font-bold shadow-sm transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>نیا ٹیسٹ بنائیں</span>
        </button>
      </div>

      {bannerMsg && (
        <div className="p-3.5 rounded-xl bg-[#E7F0ED] dark:bg-[#17362F] border border-[#0F3D34]/25 text-xs sm:text-sm font-semibold text-[#0F3D34] dark:text-[#A9DFCE] flex items-center justify-between gap-3">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{bannerMsg}</span>
          </span>
          <button
            type="button"
            onClick={() => setBannerMsg(null)}
            className="p-1 hover:opacity-70 cursor-pointer"
            aria-label="بند کریں"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ['all', `تمام ریکارڈ (${tests.length})`],
            [
              'active',
              `جاری (${tests.filter((t) => t.isPublished && !t.isClosed && !isTestPastDeadline(t.deadline)).length})`,
            ],
            [
              'closed',
              `بند / گزشتہ (${tests.filter((t) => t.isPublished && (t.isClosed || isTestPastDeadline(t.deadline))).length})`,
            ],
            ['draft', `مسودے (${tests.filter((t) => !t.isPublished).length})`],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setStatusFilter(key)}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition-colors ${
              statusFilter === key
                ? 'bg-[#0F3D34] text-white'
                : 'bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] text-[#525E59] dark:text-[#C5D1CC]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Tests List */}
      {filteredTests.length === 0 ? (
        <div className="bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl p-12 text-center space-y-3">
          <ClipboardCheck className="w-10 h-10 text-[#0F3D34] dark:text-[#E5BC5E] mx-auto" strokeWidth={1.5} />
          <p className="font-editorial text-xl font-bold text-[#1A211F] dark:text-[#F0ECE1]">
            اس فہرست میں کوئی ٹیسٹ موجود نہیں
          </p>
          <p className="text-sm text-[#525E59] dark:text-[#A8B6B0]">
            اوپر دیے گئے «نیا ٹیسٹ بنائیں» بٹن پر کلک کر کے پہلا ٹیسٹ شامل کریں۔
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredTests.map((t) => {
            const subsForTest = testSubmissions.filter((s) => s.testId === t.id);
            const gradedCount = subsForTest.filter((s) => s.status === 'graded').length;
            const pendingCount = subsForTest.filter((s) => s.status !== 'graded').length;
            const eligibleCount = students.filter(
              (s) =>
                s.role !== 'teacher' &&
                isStudentEligibleForTest(t.level, s.completedChapters ?? [])
            ).length;
            const past = isTestPastDeadline(t.deadline);
            const closedNow = t.isClosed || past;

            return (
              <div
                key={t.id}
                className="bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl p-5 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`px-2.5 py-0.5 rounded-md font-bold ${
                          !t.isPublished
                            ? 'bg-[#EFECE4] text-[#525E59]'
                            : closedNow
                              ? 'bg-[#FAF0F0] text-[#9A3434]'
                              : 'bg-[#E7F0ED] text-[#0F3D34]'
                        }`}
                      >
                        {!t.isPublished
                          ? 'مسودہ (پوشیدہ)'
                          : t.isClosed
                            ? 'بند شدہ'
                            : past
                              ? 'ڈیڈ لائن ختم'
                              : 'جاری و شائع شدہ'}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-md bg-[#FBF3E0] dark:bg-[#2E2411] text-[#7A5917] dark:text-[#F2D58C] font-bold">
                        {getTestLevelLabel(t.level, true)}
                      </span>
                      <span className="text-[#525E59] dark:text-[#A8B6B0] inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        {formatDateUrdu(t.testDate)}
                      </span>
                      <span className="text-[#525E59] dark:text-[#A8B6B0] inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#A67C2E]" />
                        آخری تاریخ: {formatDeadlineUrdu(t.deadline)}
                      </span>
                    </div>

                    <h3 className="font-editorial text-xl font-bold text-[#1A211F] dark:text-[#F0ECE1]">
                      {t.title}
                    </h3>

                    <p className="text-xs text-[#525E59] dark:text-[#A8B6B0] tabular-nums">
                      کل نمبر: <strong>{t.totalMarks}</strong> · سوالات: <strong>{t.questions.length}</strong>
                      {t.questionPhotoIds?.length > 0
                        ? ` · سوالنامہ تصاویر: ${t.questionPhotoIds.length}`
                        : ''}
                      {' · '}جمع کروائے: <strong>{subsForTest.length}/{eligibleCount}</strong>
                      {pendingCount > 0 ? (
                        <span className="text-[#A67C2E] font-bold"> ({pendingCount} چیکنگ کی منتظر)</span>
                      ) : null}
                      {gradedCount > 0 ? (
                        <span className="text-[#0F3D34] dark:text-[#A9DFCE] font-bold">
                          {' '}
                          ({gradedCount} چیک شدہ)
                        </span>
                      ) : null}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setCheckingTest(t);
                        setCheckFilter('all');
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F3D34] hover:bg-[#175246] text-white text-xs font-bold cursor-pointer"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5" />
                      <span>چیکنگ و نتائج ({subsForTest.length})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditTest(t)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DED9CC] dark:border-[#243B35] hover:border-[#0F3D34] text-xs font-bold text-[#1A211F] dark:text-[#F0ECE1] cursor-pointer"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>ترمیم</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleClosed(t)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                        t.isClosed
                          ? 'border-[#0F3D34]/30 text-[#0F3D34] bg-[#E7F0ED]'
                          : 'border-[#9A3434]/30 text-[#9A3434] bg-[#FAF0F0]'
                      }`}
                    >
                      {t.isClosed ? <Unlock className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
                      <span>{t.isClosed ? 'دوبارہ کھولیں' : 'بند کریں'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleTogglePublish(t)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DED9CC] dark:border-[#243B35] text-xs font-bold text-[#525E59] dark:text-[#C5D1CC] hover:text-[#0F3D34] cursor-pointer"
                      title={t.isPublished ? 'مخفی کریں' : 'شائع کریں'}
                    >
                      {t.isPublished ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{t.isPublished ? 'مخفی' : 'شائع'}</span>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Test Modal */}
      {editorOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-[2px] flex items-start sm:items-center justify-center p-3 sm:p-5 overflow-y-auto"
          onClick={() => !saving && setEditorOpen(false)}
        >
          <form
            onSubmit={handleSaveTest}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl shadow-2xl overflow-hidden my-4"
          >
            <div className="px-5 py-4 bg-[#F6F4EE] dark:bg-[#0D1816] border-b border-[#DED9CC] dark:border-[#243B35] flex items-center justify-between gap-3">
              <h3 className="font-editorial text-xl font-bold text-[#0F3D34] dark:text-[#F2D58C]">
                {editingTest ? 'ٹیسٹ میں ترمیم کریں' : 'نیا ٹیسٹ بنائیں'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-1.5 text-[#525E59] hover:text-[#1A211F] rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-5 max-h-[75vh] overflow-y-auto">
              {formError && (
                <div className="p-3 bg-[#FAF0F0] border border-[#9A3434]/30 rounded-xl text-xs sm:text-sm text-[#9A3434] flex items-center gap-2 font-semibold">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-[#1A211F] dark:text-[#F0ECE1]">
                    ٹیسٹ کا نام *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={160}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="مثلاً: ہفتہ وار ٹیسٹ — فعل ماضی اور مضارع کی گردان"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F4EE] dark:bg-[#0E1A18] border border-[#DED9CC] dark:border-[#243B35] text-sm text-[#1A211F] dark:text-[#F0ECE1] focus:outline-none focus:border-[#0F3D34]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#1A211F] dark:text-[#F0ECE1]">
                    درجہ (کون سے طلباء کے لیے) *
                  </label>
                  <select
                    value={level}
                    onChange={(e) => setLevel(e.target.value as TestLevelId)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F4EE] dark:bg-[#0E1A18] border border-[#DED9CC] dark:border-[#243B35] text-sm text-[#1A211F] dark:text-[#F0ECE1] focus:outline-none focus:border-[#0F3D34]"
                  >
                    {TEST_LEVEL_OPTIONS.map((opt) => (
                      <option key={opt.id} value={opt.id}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#1A211F] dark:text-[#F0ECE1]">
                    ٹیسٹ کی تاریخ *
                  </label>
                  <input
                    type="date"
                    required
                    value={testDate}
                    onChange={(e) => setTestDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F4EE] dark:bg-[#0E1A18] border border-[#DED9CC] dark:border-[#243B35] text-sm text-[#1A211F] dark:text-[#F0ECE1] focus:outline-none focus:border-[#0F3D34]"
                    dir="ltr"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#1A211F] dark:text-[#F0ECE1]">
                    آخری تاریخ اور وقت (ڈیڈ لائن) *
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={deadline}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F4EE] dark:bg-[#0E1A18] border border-[#DED9CC] dark:border-[#243B35] text-sm text-[#1A211F] dark:text-[#F0ECE1] focus:outline-none focus:border-[#0F3D34]"
                    dir="ltr"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-[#1A211F] dark:text-[#F0ECE1]">
                    کل نمبر
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={1000}
                    value={totalMarks}
                    onChange={(e) => setTotalMarks(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#F6F4EE] dark:bg-[#0E1A18] border border-[#DED9CC] dark:border-[#243B35] text-sm text-[#1A211F] dark:text-[#F0ECE1] focus:outline-none focus:border-[#0F3D34]"
                    dir="ltr"
                  />
                </div>
              </div>

              {/* Option 1: Upload Question Paper Photos */}
              <div className="p-4 rounded-xl bg-[#F6F4EE] dark:bg-[#0E1A18] border border-[#DED9CC] dark:border-[#243B35] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-xs sm:text-sm font-bold text-[#0F3D34] dark:text-[#F2D58C]">
                      سوالنامے کی تصاویر (اختیاری)
                    </p>
                    <p className="text-[11px] text-[#525E59] dark:text-[#A8B6B0]">
                      ہاتھ سے لکھا ہوا یا کتاب کا پرچہ تصویر کے طور پر اپلوڈ کریں۔
                    </p>
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-[#13221F] border border-[#0F3D34]/35 text-xs font-bold text-[#0F3D34] dark:text-[#F2D58C] hover:bg-[#E7F0ED] cursor-pointer">
                    <Camera className="w-4 h-4" />
                    <span>{uploadingPhoto === 'paper' ? 'اپلوڈ ہو رہی ہے...' : 'تصویر شامل کریں'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploadingPhoto !== null}
                      onChange={(e) => {
                        void handleUploadPaperPhotos(e.target.files);
                        e.target.value = '';
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

                {questionPhotoIds.length > 0 && (
                  <div className="flex flex-wrap gap-3 pt-1">
                    {questionPhotoIds.map((pid, idx) => (
                      <TestPhotoThumb
                        key={pid}
                        photoId={pid}
                        alt={`سوالنامہ تصویر ${idx + 1}`}
                        compact
                        onZoom={onOpenLightbox}
                        onRemove={() =>
                          setQuestionPhotoIds((prev) => prev.filter((id) => id !== pid))
                        }
                      />
                    ))}
                  </div>
                )}
              </div>

              {/* Option 2: Written Questions (with optional per-question photos) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs sm:text-sm font-bold text-[#1A211F] dark:text-[#F0ECE1] flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[#0F3D34] dark:text-[#E5BC5E]" />
                    <span>تحریری سوالات ({questions.length})</span>
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setQuestions((prev) => [
                        ...prev,
                        {
                          id: `q_${prev.length + 1}_${Date.now().toString(36)}`,
                          questionText: '',
                          photoIds: [],
                        },
                      ])
                    }
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#A9DFCE] text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>سوال بڑھائیں</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {questions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="p-3.5 rounded-xl bg-[#F6F4EE] dark:bg-[#0E1A18] border border-[#DED9CC] dark:border-[#243B35] space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#0F3D34] dark:text-[#F2D58C]">
                          سوال {idx + 1}
                        </span>
                        <div className="flex items-center gap-2">
                          <label className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] text-[11px] font-bold text-[#0F3D34] dark:text-[#A9DFCE] cursor-pointer">
                            <Camera className="w-3 h-3" />
                            <span>{uploadingPhoto === q.id ? 'اپلوڈ...' : 'تصویر'}</span>
                            <input
                              type="file"
                              accept="image/*"
                              multiple
                              disabled={uploadingPhoto !== null}
                              onChange={(e) => {
                                void handleUploadQuestionPhoto(q.id, e.target.files);
                                e.target.value = '';
                              }}
                              className="hidden"
                            />
                          </label>
                          {questions.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                setQuestions((prev) => prev.filter((item) => item.id !== q.id))
                              }
                              aria-label="سوال ہٹائیں"
                              className="p-1 text-[#9A3434] hover:bg-[#FAF0F0] rounded cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <textarea
                        rows={2}
                        maxLength={1000}
                        value={q.questionText}
                        onChange={(e) =>
                          setQuestions((prev) =>
                            prev.map((item) =>
                              item.id === q.id
                                ? { ...item, questionText: e.target.value }
                                : item
                            )
                          )
                        }
                        placeholder="سوال یہاں تحریر کریں (اردو یا عربی)..."
                        className="w-full px-3 py-2 rounded-lg bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] text-sm text-[#1A211F] dark:text-[#F0ECE1] focus:outline-none focus:border-[#0F3D34] leading-[1.9]"
                      />

                      {q.photoIds.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {q.photoIds.map((pid) => (
                            <TestPhotoThumb
                              key={pid}
                              photoId={pid}
                              alt={`سوال ${idx + 1} کی تصویر`}
                              compact
                              onZoom={onOpenLightbox}
                              onRemove={() =>
                                setQuestions((prev) =>
                                  prev.map((item) =>
                                    item.id === q.id
                                      ? { ...item, photoIds: item.photoIds.filter((x) => x !== pid) }
                                      : item
                                  )
                                )
                              }
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Publish Controls */}
              <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[#EFECE4] dark:border-[#243B35]">
                <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#0F3D34] dark:text-[#A9DFCE] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={publishNow}
                    onChange={(e) => setPublishNow(e.target.checked)}
                    className="w-4 h-4 accent-[#0F3D34]"
                  />
                  <span>شائع کریں (طلباء کو فوراً نظر آئے اور اطلاع جائے)</span>
                </label>

                {editingTest && (
                  <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#9A3434] dark:text-[#F09A9A] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isClosed}
                      onChange={(e) => setIsClosed(e.target.checked)}
                      className="w-4 h-4 accent-[#9A3434]"
                    />
                    <span>ٹیسٹ بند رکھیں</span>
                  </label>
                )}
              </div>
            </div>

            <div className="px-5 py-3.5 bg-[#F6F4EE] dark:bg-[#0D1816] border-t border-[#DED9CC] dark:border-[#243B35] flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setEditorOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#DED9CC] dark:border-[#243B35] text-xs font-bold text-[#525E59] dark:text-[#C5D1CC] cursor-pointer"
              >
                منسوخ کریں
              </button>
              <button
                type="submit"
                disabled={saving || uploadingPhoto !== null}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-50 text-white text-xs sm:text-sm font-bold cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>
                  {saving
                    ? 'محفوظ ہو رہا ہے...'
                    : editingTest
                      ? 'تبدیلیاں محفوظ کریں'
                      : publishNow
                        ? 'ٹیسٹ شائع کریں'
                        : 'مسودہ محفوظ کریں'}
                </span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function TestSubmissionGradeCard({
  test,
  submission,
  studentPhotoUrl,
  teacherUid,
  onOpenLightbox,
  onGraded,
}: {
  test: Test;
  submission: TestSubmission;
  studentPhotoUrl?: string;
  teacherUid: string;
  onOpenLightbox: (url: string, caption: string) => void;
  onGraded: (updated: TestSubmission) => void;
}) {
  const maxMarks = submission.totalMarks || test.totalMarks || 100;
  const [score, setScore] = useState<number>(
    submission.status === 'graded' ? submission.teacherScore : maxMarks
  );
  const [feedback, setFeedback] = useState(submission.teacherFeedback || '');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const handleSaveGrade = async () => {
    if (saving) return;
    setSaving(true);
    setMsg(null);
    try {
      const updated = await gradeTestSubmission({
        submission,
        testTitle: test.title,
        teacherUid,
        teacherScore: score,
        teacherFeedback: feedback,
      });
      onGraded(updated);
      setMsg(
        `محفوظ ہو گیا! طالب علم کو "آپ کے ٹیسٹ کا نتیجہ آ گیا ہے" کی اطلاع (${updated.teacherScore}/${maxMarks}) بھیج دی گئی۔`
      );
    } catch {
      setMsg('نتیجہ محفوظ نہیں ہو سکا۔ دوبارہ کوشش کریں۔');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE4] dark:border-[#243B35] pb-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <StudentAvatar
            name={submission.studentName}
            photoUrl={studentPhotoUrl}
            size="md"
            onZoom={(url, name) => onOpenLightbox(url, `طالب علم کی تصویر: ${name}`)}
          />
          <div className="min-w-0">
            <p className="text-base font-bold text-[#1A211F] dark:text-[#F0ECE1]">
              {submission.studentName}
            </p>
            <p className="text-[11px] text-[#525E59] dark:text-[#A8B6B0]">
              جمع کروانے کی تاریخ:{' '}
              {submission.submittedAt?.seconds
                ? new Date(submission.submittedAt.seconds * 1000).toLocaleString('en-US')
                : '—'}
            </p>
          </div>
        </div>

        <span
          className={`px-3 py-1 rounded-lg text-xs font-bold ${
            submission.status === 'graded'
              ? 'bg-[#E7F0ED] text-[#0F3D34]'
              : 'bg-[#FBF3E0] text-[#7A5917]'
          }`}
        >
          {submission.status === 'graded'
            ? `چیک شدہ (${submission.teacherScore}/${maxMarks})`
            : 'زیرِ جائزہ'}
        </span>
      </div>

      {/* Per-Question Written Answers */}
      {submission.answers?.some((a) => a.typedAnswer.trim()) && (
        <div className="space-y-2.5">
          {submission.answers.map((ans) => {
            if (!ans.typedAnswer.trim()) return null;
            const qIdx = test.questions.findIndex((q) => q.id === ans.questionId);
            const qObj = qIdx >= 0 ? test.questions[qIdx] : null;
            return (
              <div
                key={ans.questionId}
                className="p-3.5 rounded-xl bg-[#F6F4EE] dark:bg-[#0E1A18] border border-[#DED9CC] dark:border-[#243B35] space-y-1"
              >
                <p className="text-xs font-bold text-[#0F3D34] dark:text-[#F2D58C]">
                  سوال {qIdx >= 0 ? qIdx + 1 : '—'}
                  {qObj?.questionText ? `: ${qObj.questionText}` : ''}
                </p>
                <p className="text-sm text-[#1A211F] dark:text-[#F0ECE1] whitespace-pre-wrap leading-[2]">
                  {ans.typedAnswer}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* Overall Written Answer */}
      {submission.overallAnswer?.trim() && (
        <div className="p-3.5 rounded-xl bg-[#F6F4EE] dark:bg-[#0E1A18] border border-[#DED9CC] dark:border-[#243B35] space-y-1">
          <p className="text-xs font-bold text-[#0F3D34] dark:text-[#F2D58C]">
            مجموعی تحریری جواب:
          </p>
          <p className="text-sm text-[#1A211F] dark:text-[#F0ECE1] whitespace-pre-wrap leading-[2]">
            {submission.overallAnswer}
          </p>
        </div>
      )}

      {/* Student Notebook Photos */}
      {submission.answerPhotoIds?.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-[#525E59] dark:text-[#C5D1CC] flex items-center gap-1.5">
            <Camera className="w-3.5 h-3.5 text-[#0F3D34]" />
            <span>طالب علم کی کاپی کی تصاویر ({submission.answerPhotoIds.length})</span>
          </p>
          <div className="flex flex-wrap gap-3">
            {submission.answerPhotoIds.map((pid, idx) => (
              <TestPhotoThumb
                key={pid}
                photoId={pid}
                alt={`${submission.studentName} — کاپی صفحہ ${idx + 1}`}
                onZoom={onOpenLightbox}
              />
            ))}
          </div>
        </div>
      )}

      {/* Marks & Feedback Form */}
      <div className="pt-3 border-t border-[#EFECE4] dark:border-[#243B35] space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <div className="sm:col-span-3 flex items-center gap-2">
            <label className="text-xs font-bold text-[#1A211F] dark:text-[#F0ECE1] shrink-0">
              نمبر:
            </label>
            <input
              type="number"
              min={0}
              max={maxMarks}
              value={score}
              onChange={(e) => setScore(Number(e.target.value))}
              className="w-20 px-2.5 py-2 rounded-lg border border-[#DED9CC] dark:border-[#243B35] bg-[#F6F4EE] dark:bg-[#0E1A18] text-sm font-bold text-[#0F3D34] dark:text-[#F2D58C]"
              dir="ltr"
            />
            <span className="text-xs font-bold text-[#525E59]">/ {maxMarks}</span>
          </div>

          <div className="sm:col-span-9">
            <input
              type="text"
              maxLength={1500}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="استاد کا تبصرہ یا رہنمائی لکھیں..."
              className="w-full px-3.5 py-2 rounded-lg border border-[#DED9CC] dark:border-[#243B35] bg-[#F6F4EE] dark:bg-[#0E1A18] text-sm text-[#1A211F] dark:text-[#F0ECE1] focus:outline-none focus:border-[#0F3D34]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-semibold text-[#0F3D34] dark:text-[#A9DFCE]">
            {msg || ''}
          </span>
          <button
            type="button"
            disabled={saving}
            onClick={handleSaveGrade}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{saving ? 'محفوظ ہو رہا ہے...' : 'نمبر اور تبصرہ محفوظ کریں'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
