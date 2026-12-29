import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Mic,
  RefreshCw,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { HARAKAAT_KEYS } from '../data/conjugatorData';
import { getLevelExam, getLevelExamTotalMarks } from '../data/levels/levelExams';
import {
  clearPendingExamCache,
  loadPendingExamCache,
  savePendingExamCache,
} from '../lib/examRecordingCache';
import {
  fetchStudentLatestLevelExam,
  submitLevelExamWithRecordings,
} from '../lib/firestoreService';
import {
  loadLevelExamSubmissions,
  saveLevelExamSubmissionLocal,
} from '../lib/levelProgress';
import { speakArabic } from '../lib/speech';
import type {
  LevelExamCloudSubmission,
  LevelExamQuestion,
  LevelExamRecording,
  LevelExamSubmissionRecord,
} from '../types/levels';
import type { StageId } from '../types/sarf';
import { VoiceRecorderField, type VoiceRecordingPayload } from './VoiceRecorderField';

interface LevelExamViewProps {
  stageId: StageId;
  userId?: string;
  studentName?: string;
  userVoiceMarks?: Record<string, number>;
  onBack: () => void;
}

function getLocalExamDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function questionKindLabel(q: LevelExamQuestion): string {
  if (q.kind === 'sarf_sagheer') return 'صرفِ صغیر';
  if (q.kind === 'sarf_kabeer') return 'صرفِ کبیر';
  if (q.kind === 'mcq') return 'معروضی سوال';
  return 'مختصر جواب';
}

