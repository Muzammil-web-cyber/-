import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Download,
  Eye,
  FileText,
  Lock,
  RotateCcw,
  Volume2,
  WifiOff,
  XCircle,
} from 'lucide-react';
import {
  ALL_SARFI_QAWANIN,
  QAWANIN_ABWAB,
  QAWANIN_CONCLUSION,
  QAWANIN_INTRO,
  QAWANIN_PDF_NAME,
  QAWANIN_PDF_URL,
  buildBabCombinedTest,
  getRulesByBab,
  type RuleRuling,
} from '../data/sarfiQawanin';
import { OFFLINE_ERROR_URDU, isBrowserOnline } from '../hooks/usePWA';
import { formatUrduFraction, formatUrduPercent, toUrduDigits } from '../lib/numerals';
import { speakArabic, speakUrdu } from '../lib/speech';
import { addMistake } from '../lib/mistakeNotebook';

interface RulesProgress {
  passedRuleIds: number[];
  passedBabIds: number[];
  babBestScores: Record<number, number>;
}

interface RulesLevelViewProps {
  userId?: string;
  isTeacher: boolean;
  isLevelAlreadyComplete: boolean;
  revisionHint?: string;
  onCompleteLevel: () => Promise<void>;
  onOpenLevel5: () => void;
}

function getStorageKey(userId?: string) {
  return `maktab_rules_progress_${userId || 'guest'}`;
}

