import { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Mic,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { HARAKAAT_KEYS } from '../data/conjugatorData';
import { getLevelExam, getLevelExamTotalMarks } from '../data/levels/levelExams';
import {
  loadLevelExamSubmissions,
  saveLevelExamSubmissionLocal,
} from '../lib/levelProgress';
import { speakArabic } from '../lib/speech';
import type { LevelExamQuestion, LevelExamSubmissionRecord } from '../types/levels';
import type { StageId } from '../types/sarf';
import { VoiceRecorderField, type VoiceRecordingPayload } from './VoiceRecorderField';

interface LevelExamViewProps {
  stageId: StageId;
  userId?: string;
  onBack: () => void;
}

function questionKindLabel(q: LevelExamQuestion): string {
  if (q.kind === 'sarf_sagheer') return 'صرفِ صغیر';
  if (q.kind === 'sarf_kabeer') return 'صرفِ کبیر';
  if (q.kind === 'mcq') return 'معروضی سوال';
  return 'مختصر جواب';
}

export function LevelExamView({ stageId, userId, onBack }: LevelExamViewProps) {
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
  const [showHarakaatFor, setShowHarakaatFor] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const submitted = Boolean(submittedRecord);

  const mcqQuestions = exam.questions.filter((q) => q.kind === 'mcq');
  const voiceQuestions = exam.questions.filter((q) => q.isVoiceRecitation);

  const handleSubmit = () => {
    setError(null);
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
        };
      }
    }

    const record: LevelExamSubmissionRecord = {
      id: `exam_${stageId}_${Date.now()}`,
      stageId,
      levelNumber: exam.levelNumber,
      studentId: userId || 'guest',
      mcqScoreMarks,
      mcqTotalMarks,
      totalExamMarks: totalMarks,
      submittedAt: new Date().toISOString(),
      mcqAnswers,
      shortAnswers,
      voiceRecordings,
    };

    saveLevelExamSubmissionLocal(userId, record);
    setSubmittedRecord(record);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleRetake = () => {
    setSubmittedRecord(null);
    setMcqAnswers({});
    setShortAnswers({});
    setVoiceMap({});
    setError(null);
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
      <div className="bg-gradient-to-l from-[#5B2333] via-[#6B2B3D] to-[#0F3D34] text-white rounded-2xl p-6 sm:p-8 space-y-2 shadow-md">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm text-white/90">
          <span className="inline-flex items-center gap-1.5 font-bold">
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
              onClick={handleRetake}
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
            · آواز کی ریکارڈنگز بھیجی گئیں: <strong>{Object.keys(submittedRecord.voiceRecordings).length}</strong> · کل نمبرز: <strong>{submittedRecord.totalExamMarks}</strong>
          </p>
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
            className="bg-white dark:bg-[#14221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs"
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
                    'bg-[#FAF9F5] dark:bg-[#101C19] border-[#DED9CC] dark:border-[#243B35] text-[#1A211F] dark:text-[#F0ECE1] hover:border-[#0F3D34]';
                  if (submitted) {
                    if (isCorrect) {
                      cls = 'bg-[#E7F0ED] border-[#0F3D34] text-[#0F3D34] font-bold';
                    } else if (active && !isCorrect) {
                      cls = 'bg-[#FAF0F0] border-[#9A3434] text-[#9A3434] font-bold';
                    } else {
                      cls = 'bg-[#F4F3EF] dark:bg-[#0D1614] border-[#E3DFD4] dark:border-[#1E332E] text-[#7D8582] opacity-75';
                    }
                  } else if (active) {
                    cls = 'bg-[#0F3D34] border-[#0F3D34] text-white font-bold';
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
                  className="w-full px-4 py-3 bg-[#FAF9F5] dark:bg-[#101C19] border border-[#DED9CC] dark:border-[#243B35] rounded-xl text-sm sm:text-base text-[#1A211F] dark:text-[#F0ECE1] focus:outline-none focus:border-[#0F3D34] leading-[2]"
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
            onClick={handleSubmit}
            className="touch-btn inline-flex items-center gap-2 px-8 py-3.5 bg-[#5B2333] hover:bg-[#712D41] text-white text-base font-bold rounded-xl cursor-pointer shadow-md"
          >
            <ClipboardCheck className="w-5 h-5 shrink-0" />
            <span>امتحان جمع کروائیں</span>
          </button>
        </div>
      )}
    </div>
  );
}