export function LevelExamView({
  stageId,
  userId,
  studentName,
  userVoiceMarks,
  onBack,
}: LevelExamViewProps) {
  const exam = useMemo(() => getLevelExam(stageId), [stageId]);
  const totalMarks = useMemo(() => getLevelExamTotalMarks(exam), [exam]);
  const existingRecord = useMemo(
    () => loadLevelExamSubmissions(userId)[stageId] ?? null,
    [stageId, userId]
  );

  const [mcqAnswers, setMcqAnswers] = useState<Record<string, number>>(
    existingRecord?.mcqAnswers ?? {}
  );
  const [shortAnswers, setShortAnswers] = useState<Record<string, string>>(
    existingRecord?.shortAnswers ?? {}
  );
  const [voiceMap, setVoiceMap] = useState<Record<string, VoiceRecordingPayload | null>>({});
  const [submittedRecord, setSubmittedRecord] = useState<LevelExamSubmissionRecord | null>(
    existingRecord
  );
  const [cloudSubmission, setCloudSubmission] = useState<LevelExamCloudSubmission | null>(null);
  const [cloudRecordings, setCloudRecordings] = useState<LevelExamRecording[]>([]);
  const [showHarakaatFor, setShowHarakaatFor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [retryingUpload, setRetryingUpload] = useState(false);

  const mcqQuestions = exam.questions.filter((q) => q.kind === 'mcq');
  const voiceQuestions = exam.questions.filter((q) => q.isVoiceRecitation);

  // Hydrate pending offline cache and latest cloud exam + teacher grades
  useEffect(() => {
    let active = true;
    const localRec = loadLevelExamSubmissions(userId)[stageId] ?? null;
    setMcqAnswers(localRec?.mcqAnswers ?? {});
    setShortAnswers(localRec?.shortAnswers ?? {});
    setSubmittedRecord(localRec);
    setVoiceMap({});
    setCloudSubmission(null);
    setCloudRecordings([]);
    setError(null);
    setUploadError(null);

    const hydrate = async () => {
      const cached = await loadPendingExamCache(userId, stageId);
      if (!active) return;

      if (cached) {
        const restoredVoice: Record<string, VoiceRecordingPayload | null> = {};
        for (const [qId, meta] of Object.entries(cached.voiceRecordings)) {
          if (meta.dataUrl) {
            restoredVoice[qId] = {
              mimeType: meta.mimeType,
              durationSec: meta.durationSec,
              sizeBytes: meta.sizeBytes,
              dataUrl: meta.dataUrl,
              sent: true,
            };
          }
        }
        setMcqAnswers(cached.mcqAnswers ?? {});
        setShortAnswers(cached.shortAnswers ?? {});
        setVoiceMap(restoredVoice);
        setSubmittedRecord({
          ...cached,
          syncStatus: 'pending_upload',
        });
        if (cached.syncError) {
          setUploadError(cached.syncError);
        }
      }

      if (userId) {
        try {
          const { submission, recordings } = await fetchStudentLatestLevelExam(
            userId,
            stageId
          );
          if (!active) return;
          setCloudSubmission(submission);
          setCloudRecordings(recordings);

          if (!cached && submission) {
            const voiceMeta: LevelExamSubmissionRecord['voiceRecordings'] = {};
            const restoredCloudVoice: Record<string, VoiceRecordingPayload | null> = {};
            for (const rec of recordings) {
              const playbackUrl =
                rec.storageType === 'storage' ? rec.downloadUrl : rec.audioDataUrl;
              voiceMeta[rec.questionId] = {
                mimeType: rec.mimeType,
                durationSec: rec.durationSec,
                sizeBytes: rec.sizeBytes,
                sent: true,
                recordingId: rec.id,
                storageType: rec.storageType,
                downloadUrl: rec.downloadUrl,
              };
              if (playbackUrl) {
                restoredCloudVoice[rec.questionId] = {
                  mimeType: rec.mimeType,
                  durationSec: rec.durationSec,
                  sizeBytes: rec.sizeBytes,
                  dataUrl: playbackUrl,
                  sent: true,
                };
              }
            }
            setMcqAnswers(submission.mcqAnswers ?? {});
            setShortAnswers(submission.shortAnswers ?? {});
            setVoiceMap(restoredCloudVoice);
            setSubmittedRecord({
              id: submission.id,
              stageId: submission.stageId,
              levelNumber: submission.levelNumber,
              studentId: submission.studentId,
              studentName: submission.studentName,
              dateKey: submission.dateKey,
              mcqScoreMarks: submission.mcqScoreMarks,
              mcqTotalMarks: submission.mcqTotalMarks,
              totalExamMarks: submission.totalExamMarks,
              submittedAt: submission.submittedAt?.seconds
                ? new Date(submission.submittedAt.seconds * 1000).toISOString()
                : new Date().toISOString(),
              syncStatus: 'synced',
              mcqAnswers: submission.mcqAnswers ?? {},
              shortAnswers: submission.shortAnswers ?? {},
              voiceRecordings: voiceMeta,
            });
          }
        } catch {
          // Keep local view if offline
        }
      }
    };

    void hydrate();
    return () => {
      active = false;
    };
  }, [stageId, userId]);

  const submitted = Boolean(submittedRecord);

  const performCloudUpload = async (
    baseRecord: LevelExamSubmissionRecord,
    audioSources: Record<string, VoiceRecordingPayload | null>
  ): Promise<boolean> => {
    if (!userId) return false;
    const payloadRecordings: Array<{
      questionId: string;
      questionKind: 'sarf_sagheer' | 'sarf_kabeer';
      questionPrompt: string;
      maxMarks: 5 | 2;
      mimeType: string;
      durationSec: number;
      sizeBytes: number;
      dataUrl: string;
    }> = [];

    for (const q of voiceQuestions) {
      const rec = audioSources[q.id];
      const cachedDataUrl = baseRecord.voiceRecordings[q.id]?.dataUrl;
      const dataUrl = rec?.dataUrl || cachedDataUrl || '';
      if (!dataUrl || !dataUrl.startsWith('data:')) {
        continue;
      }
      payloadRecordings.push({
        questionId: q.id,
        questionKind: q.kind === 'sarf_sagheer' ? 'sarf_sagheer' : 'sarf_kabeer',
        questionPrompt: q.prompt,
        maxMarks: q.kind === 'sarf_sagheer' ? 5 : 2,
        mimeType: rec?.mimeType || baseRecord.voiceRecordings[q.id]?.mimeType || 'audio/webm',
        durationSec: rec?.durationSec || baseRecord.voiceRecordings[q.id]?.durationSec || 1,
        sizeBytes: rec?.sizeBytes || baseRecord.voiceRecordings[q.id]?.sizeBytes || 100,
        dataUrl,
      });
    }

    if (payloadRecordings.length !== voiceQuestions.length) {
      const missingMsg =
        'آواز کی ریکارڈنگ مکمل دستیاب نہیں ہے۔ براہ کرم دوبارہ امتحان دے کر آواز ریکارڈ کریں۔';
      setUploadError(missingMsg);
      return false;
    }

    try {
      const { submission, recordings } = await submitLevelExamWithRecordings({
        submissionId: baseRecord.id,
        studentId: userId,
        studentName: baseRecord.studentName || studentName || 'طالب علم',
        stageId,
        levelNumber: exam.levelNumber,
        dateKey: baseRecord.dateKey || getLocalExamDateKey(),
        mcqScoreMarks: baseRecord.mcqScoreMarks,
        mcqTotalMarks: baseRecord.mcqTotalMarks,
        totalExamMarks: baseRecord.totalExamMarks,
        mcqAnswers: baseRecord.mcqAnswers,
        shortAnswers: baseRecord.shortAnswers,
        recordings: payloadRecordings,
      });

      await clearPendingExamCache(userId, stageId);

      const syncedVoiceMeta: LevelExamSubmissionRecord['voiceRecordings'] = {};
      for (const rec of recordings) {
        syncedVoiceMeta[rec.questionId] = {
          mimeType: rec.mimeType,
          durationSec: rec.durationSec,
          sizeBytes: rec.sizeBytes,
          sent: true,
          recordingId: rec.id,
          storageType: rec.storageType,
          downloadUrl: rec.downloadUrl,
        };
      }

      const syncedRecord: LevelExamSubmissionRecord = {
        ...baseRecord,
        id: submission.id,
        syncStatus: 'synced',
        syncError: undefined,
        voiceRecordings: syncedVoiceMeta,
      };

      saveLevelExamSubmissionLocal(userId, syncedRecord);
      setSubmittedRecord(syncedRecord);
      setCloudSubmission(submission);
      setCloudRecordings(recordings);
      setUploadError(null);
      return true;
    } catch (err: unknown) {
      const detail = err instanceof Error && err.message ? ` (${err.message})` : '';
      const errMsg = `ریکارڈنگ استاد تک اپلوڈ کرنے میں مسئلہ پیش آیا${detail}۔ آپ کا امتحان اور آواز محفوظ کر لی گئی ہے، انٹرنیٹ چیک کر کے «دوبارہ اپلوڈ کریں» دبائیں۔`;
      const pendingRecord: LevelExamSubmissionRecord = {
        ...baseRecord,
        syncStatus: 'pending_upload',
        syncError: errMsg,
      };
      await savePendingExamCache(userId, pendingRecord);
      saveLevelExamSubmissionLocal(userId, pendingRecord);
      setSubmittedRecord(pendingRecord);
      setUploadError(errMsg);
      return false;
    }
  };

  const handleSubmit = async () => {
    setError(null);
    setUploadError(null);

    const missingVoice = voiceQuestions.filter((q) => {
      const rec = voiceMap[q.id];
      return !rec || !rec.dataUrl;
    });
    if (missingVoice.length > 0) {
      setError('براہ کرم گردان والے تمام سوالات کی آواز ریکارڈ کریں۔');
      return;
    }

    const mcqTotalMarks = mcqQuestions.reduce((sum, q) => sum + q.marks, 0);
    const mcqScoreMarks = mcqQuestions.reduce(
      (sum, q) => (mcqAnswers[q.id] === q.correctIndex ? sum + q.marks : sum),
      0
    );

    const voiceRecordings: LevelExamSubmissionRecord['voiceRecordings'] = {};
    for (const q of voiceQuestions) {
      const rec = voiceMap[q.id];
      if (rec) {
        voiceRecordings[q.id] = {
          mimeType: rec.mimeType,
          durationSec: rec.durationSec,
          sizeBytes: rec.sizeBytes,
          sent: true,
          dataUrl: rec.dataUrl,
        };
      }
    }

    const dateKey = getLocalExamDateKey();
    const record: LevelExamSubmissionRecord = {
      id: `lexam_${stageId}_${Date.now()}`,
      stageId,
      levelNumber: exam.levelNumber,
      studentId: userId || 'guest',
      studentName: (studentName || 'طالب علم').trim().slice(0, 80),
      dateKey,
      mcqScoreMarks,
      mcqTotalMarks,
      totalExamMarks: totalMarks,
      submittedAt: new Date().toISOString(),
      syncStatus: userId ? 'pending_upload' : 'pending_upload',
      mcqAnswers,
      shortAnswers,
      voiceRecordings,
    };

    setSubmitting(true);
    try {
      // Save full audio + answers locally BEFORE network call so nothing is lost on failure
      await savePendingExamCache(userId, record);
      saveLevelExamSubmissionLocal(userId, record);
      setSubmittedRecord(record);

      if (!userId) {
        setUploadError(
          'امتحان آپ کے براؤزر میں محفوظ ہو گیا ہے، لیکن استاد کے کنٹرول پینل تک آواز بھیجنے کے لیے سائن ان ضروری ہے۔'
        );
      } else {
        await performCloudUpload(record, voiceMap);
      }
    } finally {
      setSubmitting(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleRetryUpload = async () => {
    if (!submittedRecord || retryingUpload) return;
    if (!userId) {
      setUploadError('آواز استاد کو بھیجنے کے لیے براہ کرم پہلے گوگل اکاؤنٹ سے سائن ان کریں۔');
      return;
    }

    setRetryingUpload(true);
    setUploadError(null);
    try {
      const cached = await loadPendingExamCache(userId, stageId);
      const sourceRecord = cached || submittedRecord;
      await performCloudUpload(sourceRecord, voiceMap);
    } finally {
      setRetryingUpload(false);
    }
  };

  const handleRetake = async () => {
    await clearPendingExamCache(userId, stageId);
    setSubmittedRecord(null);
    setMcqAnswers({});
    setShortAnswers({});
    setVoiceMap({});
    setError(null);
    setUploadError(null);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 pb-20 space-y-6 page-enter">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="touch-btn inline-flex items-center gap-1.5 text-sm font-bold text-[#0F3D34] dark:text-[#A9DFCE] hover:underline cursor-pointer"
        >
          <ArrowRight className="w-4 h-4 shrink-0" />
          <span>درجہ {exam.levelNumber} پر واپس</span>
        </button>

        <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#FAF6EA] border border-[#DEC98A] text-[#6B4E16] text-xs sm:text-sm font-bold tabular-nums">
          <span>کل نمبرز: {totalMarks}</span>
        </span>
      </div>

      {/* Exam Header */}
      <div className="bg-gradient-to-l from-[#5B2333] via-[#6B2B3D] to-[#0B3D2E] text-white rounded-3xl p-6 sm:p-8 space-y-2 shadow-lg border border-[#C9A227]/45">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-white/90">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#F5D77A]">
            <ClipboardCheck className="w-4 h-4 shrink-0" />
            <span>درجہ {exam.levelNumber}</span>
          </span>
          <span className="tabular-nums font-bold">
            کل سوالات: {exam.questions.length} · کل نمبرز: {totalMarks}
          </span>
        </div>
        <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-white">
          {exam.title}
        </h1>
      </div>

      {/* Result Banner (after submission) */}
      {submittedRecord && (
        <div className="bg-[#E7F0ED] dark:bg-[#163029] border border-[#0F3D34]/30 dark:border-[#2C5C50] rounded-2xl p-5 sm:p-6 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="inline-flex items-center gap-2 font-editorial text-2xl font-bold text-[#0F3D34] dark:text-[#F2D58C]">
              <CheckCircle2 className="w-6 h-6 shrink-0" />
              <span>امتحان جمع ہو گیا</span>
            </p>
            <button
              type="button"
              onClick={() => void handleRetake()}
              className="touch-btn inline-flex items-center gap-1.5 px-4 py-2 bg-white dark:bg-[#101C19] border border-[#0F3D34]/30 text-[#0F3D34] dark:text-[#A9DFCE] text-xs sm:text-sm font-bold rounded-xl cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 shrink-0" />
              <span>دوبارہ امتحان دیں</span>
            </button>
          </div>
          <p className="text-sm sm:text-base text-[#1A211F] dark:text-[#E6EFEA] leading-[2] tabular-nums">
            معروضی نمبرز:{' '}
            <strong dir="ltr">
              {submittedRecord.mcqScoreMarks}/{submittedRecord.mcqTotalMarks}
            </strong>{' '}
            · آواز کی ریکارڈنگز: <strong>{Object.keys(submittedRecord.voiceRecordings).length}</strong> · کل نمبرز: <strong>{submittedRecord.totalExamMarks}</strong>
          </p>

          {/* Voice Question Marks Status (Teacher-Awarded or Pending Review) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {voiceQuestions.map((vq) => {
              const cloudRec = cloudRecordings.find((r) => r.questionId === vq.id);
              const scoreFromCloud =
                cloudRec && cloudRec.graded && cloudRec.teacherScore >= 0
                  ? cloudRec.teacherScore
                  : cloudSubmission?.voiceScores?.[vq.id];
              const scoreFromProfile = userVoiceMarks?.[vq.id];
              const awardedScore =
                typeof scoreFromCloud === 'number' && scoreFromCloud >= 0
                  ? scoreFromCloud
                  : typeof scoreFromProfile === 'number' && scoreFromProfile >= 0
                    ? scoreFromProfile
                    : null;

              return (
                <div
                  key={vq.id}
                  className="bg-white/80 dark:bg-[#101C19]/80 border border-[#0F3D34]/20 rounded-xl px-3.5 py-2.5 text-xs sm:text-sm flex items-center justify-between gap-2 tabular-nums"
                >
                  <span className="font-bold text-[#1A211F] dark:text-[#F0ECE1]">
                    {questionKindLabel(vq)}
                  </span>
                  {awardedScore !== null ? (
                    <span className="font-bold text-[#0F3D34] dark:text-[#A9DFCE]" dir="ltr">
                      {awardedScore}/{vq.marks}
                    </span>
                  ) : (
                    <span className="text-[#6B4E16] dark:text-[#E5BC5E] font-semibold">
                      استاد کے جائزے کا انتظار
                    </span>
                  )}
                </div>
              );
            })}
          </div>

          {submittedRecord.syncStatus === 'pending_upload' && (
            <div className="bg-[#FAF0F0] dark:bg-[#2B1717] border border-[#9A3434]/35 text-[#9A3434] dark:text-[#F09A9A] rounded-xl p-4 space-y-3">
              <div className="flex items-start gap-2 text-xs sm:text-sm font-bold leading-[1.9]">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-1" />
                <span>
                  {uploadError ||
                    'ریکارڈنگ ابھی استاد کے پینل پر اپلوڈ نہیں ہوئی (مقامی کاپی محفوظ ہے)۔'}
                </span>
              </div>
              <button
                type="button"
                disabled={retryingUpload}
                onClick={() => void handleRetryUpload()}
                className="touch-btn inline-flex items-center gap-2 px-4 py-2 bg-[#9A3434] hover:bg-[#7D2828] disabled:opacity-60 text-white text-xs sm:text-sm font-bold rounded-xl cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 shrink-0 ${retryingUpload ? 'animate-spin' : ''}`} />
                <span>{retryingUpload ? 'اپلوڈ ہو رہا ہے...' : 'دوبارہ اپلوڈ کریں'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="bg-[#FAF0F0] border border-[#9A3434]/35 text-[#9A3434] rounded-xl px-4 py-3 text-sm font-bold">
          {error}
        </div>
      )}

      {/* Exam Questions — Marks shown ONLY here */}
      <div className="space-y-5">
        {exam.questions.map((q, idx) => (
          <div
            key={q.id}
            className="bg-[#FFFEF9] dark:bg-[#14221F] border border-[#C9A227]/45 dark:border-[#243B35] rounded-3xl p-5 sm:p-6 space-y-4 shadow-[0_8px_22px_-14px_rgba(14,90,76,0.14)]"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFECE4] dark:border-[#203530] pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs sm:text-sm font-bold text-[#0F3D34] dark:text-[#A9DFCE] tabular-nums">
                  سوال {idx + 1}
                </span>
                <span className="text-xs font-bold text-[#525E59] dark:text-[#B5C4BE]">
                  · {questionKindLabel(q)}
                </span>
                {q.isVoiceRecitation && (
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-[#5B2333] dark:text-[#F2BAC9]">
                    <Mic className="w-3.5 h-3.5 shrink-0" />
                    <span>صوتی جواب</span>
                  </span>
                )}
              </div>

              {/* Marks strictly visible ONLY during exam */}
              <span className="px-3 py-1 rounded-lg bg-[#FAF6EA] border border-[#DEC98A] text-[#6B4E16] text-xs font-bold tabular-nums">
                {q.marks} نمبرز
              </span>
            </div>

            <p className="text-base font-bold text-[#1A211F] dark:text-[#F0ECE1] leading-[2]">
              {q.prompt}
            </p>

            {q.arabicPrompt && (
              <div className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#FAF9F5] dark:bg-[#101C19] border border-[#DED9CC] dark:border-[#243B35] rounded-xl">
                <span className="font-arabic text-2xl text-[#0F3D34] dark:text-[#F2D58C]">
                  {q.arabicPrompt}
                </span>
                <button
                  type="button"
                  onClick={() => speakArabic(q.arabicPrompt!.replace(/[—./]/g, ' '))}
                  className="p-1 text-[#0F3D34] dark:text-[#A9DFCE] cursor-pointer"
                >
                  <Volume2 className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Voice Recitation Question: VOICE RECORDING ONLY, NO typing box */}
            {q.isVoiceRecitation && (
              <VoiceRecorderField
                value={voiceMap[q.id] ?? null}
                disabled={submitted}
                onChange={(payload) =>
                  setVoiceMap((prev) => ({
                    ...prev,
                    [q.id]: payload,
                  }))
                }
              />
            )}

            {/* MCQ Question */}
            {q.kind === 'mcq' && q.options && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {q.options.map((opt, oIdx) => {
                  const picked = mcqAnswers[q.id];
                  const active = picked === oIdx;
                  const isCorrect = oIdx === q.correctIndex;
                  let cls =
                    'bg-[#FBF6EC] dark:bg-[#101C19] border-[#DFCFAF] dark:border-[#243B35] text-[#132A24] dark:text-[#F0ECE1] hover:border-[#0E5A4C]';
                  if (submitted) {
                    if (isCorrect) {
                      cls = 'bg-[#E6F2EF] border-[#0E5A4C] text-[#0E5A4C] font-bold';
                    } else if (active && !isCorrect) {
                      cls = 'bg-[#FAF0F0] border-[#9A3434] text-[#9A3434] font-bold';
                    } else {
                      cls = 'bg-[#F4F3EF] dark:bg-[#0D1614] border-[#E3DFD4] dark:border-[#1E332E] text-[#7D8582] opacity-75';
                    }
                  } else if (active) {
                    cls = 'bg-[#0E5A4C] border-[#0E5A4C] text-white font-bold';
                  }

                  return (
                    <button
                      key={oIdx}
                      type="button"
                      disabled={submitted}
                      onClick={() =>
                        setMcqAnswers((prev) => ({
                          ...prev,
                          [q.id]: oIdx,
                        }))
                      }
                      className={`touch-btn px-4 py-3 rounded-xl border text-start flex items-center justify-between gap-2 cursor-pointer disabled:cursor-not-allowed ${cls}`}
                    >
                      <span className="text-sm">{opt}</span>
                      {submitted && isCorrect && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                      {submitted && active && !isCorrect && <XCircle className="w-4 h-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Short Written Question */}
            {q.kind === 'short' && !q.isVoiceRecitation && (
              <div className="space-y-2.5">
                <textarea
                  rows={3}
                  disabled={submitted}
                  value={shortAnswers[q.id] ?? ''}
                  onChange={(e) =>
                    setShortAnswers((prev) => ({
                      ...prev,
                      [q.id]: e.target.value,
                    }))
                  }
                  placeholder="اپنا جواب یہاں لکھیں..."
                  className="w-full px-4 py-3 bg-[#FBF6EC] dark:bg-[#101C19] border border-[#DFCFAF] dark:border-[#243B35] rounded-xl text-sm sm:text-base text-[#132A24] dark:text-[#F0ECE1] focus:outline-none focus:border-[#0E5A4C] leading-[2]"
                />
                {!submitted && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() =>
                        setShowHarakaatFor((cur) => (cur === q.id ? null : q.id))
                      }
                      className="text-xs font-bold text-[#0F3D34] dark:text-[#A9DFCE] hover:underline cursor-pointer"
                    >
                      {showHarakaatFor === q.id ? 'اعراب کی بورڈ چھپائیں' : 'اعراب کی بورڈ'}
                    </button>
                    {showHarakaatFor === q.id && (
                      <div className="flex flex-wrap gap-1.5">
                        {HARAKAAT_KEYS.map((k) => (
                          <button
                            key={k.char}
                            type="button"
                            title={k.label}
                            onClick={() =>
                              setShortAnswers((prev) => ({
                                ...prev,
                                [q.id]: (prev[q.id] ?? '') + k.char,
                              }))
                            }
                            className="px-3 py-1.5 bg-[#EFECE4] dark:bg-[#19302A] rounded-lg font-arabic text-lg text-[#0F3D34] dark:text-[#F2D58C] cursor-pointer"
                          >
                            {k.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Answer Explanation / Sample shown only after submission */}
            {submitted && q.explanation && (
              <p className="text-xs sm:text-sm text-[#343E3B] dark:text-[#DCE4E0] pt-2 border-t border-[#EFECE4] dark:border-[#203530] leading-[2]">
                <strong>وضاحت:</strong> {q.explanation}
              </p>
            )}
            {submitted && q.sampleAnswer && (
              <div className="bg-[#E7F0ED] dark:bg-[#163029] border border-[#0F3D34]/25 rounded-xl px-4 py-3 text-xs sm:text-sm text-[#0F3D34] dark:text-[#DCE4E0] leading-[2]">
                <strong>نمونہ جواب:</strong>{' '}
                <span className="font-arabic text-lg text-[#0F3D34] dark:text-[#F2D58C]">
                  {q.sampleAnswer}
                </span>
              </div>
            )}
          </div>
        ))}
      </div>

      {!submitted && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleSubmit()}
            className="touch-btn inline-flex items-center gap-2 px-8 py-3.5 bg-[#0E5A4C] hover:bg-[#B08D57] disabled:opacity-60 text-white text-base font-bold rounded-2xl cursor-pointer shadow-md border border-[#C9A227]/65 transition-colors"
          >
            <ClipboardCheck className="w-5 h-5 shrink-0 text-[#F5D77A]" />
            <span>{submitting ? 'امتحان اور آواز اپلوڈ ہو رہی ہے...' : 'امتحان جمع کروائیں'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