function loadProgress(userId?: string): RulesProgress {
  try {
    const raw = localStorage.getItem(getStorageKey(userId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<RulesProgress>;
      return {
        passedRuleIds: Array.isArray(parsed.passedRuleIds) ? parsed.passedRuleIds : [],
        passedBabIds: Array.isArray(parsed.passedBabIds) ? parsed.passedBabIds : [],
        babBestScores:
          parsed.babBestScores && typeof parsed.babBestScores === 'object'
            ? parsed.babBestScores
            : {},
      };
    }
  } catch {
    // ignore storage errors
  }
  return { passedRuleIds: [], passedBabIds: [], babBestScores: {} };
}

function saveProgress(userId: string | undefined, next: RulesProgress) {
  try {
    localStorage.setItem(getStorageKey(userId), JSON.stringify(next));
  } catch {
    // ignore storage errors
  }
}

function rulingStyle(ruling: RuleRuling): { box: string; dot: string } {
  if (ruling === 'wajib') {
    return {
      box: 'bg-[#FAF0F0] border-[#9A3434]/35 text-[#7F2424]',
      dot: 'bg-[#9A3434]',
    };
  }
  if (ruling === 'jaiz') {
    return {
      box: 'bg-[#F7F1E3] border-[#A67C2E]/40 text-[#6B4E16]',
      dot: 'bg-[#A67C2E]',
    };
  }
  return {
    box: 'bg-[#E7F0ED] border-[#0F3D34]/30 text-[#0F3D34]',
    dot: 'bg-[#0F3D34]',
  };
}

export function RulesLevelView({
  userId,
  isTeacher,
  isLevelAlreadyComplete,
  revisionHint,
  onCompleteLevel,
  onOpenLevel5,
}: RulesLevelViewProps) {
  const [progress, setProgress] = useState<RulesProgress>(() => loadProgress(userId));
  const [activeBabId, setActiveBabId] = useState<number>(1);
  const [mode, setMode] = useState<'rule' | 'bab_test' | 'teacher_preview'>('rule');
  const [previewBabFilter, setPreviewBabFilter] = useState<number | 'all'>('all');
  const [activeRuleId, setActiveRuleId] = useState<number>(1);

  // Per-rule practice & mini-quiz state
  const [practiceText, setPracticeText] = useState('');
  const [showPracticeHint, setShowPracticeHint] = useState(false);
  const [selectedRuleOpt, setSelectedRuleOpt] = useState<number | null>(null);

  // Combined Bab Test state
  const [babTestAnswers, setBabTestAnswers] = useState<Record<number, number>>({});
  const [babTestSubmitted, setBabTestSubmitted] = useState(false);
  const [babTestResult, setBabTestResult] = useState<{
    score: number;
    total: number;
    percent: number;
    passed: boolean;
  } | null>(null);
  const [offlineError, setOfflineError] = useState<string | null>(null);
  const [syncingLevel, setSyncingLevel] = useState(false);
  const [showIntro, setShowIntro] = useState(false);

  useEffect(() => {
    const loaded = loadProgress(userId);
    setProgress(loaded);
  }, [userId]);

  const activeBab = useMemo(
    () => QAWANIN_ABWAB.find((b) => b.id === activeBabId) ?? QAWANIN_ABWAB[0],
    [activeBabId]
  );

  const babRules = useMemo(() => getRulesByBab(activeBab.id), [activeBab.id]);
  const activeRule = useMemo(
    () => babRules.find((r) => r.id === activeRuleId) ?? babRules[0],
    [babRules, activeRuleId]
  );
  const activeRuleIndex = babRules.findIndex((r) => r.id === activeRule.id);

  const combinedQuestions = useMemo(
    () => buildBabCombinedTest(activeBab.id),
    [activeBab.id]
  );

  const isBabUnlocked = (babId: number) => {
    if (isTeacher || babId === 1) return true;
    return progress.passedBabIds.includes(babId - 1);
  };

  const isRuleUnlocked = (ruleIdxInBab: number) => {
    if (isTeacher || ruleIdxInBab === 0) return true;
    const prevRule = babRules[ruleIdxInBab - 1];
    return prevRule ? progress.passedRuleIds.includes(prevRule.id) : false;
  };

  const allBabRulesPassed = babRules.every((r) => progress.passedRuleIds.includes(r.id));
  const canTakeBabTest = isTeacher || allBabRulesPassed;
  const allAbwabPassed =
    isLevelAlreadyComplete ||
    QAWANIN_ABWAB.every((b) => progress.passedBabIds.includes(b.id));

  const persistProgress = (next: RulesProgress) => {
    setProgress(next);
    saveProgress(userId, next);
  };

  const resetRuleLocalState = () => {
    setPracticeText('');
    setShowPracticeHint(false);
    setSelectedRuleOpt(null);
  };

  const resetBabTestState = () => {
    setBabTestAnswers({});
    setBabTestSubmitted(false);
    setBabTestResult(null);
  };

  const handleSelectBab = (babId: number) => {
    if (!isBabUnlocked(babId)) return;
    setActiveBabId(babId);
    const rulesOfBab = getRulesByBab(babId);
    const firstUnpassed =
      rulesOfBab.find((r) => !progress.passedRuleIds.includes(r.id)) ?? rulesOfBab[0];
    setActiveRuleId(firstUnpassed.id);
    setMode('rule');
    resetRuleLocalState();
    resetBabTestState();
  };

  const handleSelectRule = (ruleId: number, idxInBab: number) => {
    if (!isRuleUnlocked(idxInBab)) return;
    setActiveRuleId(ruleId);
    setMode('rule');
    resetRuleLocalState();
  };

  const handlePickRuleOption = (optIdx: number) => {
    if (selectedRuleOpt !== null) return; // Immediate MCQ lock
    if (!isBrowserOnline()) {
      setOfflineError(OFFLINE_ERROR_URDU);
      return;
    }
    setOfflineError(null);
    setSelectedRuleOpt(optIdx);
    const correct = optIdx === activeRule.quiz.correctIndex;
    if (correct && !progress.passedRuleIds.includes(activeRule.id)) {
      persistProgress({
        ...progress,
        passedRuleIds: [...progress.passedRuleIds, activeRule.id],
      });
    } else if (!correct) {
      addMistake(userId, {
        id: `rule-${activeRule.id}`,
        source: 'rules',
        sourceTitle: `${activeBab.title} — قانون ${activeRule.id}`,
        question: activeRule.quiz.question,
        arabicPrompt: activeRule.example,
        yourAnswer: activeRule.quiz.options[optIdx],
        correctAnswer: activeRule.quiz.options[activeRule.quiz.correctIndex],
        explanation: activeRule.quiz.explanation,
        options: [...activeRule.quiz.options],
        correctOptionIndex: activeRule.quiz.correctIndex,
      });
    }
  };

  const handlePickCombinedOption = (ruleId: number, optIdx: number) => {
    if (babTestSubmitted) return;
    if (babTestAnswers[ruleId] !== undefined) return; // Immediate MCQ lock
    setOfflineError(null);
    setBabTestAnswers((prev) => ({
      ...prev,
      [ruleId]: optIdx,
    }));
  };

  const handleSubmitBabTest = async () => {
    if (babTestSubmitted) return;
    if (!isBrowserOnline()) {
      setOfflineError(OFFLINE_ERROR_URDU);
      return;
    }
    setOfflineError(null);
    const total = combinedQuestions.length;
    const score = combinedQuestions.reduce(
      (sum, q) => (babTestAnswers[q.ruleId] === q.correctIndex ? sum + 1 : sum),
      0
    );
    combinedQuestions.forEach((q) => {
      const picked = babTestAnswers[q.ruleId];
      if (picked !== q.correctIndex) {
        addMistake(userId, {
          id: `rule-bab-${activeBab.id}-${q.ruleId}`,
          source: 'rules',
          sourceTitle: `${activeBab.title} (مشترکہ ٹیسٹ)`,
          question: q.question,
          yourAnswer: picked !== undefined ? q.options[picked] : 'خالی چھوڑا گیا',
          correctAnswer: q.options[q.correctIndex],
          explanation: q.explanation,
          options: [...q.options],
          correctOptionIndex: q.correctIndex,
        });
      }
    });
    const percent = Math.round((score / total) * 100);
    const requiredScore = Math.ceil(total * 0.9);
    const passed = score >= requiredScore;

    setBabTestSubmitted(true);
    setBabTestResult({ score, total, percent, passed });

    const nextPassedBabs =
      passed && !progress.passedBabIds.includes(activeBab.id)
        ? [...progress.passedBabIds, activeBab.id]
        : progress.passedBabIds;

    const nextBest = {
      ...progress.babBestScores,
      [activeBab.id]: Math.max(progress.babBestScores[activeBab.id] ?? 0, percent),
    };

    const nextProgress: RulesProgress = {
      ...progress,
      passedBabIds: nextPassedBabs,
      babBestScores: nextBest,
    };
    persistProgress(nextProgress);

    if (
      passed &&
      !isLevelAlreadyComplete &&
      QAWANIN_ABWAB.every((b) => nextPassedBabs.includes(b.id))
    ) {
      setSyncingLevel(true);
      try {
        await onCompleteLevel();
      } finally {
        setSyncingLevel(false);
      }
    }
  };

  const handleMarkNextBab = () => {
    if (activeBab.id < QAWANIN_ABWAB.length) {
      handleSelectBab(activeBab.id + 1);
    }
  };

  const badge = rulingStyle(activeRule.ruling);
  const ruleQuizPassed = progress.passedRuleIds.includes(activeRule.id);
  const ruleOptCorrect = selectedRuleOpt === activeRule.quiz.correctIndex;
  const babPassedCount = progress.passedBabIds.length;
  const rulesPassedCount = progress.passedRuleIds.length;
  const combinedAnsweredCount = combinedQuestions.filter(
    (q) => babTestAnswers[q.ruleId] !== undefined
  ).length;
  const combinedRequired = Math.ceil(combinedQuestions.length * 0.9);

  return (
    <div className="space-y-6">
      {/* Level 3 Short Revision */}
      {revisionHint && (
        <div className="maktab-card-gold p-5 text-[#563E10] dark:text-[#F2D58C] space-y-1.5">
          <p className="font-bold text-base">مختصر اعادہ (پچھلے درجے سے ربط)</p>
          <p className="leading-[2.1] text-[#343E3B] dark:text-[#DCE8E3]">{revisionHint}</p>
        </div>
      )}

      {offlineError && (
        <div className="bg-[#FAF0F0] dark:bg-[#321B1B] border border-[#9A3434]/35 text-[#9A3434] dark:text-[#F09A9A] rounded-2xl p-4 flex items-start gap-2.5 text-sm leading-[2.2]">
          <WifiOff className="w-5 h-5 shrink-0 mt-1" />
          <span>{offlineError}</span>
        </div>
      )}

      {/* Downloadable PDF Banner + Overall Progress */}
      <div className="maktab-card p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-2 flex-1">
          <h2 className="font-editorial text-[22px] sm:text-[26px] font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
            صرفی قوانین
          </h2>
          <p className="text-[#52615B] dark:text-[#A8B6B0] leading-[2.2]">
            ہر قاعدہ ترتیب سے پڑھیں، مشق کریں اور امتحان پاس کر کے اگلا باب کھولیں۔
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1 text-sm font-semibold text-[#16221E] dark:text-[#E6EFEA] leading-[2.2]">
            <span>
              مکمل ابواب:{' '}
              <span className="ltr-frac text-[#0B3D2E] dark:text-[#F2D58C]">
                {formatUrduFraction(babPassedCount, QAWANIN_ABWAB.length)}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setShowIntro((v) => !v)}
              className="text-[#0B3D2E] dark:text-[#A9DFCE] hover:underline cursor-pointer touch-btn px-2"
            >
              {showIntro ? 'دیباچہ چھپائیں' : 'رسالے کا دیباچہ پڑھیں'}
            </button>
          </div>
        </div>

        <a
          href={QAWANIN_PDF_URL}
          download={QAWANIN_PDF_NAME}
          className="maktab-btn-gold touch-btn inline-flex items-center justify-center gap-2.5 px-6 py-3 shrink-0"
        >
          <Download className="w-5 h-5 shrink-0" />
          <span>پی ڈی ایف ڈاؤنلوڈ کریں</span>
        </a>
      </div>

      {showIntro && (
        <div className="maktab-inset p-5 sm:p-6 space-y-2">
          <p className="font-arabic text-xl text-[#0B3D2E] dark:text-[#F2D58C] text-center">
            بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
          </p>
          <p className="text-[#16221E] dark:text-[#DCE8E3] leading-[2.2]">{QAWANIN_INTRO}</p>
        </div>
      )}

      {/* Level 4 Completed Celebration */}
      {allAbwabPassed && (
        <div className="maktab-card-gold p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 flex-1">
              <p className="inline-flex items-center gap-2 font-bold text-[#0B3D2E] dark:text-[#F2D58C] text-lg">
                <Award className="w-6 h-6 shrink-0 text-[#C9A227]" />
                <span>ماشاءاللہ! درجہ 4 مکمل ہو گیا</span>
              </p>
              <p className="text-[#16221E] dark:text-[#DCE8E3] leading-[2.1]">{QAWANIN_CONCLUSION}</p>
            </div>
            <button
              type="button"
              onClick={onOpenLevel5}
              className="maktab-btn-primary touch-btn inline-flex items-center gap-2 px-6 py-3 cursor-pointer shrink-0"
            >
              <span>درجہ 5: تعلیلات کھولیں</span>
              <ArrowLeft className="w-4 h-4 shrink-0" />
            </button>
          </div>
          {syncingLevel && (
            <p className="text-sm text-[#0B3D2E] dark:text-[#A9DFCE]">پیش رفت محفوظ ہو رہی ہے...</p>
          )}
        </div>
      )}

      {/* 8 Bab Sequential Selector */}
      <div className="maktab-card p-4 sm:p-5 space-y-3">
        <p className="font-bold text-[#16221E] dark:text-[#F0ECE1]">ابواب منتخب کریں (ترتیب سے کھلیں گے):</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {QAWANIN_ABWAB.map((bab) => {
            const unlocked = isBabUnlocked(bab.id);
            const passed = progress.passedBabIds.includes(bab.id);
            const active = bab.id === activeBab.id;

            return (
              <button
                key={bab.id}
                type="button"
                disabled={!unlocked}
                onClick={() => handleSelectBab(bab.id)}
                className={`touch-btn text-start px-4 py-3 rounded-2xl border transition-all flex flex-col justify-between gap-1.5 ${
                  !unlocked
                    ? 'bg-[#F4F1E9] dark:bg-[#0D1614] border-[#E2DAC6] dark:border-[#243B35] text-[#7D8582] cursor-not-allowed opacity-75'
                    : active
                      ? 'bg-[#0B3D2E] border-[#C9A227]/70 text-white cursor-pointer shadow-xs'
                      : 'bg-[#FAF6EA] dark:bg-[#101C19] border-[#E2DAC6] dark:border-[#243B35] text-[#16221E] dark:text-[#F0ECE1] hover:border-[#C9A227] cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span className="font-bold">باب {toUrduDigits(bab.id)}</span>
                  {passed ? (
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${active ? 'text-[#F2D58C]' : 'text-[#0B3D2E] dark:text-[#A9DFCE]'}`}
                    />
                  ) : !unlocked ? (
                    <Lock className="w-4 h-4 shrink-0 text-[#9A3434]" />
                  ) : null}
                </div>
                <span className="font-bold leading-[1.9]">{bab.shortTitle}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Bab Header + Rule / Combined Test / Teacher Preview Tabs */}
      <div className="maktab-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E2DAC6] dark:border-[#243B35] pb-4">
          <div className="space-y-1">
            <h3 className="font-editorial text-[20px] sm:text-[26px] font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
              {mode === 'teacher_preview' ? 'استاد کا جائزہ' : activeBab.title}
            </h3>
            <p className="text-[#52615B] dark:text-[#A8B6B0] leading-[2.2]">
              {mode === 'teacher_preview'
                ? 'تمام ابواب کے قوانین، مثالیں، مشقیں اور امتحانات مع جوابات۔'
                : activeBab.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMode('rule')}
              className={`touch-btn px-4 py-2 rounded-2xl font-bold border transition-colors cursor-pointer text-sm ${
                mode === 'rule'
                  ? 'bg-[#0B3D2E] border-[#0B3D2E] text-white'
                  : 'bg-[#FAF6EA] dark:bg-[#101C19] border-[#E2DAC6] dark:border-[#243B35] text-[#16221E] dark:text-[#F0ECE1] hover:border-[#C9A227]'
              }`}
            >
              قوانین (ایک ایک کر کے)
            </button>
            <button
              type="button"
              disabled={!canTakeBabTest}
              onClick={() => {
                setMode('bab_test');
                resetBabTestState();
              }}
              className={`touch-btn px-4 py-2 rounded-2xl font-bold border transition-colors inline-flex items-center gap-2 text-sm ${
                !canTakeBabTest
                  ? 'bg-[#F4F1E9] dark:bg-[#0D1614] border-[#E2DAC6] dark:border-[#243B35] text-[#7D8582] cursor-not-allowed'
                  : mode === 'bab_test'
                    ? 'bg-gradient-to-l from-[#D4AF5A] via-[#C9A227] to-[#E5BC5E] border-[#C9A227] text-[#093326] cursor-pointer'
                    : 'bg-[#FAF6EA] dark:bg-[#241C0C] border-[#C9A227]/60 text-[#6B4E16] dark:text-[#F2D58C] hover:bg-[#F5EBD0] cursor-pointer'
              }`}
            >
              {!canTakeBabTest && <Lock className="w-4 h-4 shrink-0" />}
              <span>مشترکہ ٹیسٹ ({formatUrduPercent(90)})</span>
            </button>
            {isTeacher && (
              <button
                type="button"
                onClick={() => setMode('teacher_preview')}
                className={`touch-btn px-4 py-2 rounded-2xl font-bold border transition-colors inline-flex items-center gap-2 cursor-pointer text-sm ${
                  mode === 'teacher_preview'
                    ? 'bg-[#0B3D2E] border-[#0B3D2E] text-white'
                    : 'bg-[#FFFDF8] dark:bg-[#14221F] border-[#C9A227]/50 text-[#0B3D2E] dark:text-[#F2D58C] hover:border-[#C9A227]'
                }`}
              >
                <Eye className="w-4 h-4 shrink-0" />
                <span>استاد کا جائزہ</span>
              </button>
            )}
          </div>
        </div>

        {/* MODE 1: ONE RULE AT A TIME */}
        {mode === 'rule' && (
          <div className="space-y-6">
            {/* Rule number stepper */}
            <div className="flex flex-wrap items-center gap-2">
              {babRules.map((rule, idx) => {
                const unlocked = isRuleUnlocked(idx);
                const passed = progress.passedRuleIds.includes(rule.id);
                const active = rule.id === activeRule.id;
                return (
                  <button
                    key={rule.id}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => handleSelectRule(rule.id, idx)}
                    className={`touch-btn min-w-[64px] px-3 py-2 rounded-2xl border font-bold transition-colors inline-flex items-center justify-center gap-1.5 ${
                      !unlocked
                        ? 'bg-[#F4F1E9] dark:bg-[#0D1614] border-[#E2DAC6] dark:border-[#243B35] text-[#848C88] cursor-not-allowed'
                        : active
                          ? 'bg-[#0B3D2E] border-[#0B3D2E] text-white cursor-pointer'
                          : passed
                            ? 'bg-[#E8F2EE] dark:bg-[#19382F] border-[#0B3D2E]/40 text-[#0B3D2E] dark:text-[#A9DFCE] cursor-pointer'
                            : 'bg-[#FFFDF8] dark:bg-[#14221F] border-[#E2DAC6] dark:border-[#243B35] text-[#16221E] dark:text-[#F0ECE1] hover:border-[#C9A227] cursor-pointer'
                    }`}
                  >
                    {!unlocked ? (
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                    ) : passed ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    ) : null}
                    <span className="tabular-nums">{rule.id}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Rule Card */}
            <div className="maktab-inset p-5 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-bold text-[#0B3D2E] dark:text-[#F2D58C] text-lg">
                  قانون {activeRule.id}{' '}
                  <span className="ltr-frac text-sm text-[#52615B] dark:text-[#A8B6B0]">
                    ({activeRuleIndex + 1}/{babRules.length})
                  </span>
                </span>
                <span
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl border font-bold text-sm leading-[2] ${badge.box}`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${badge.dot}`} />
                  <span>{activeRule.rulingLabel}</span>
                </span>
              </div>

              <div className="flex flex-wrap items-start justify-between gap-3">
                <p className="text-[#16221E] dark:text-[#F0ECE1] font-bold leading-[2.3] text-[20px] flex-1 min-w-[220px]">
                  {activeRule.ruleText}
                </p>
                <button
                  type="button"
                  onClick={() => speakUrdu(`قانون ${activeRule.id}. ${activeRule.ruleText}`)}
                  className="maktab-btn-primary touch-btn inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm cursor-pointer shrink-0"
                >
                  <Volume2 className="w-4 h-4 shrink-0" />
                  <span>قاعدہ سنیں</span>
                </button>
              </div>

              {/* Arabic Example */}
              <div className="bg-[#FFFDF8] dark:bg-[#14221F] border border-[#E2DAC6] dark:border-[#243B35] rounded-2xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm text-[#52615B] dark:text-[#A8B6B0]">مثال:</p>
                  <p className="font-arabic text-[26px] leading-[2.2] text-[#0B3D2E] dark:text-[#F2D58C]">
                    {activeRule.example}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => speakArabic(activeRule.example.replace(/[←،/]/g, ' '))}
                  className="maktab-btn-secondary touch-btn inline-flex items-center gap-2 px-4 py-2 cursor-pointer"
                >
                  <Volume2 className="w-5 h-5 shrink-0" />
                  <span>سنیں</span>
                </button>
              </div>

              {/* Short Practice */}
              <div className="bg-[#FFFDF8] dark:bg-[#14221F] border border-[#E2DAC6] dark:border-[#243B35] rounded-2xl p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-[#0B3D2E] dark:text-[#F2D58C] inline-flex items-center gap-2">
                    <FileText className="w-4 h-4 shrink-0" />
                    <span>چھوٹی مشق</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowPracticeHint((v) => !v)}
                    className="touch-btn px-3 text-sm font-bold text-[#0B3D2E] dark:text-[#A9DFCE] hover:underline cursor-pointer"
                  >
                    {showPracticeHint ? 'جواب / اشارہ چھپائیں' : 'جواب / اشارہ دیکھیں'}
                  </button>
                </div>
                <p className="text-[#16221E] dark:text-[#F0ECE1] leading-[2.1]">{activeRule.practicePrompt}</p>
                <textarea
                  value={practiceText}
                  onChange={(e) => setPracticeText(e.target.value)}
                  rows={2}
                  placeholder="اپنی مشق یہاں لکھیں..."
                  className="maktab-input w-full px-4 py-3 leading-[2]"
                />
                {showPracticeHint && (
                  <div className="bg-[#E8F2EE] dark:bg-[#19382F] border border-[#0B3D2E]/25 dark:border-[#2C5C50] rounded-2xl p-4 text-[#0B3D2E] dark:text-[#DCE8E3] leading-[2.1]">
                    <strong>رہنمائی: </strong>
                    {activeRule.practiceHint}
                  </div>
                )}
              </div>

              {/* Single-Rule Mini Quiz */}
              <div className="bg-[#FFFDF8] dark:bg-[#14221F] border border-[#C9A227]/45 dark:border-[#2C5C50] rounded-2xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
                    اس قانون کا چھوٹا امتحان (پاس کریں تاکہ اگلا قانون کھلے)
                  </p>
                  {ruleQuizPassed && (
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0B3D2E] dark:text-[#A9DFCE]">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>پاس</span>
                    </span>
                  )}
                </div>

                <p className="font-bold text-[#16221E] dark:text-[#F0ECE1] leading-[2.1]">
                  {activeRule.quiz.question}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeRule.quiz.options.map((opt, optIdx) => {
                    const locked = selectedRuleOpt !== null;
                    const picked = selectedRuleOpt === optIdx;
                    const isCorrect = optIdx === activeRule.quiz.correctIndex;
                    let cls =
                      'bg-[#FAF6EA]/80 dark:bg-[#101C19] border-[#E2DAC6] dark:border-[#243B35] text-[#16221E] dark:text-[#F0ECE1] hover:border-[#C9A227]';
                    if (locked) {
                      if (isCorrect) {
                        cls = 'bg-[#E8F2EE] dark:bg-[#19382F] border-[#0B3D2E] text-[#0B3D2E] dark:text-[#A9DFCE] font-bold';
                      } else if (picked && !isCorrect) {
                        cls = 'bg-[#FAF0F0] dark:bg-[#321B1B] border-[#9A3434] text-[#9A3434] dark:text-[#F09A9A] font-bold';
                      } else {
                        cls = 'bg-[#F4F3EF] dark:bg-[#0D1614] border-[#E2DAC6] dark:border-[#1E332E] text-[#7D8582] opacity-75';
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={locked}
                        onClick={() => handlePickRuleOption(optIdx)}
                        className={`touch-btn px-4 py-3 rounded-2xl border text-start flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed ${cls}`}
                      >
                        <span className="leading-[2]">{opt}</span>
                        {locked && isCorrect && <CheckCircle2 className="w-5 h-5 shrink-0" />}
                        {locked && picked && !isCorrect && (
                          <XCircle className="w-5 h-5 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {selectedRuleOpt !== null && (
                  <div
                    className={`rounded-2xl p-4 border space-y-2 ${
                      ruleOptCorrect
                        ? 'bg-[#E8F2EE] dark:bg-[#19382F] border-[#0B3D2E]/30 text-[#0B3D2E] dark:text-[#A9DFCE]'
                        : 'bg-[#FAF0F0] dark:bg-[#321B1B] border-[#9A3434]/30 text-[#9A3434] dark:text-[#F09A9A]'
                    }`}
                  >
                    <p className="font-bold">
                      {ruleOptCorrect
                        ? 'درست جواب! ماشاءاللہ، اگلا قانون کھل گیا ہے۔'
                        : 'یہ جواب درست نہیں ہے۔ وضاحت پڑھ کر دوبارہ کوشش کریں۔'}
                    </p>
                    <p className="text-[#16221E] dark:text-[#DCE8E3] leading-[2.1]">
                      <strong>وضاحت:</strong> {activeRule.quiz.explanation}
                    </p>
                    {!ruleOptCorrect && (
                      <button
                        type="button"
                        onClick={() => setSelectedRuleOpt(null)}
                        className="touch-btn inline-flex items-center gap-2 px-5 py-2.5 bg-[#9A3434] hover:bg-[#7F2424] text-white font-bold rounded-2xl cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4 shrink-0" />
                        <span>دوبارہ کوشش کریں</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Prev / Next Rule Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2DAC6] dark:border-[#243B35]">
                <button
                  type="button"
                  disabled={activeRuleIndex <= 0}
                  onClick={() => {
                    const prev = babRules[activeRuleIndex - 1];
                    if (prev) handleSelectRule(prev.id, activeRuleIndex - 1);
                  }}
                  className="maktab-btn-secondary touch-btn inline-flex items-center gap-2 px-5 py-2.5 disabled:opacity-40 cursor-pointer"
                >
                  <ArrowRight className="w-4 h-4 shrink-0" />
                  <span>پچھلا قانون</span>
                </button>

                {activeRuleIndex < babRules.length - 1 ? (
                  <button
                    type="button"
                    disabled={!isRuleUnlocked(activeRuleIndex + 1)}
                    onClick={() => {
                      const next = babRules[activeRuleIndex + 1];
                      if (next) handleSelectRule(next.id, activeRuleIndex + 1);
                    }}
                    className="maktab-btn-primary touch-btn inline-flex items-center gap-2 px-6 py-2.5 disabled:opacity-45 cursor-pointer"
                  >
                    {!isRuleUnlocked(activeRuleIndex + 1) && (
                      <Lock className="w-4 h-4 shrink-0" />
                    )}
                    <span>اگلا قانون</span>
                    <ArrowLeft className="w-4 h-4 shrink-0" />
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canTakeBabTest}
                    onClick={() => {
                      setMode('bab_test');
                      resetBabTestState();
                    }}
                    className="maktab-btn-gold touch-btn inline-flex items-center gap-2 px-6 py-2.5 disabled:opacity-45 cursor-pointer"
                  >
                    {!canTakeBabTest && <Lock className="w-4 h-4 shrink-0" />}
                    <span>اب باب {activeBab.id} کا مشترکہ ٹیسٹ دیں</span>
                    <ArrowLeft className="w-4 h-4 shrink-0" />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* MODE 2: COMBINED BAB TEST (90% TO UNLOCK NEXT BAB) */}
        {mode === 'bab_test' && (
          <div className="space-y-5">
            <div className="maktab-card-gold p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="font-bold text-[#0B3D2E] dark:text-[#F2D58C] text-lg">
                  باب {activeBab.id} کا مشترکہ امتحان — مثالوں کے ساتھ
                </p>
                <p className="text-[#343E3B] dark:text-[#DCE8E3] text-sm">
                  کامیابی کے لیے کم از کم{' '}
                  <strong className="ltr-frac">
                    {combinedRequired}/{combinedQuestions.length} (90%)
                  </strong>{' '}
                  درست جوابات ضروری ہیں۔ ایک بار جواب منتخب ہونے کے بعد بدلا نہیں جا سکتا۔
                </p>
              </div>
              <span className="font-bold text-[#6B4E16] dark:text-[#F2D58C] ltr-frac">
                {combinedAnsweredCount}/{combinedQuestions.length}
              </span>
            </div>

            {babTestResult && (
              <div
                className={`rounded-2xl p-5 border space-y-3 ${
                  babTestResult.passed
                    ? 'bg-[#E8F2EE] dark:bg-[#19382F] border-[#0B3D2E]/35 text-[#0B3D2E] dark:text-[#A9DFCE]'
                    : 'bg-[#FAF0F0] dark:bg-[#321B1B] border-[#9A3434]/35 text-[#9A3434] dark:text-[#F09A9A]'
                }`}
              >
                <p className="font-editorial text-2xl font-bold">
                  نتیجہ:{' '}
                  <span className="ltr-frac">
                    {babTestResult.score}/{babTestResult.total} ({babTestResult.percent}%)
                  </span>
                </p>
                <p className="text-[#16221E] dark:text-[#DCE8E3] leading-[2.1]">
                  {babTestResult.passed
                    ? activeBab.id < QAWANIN_ABWAB.length
                      ? `ماشاءاللہ! آپ باب ${activeBab.id} کا مشترکہ ٹیسٹ پاس کر چکے ہیں۔ اب باب ${activeBab.id + 1} کھل گیا ہے۔`
                      : 'ماشاءاللہ! آپ نے تمام ابواب مکمل کر لیے ہیں۔ اب درجہ 5 کھل گیا ہے۔'
                    : `ابھی 90٪ نمبر مکمل نہیں ہوئے۔ کم از کم ${toUrduDigits(combinedRequired)} درست جوابات درکار ہیں۔ وضاحت پڑھیں اور دوبارہ کوشش کریں۔`}
                </p>
                <div className="flex flex-wrap gap-3">
                  {babTestResult.passed && activeBab.id < QAWANIN_ABWAB.length && (
                    <button
                      type="button"
                      onClick={handleMarkNextBab}
                      className="maktab-btn-primary touch-btn inline-flex items-center gap-2 px-6 py-2.5 cursor-pointer"
                    >
                      <span>باب {activeBab.id + 1} شروع کریں</span>
                      <ArrowLeft className="w-4 h-4 shrink-0" />
                    </button>
                  )}
                  {babTestResult.passed && activeBab.id === QAWANIN_ABWAB.length && (
                    <button
                      type="button"
                      onClick={onOpenLevel5}
                      className="maktab-btn-primary touch-btn inline-flex items-center gap-2 px-6 py-2.5 cursor-pointer"
                    >
                      <span>درجہ 5: تعلیلات کھولیں</span>
                      <ArrowLeft className="w-4 h-4 shrink-0" />
                    </button>
                  )}
                  {!babTestResult.passed && (
                    <button
                      type="button"
                      onClick={resetBabTestState}
                      className="touch-btn inline-flex items-center gap-2 px-5 py-2.5 bg-[#9A3434] hover:bg-[#7F2424] text-white font-bold rounded-2xl cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4 shrink-0" />
                      <span>دوبارہ ٹیسٹ دیں</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-4">
              {combinedQuestions.map((q, qIdx) => {
                const picked = babTestAnswers[q.ruleId];
                const isLocked = babTestSubmitted || picked !== undefined;
                return (
                  <div
                    key={q.ruleId}
                    className="maktab-inset p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
                        سوال {qIdx + 1}{' '}
                        <span className="ltr-frac text-sm text-[#52615B] dark:text-[#A8B6B0]">
                          ({qIdx + 1}/{combinedQuestions.length})
                        </span>
                      </span>
                      {babTestSubmitted && (
                        <span className="font-arabic text-xl text-[#0B3D2E] dark:text-[#F2D58C]">{q.example}</span>
                      )}
                    </div>
                    <p className="font-bold text-[#16221E] dark:text-[#F0ECE1] leading-[2.1]">{q.question}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, optIdx) => {
                        const chosen = picked === optIdx;
                        const isCorrect = optIdx === q.correctIndex;
                        let cls =
                          'bg-[#FFFDF8] dark:bg-[#14221F] border-[#E2DAC6] dark:border-[#243B35] text-[#16221E] dark:text-[#F0ECE1] hover:border-[#C9A227]';
                        if (babTestSubmitted) {
                          if (isCorrect) {
                            cls = 'bg-[#E8F2EE] dark:bg-[#19382F] border-[#0B3D2E] text-[#0B3D2E] dark:text-[#A9DFCE] font-bold';
                          } else if (chosen && !isCorrect) {
                            cls = 'bg-[#FAF0F0] dark:bg-[#321B1B] border-[#9A3434] text-[#9A3434] dark:text-[#F09A9A] font-bold';
                          } else {
                            cls = 'bg-[#F4F3EF] dark:bg-[#0D1614] border-[#E2DAC6] dark:border-[#1E332E] text-[#7D8582] opacity-75';
                          }
                        } else if (chosen) {
                          cls = 'bg-[#0B3D2E] border-[#0B3D2E] text-white font-bold';
                        } else if (isLocked) {
                          cls = 'bg-[#F4F3EF] dark:bg-[#0D1614] border-[#E2DAC6] dark:border-[#1E332E] text-[#7D8582] opacity-75';
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={isLocked}
                            onClick={() => handlePickCombinedOption(q.ruleId, optIdx)}
                            className={`touch-btn px-4 py-2.5 rounded-2xl border text-start flex items-center justify-between gap-2 cursor-pointer disabled:cursor-not-allowed ${cls}`}
                          >
                            <span className="leading-[2]">{opt}</span>
                            {babTestSubmitted && isCorrect && (
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                            )}
                            {babTestSubmitted && chosen && !isCorrect && (
                              <XCircle className="w-4 h-4 shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                    {babTestSubmitted && (
                      <p className="text-sm text-[#52615B] dark:text-[#A8B6B0] pt-2 border-t border-[#E2DAC6] dark:border-[#243B35] leading-[2]">
                        <strong>وضاحت:</strong> {q.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>

            {!babTestSubmitted && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setMode('rule')}
                  className="maktab-btn-secondary touch-btn px-5 py-2.5 cursor-pointer"
                >
                  قوانین پر واپس جائیں
                </button>
                <button
                  type="button"
                  onClick={() => void handleSubmitBabTest()}
                  className="maktab-btn-gold touch-btn px-7 py-3 cursor-pointer"
                >
                  مشترکہ ٹیسٹ جمع کروائیں
                </button>
              </div>
            )}
          </div>
        )}

        {/* MODE 3: TEACHER-ONLY PREVIEW OF ALL 81 RULES & COMBINED TESTS */}
        {isTeacher && mode === 'teacher_preview' && (
          <div className="space-y-6">
            <div className="maktab-card-gold p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="font-bold text-[#0B3D2E] dark:text-[#F2D58C] inline-flex items-center gap-2">
                  <Eye className="w-5 h-5 shrink-0 text-[#C9A227]" />
                  <span>استاد کا جائزہ</span>
                </p>
                <p className="text-sm text-[#343E3B] dark:text-[#DCE8E3] leading-[2.2]">
                  ہر باب کے تمام قواعد، مثالیں اور امتحانی جوابات ذیل میں موجود ہیں۔
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  aria-label="باب منتخب کریں"
                  value={previewBabFilter === 'all' ? 'all' : String(previewBabFilter)}
                  onChange={(e) =>
                    setPreviewBabFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
                  }
                  className="maktab-input min-h-[46px] px-4 py-2 font-bold text-sm"
                >
                  <option value="all">تمام ابواب</option>
                  {QAWANIN_ABWAB.map((b) => (
                    <option key={b.id} value={String(b.id)}>
                      باب {toUrduDigits(b.id)}: {b.shortTitle}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {(previewBabFilter === 'all'
              ? QAWANIN_ABWAB
              : QAWANIN_ABWAB.filter((b) => b.id === previewBabFilter)
            ).map((bab) => {
              const rulesOfBab = getRulesByBab(bab.id);
              const babTest = buildBabCombinedTest(bab.id);

              return (
                <div
                  key={bab.id}
                  className="border border-[#E2DAC6] dark:border-[#243B35] rounded-3xl overflow-hidden bg-[#FAF6EA]/60 dark:bg-[#101C19]"
                >
                  <div className="bg-gradient-to-l from-[#093326] via-[#0B3D2E] to-[#14532D] border-b border-[#C9A227]/40 text-white px-5 py-4 flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-editorial text-[20px] sm:text-[22px] font-bold">
                      {bab.title}
                    </h4>
                    <span className="text-sm text-[#F2D58C]">
                      قوانین{' '}
                      <span className="ltr-frac">
                        {toUrduDigits(bab.ruleRange[0])}-{toUrduDigits(bab.ruleRange[1])}
                      </span>{' '}
                      ({toUrduDigits(rulesOfBab.length)})
                    </span>
                  </div>

                  <div className="p-4 sm:p-6 space-y-5">
                    {rulesOfBab.map((rule) => {
                      const rBadge = rulingStyle(rule.ruling);
                      return (
                        <div
                          key={rule.id}
                          className="maktab-card p-4 sm:p-5 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
                              <span>قانون {toUrduDigits(rule.id)}</span>
                              <span aria-hidden="true" className="text-[#C9A227]">·</span>
                              <span className="text-[#52615B] dark:text-[#A8B6B0]">{bab.shortTitle}</span>
                            </div>
                            <span
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border font-bold text-xs leading-[2] ${rBadge.box}`}
                            >
                              <span className={`w-2 h-2 rounded-full shrink-0 ${rBadge.dot}`} />
                              <span>{rule.rulingLabel}</span>
                            </span>
                          </div>

                          <p className="font-bold text-[#16221E] dark:text-[#F0ECE1] leading-[2.25] text-[17px] sm:text-[18px]">
                            {rule.ruleText}
                          </p>

                          <div className="maktab-inset px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                            <p dir="rtl" lang="ar" className="font-arabic text-[22px] sm:text-[24px] leading-[2.2] text-[#0B3D2E] dark:text-[#F2D58C]">
                              {rule.example}
                            </p>
                            <button
                              type="button"
                              onClick={() => speakArabic(rule.example.replace(/[←،/]/g, ' '))}
                              className="maktab-btn-secondary touch-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs cursor-pointer"
                            >
                              <Volume2 className="w-4 h-4 shrink-0" />
                              <span>سنیں</span>
                            </button>
                          </div>

                          {/* Practice + Correct Guidance */}
                          <div className="maktab-inset p-3.5 space-y-1 text-sm leading-[2.2]">
                            <p className="font-bold text-[#0B3D2E] dark:text-[#F2D58C]">مشق: <span className="font-normal text-[#16221E] dark:text-[#DCE8E3]">{rule.practicePrompt}</span></p>
                            <p className="text-[#14532D] dark:text-[#A9DFCE]"><strong>درست جواب / رہنمائی:</strong> {rule.practiceHint}</p>
                          </div>

                          {/* Single-Rule Quiz + Correct Answer */}
                          <div className="bg-[#FAF6EA]/80 dark:bg-[#13221F] border border-[#C9A227]/35 dark:border-[#243B35] rounded-2xl p-3.5 space-y-2 text-sm leading-[2.2]">
                            <p className="font-bold text-[#0B3D2E] dark:text-[#F2D58C]">چھوٹا امتحان: <span className="font-normal text-[#16221E] dark:text-[#DCE8E3]">{rule.quiz.question}</span></p>
                            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                              {rule.quiz.options.map((opt, oIdx) => {
                                const isAns = oIdx === rule.quiz.correctIndex;
                                return (
                                  <li
                                    key={oIdx}
                                    className={`px-3 py-1.5 rounded-xl border leading-[2.1] flex items-center justify-between gap-2 ${
                                      isAns
                                        ? 'bg-[#E8F2EE] dark:bg-[#19382F] border-[#0B3D2E] text-[#0B3D2E] dark:text-[#A9DFCE] font-bold'
                                        : 'bg-[#FFFDF8] dark:bg-[#101C19] border-[#E2DAC6] dark:border-[#243B35] text-[#52615B] dark:text-[#A8B6B0]'
                                    }`}
                                  >
                                    <span>{opt}</span>
                                    {isAns && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                                  </li>
                                );
                              })}
                            </ul>
                            <p className="text-[#343E3B] dark:text-[#DCE8E3]"><strong>وضاحت:</strong> {rule.quiz.explanation}</p>
                          </div>
                        </div>
                      );
                    })}

                    {/* Combined Test for this Bab with Correct Answers */}
                    <div className="maktab-card-gold p-4 sm:p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h5 className="font-editorial text-[19px] font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
                          باب {toUrduDigits(bab.id)} کا مشترکہ ٹیسٹ — درست جوابات ({toUrduDigits(babTest.length)} سوالات)
                        </h5>
                        <span className="text-xs sm:text-sm font-bold text-[#6B4E16] dark:text-[#F2D58C]">
                          پاسنگ حد: {formatUrduPercent(90)}
                        </span>
                      </div>

                      <div className="space-y-3">
                        {babTest.map((tq, idx) => (
                          <div key={tq.ruleId} className="maktab-card p-3.5 space-y-2 text-sm leading-[2.2]">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold text-[#6B4E16] dark:text-[#F2D58C]">
                                سوال {toUrduDigits(idx + 1)} (قانون {toUrduDigits(tq.ruleId)})
                              </span>
                              <span dir="rtl" lang="ar" className="font-arabic text-lg text-[#0B3D2E] dark:text-[#F2D58C]">
                                {tq.example}
                              </span>
                            </div>
                            <p className="font-bold text-[#16221E] dark:text-[#F0ECE1]">{tq.question}</p>
                            <p className="text-[#0B3D2E] dark:text-[#A9DFCE] bg-[#E8F2EE] dark:bg-[#19382F] border border-[#0B3D2E]/25 rounded-xl px-3 py-1.5 font-bold inline-flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                              <span>درست جواب: {tq.options[tq.correctIndex]}</span>
                            </p>
                            <p className="text-[#52615B] dark:text-[#A8B6B0]"><strong>وضاحت:</strong> {tq.explanation}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
