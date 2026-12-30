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
        <div className="bg-[#FAF6EA] border border-[#DEC98A] rounded-2xl p-5 text-[#563E10] space-y-1.5">
          <p className="font-bold text-base">مختصر اعادہ (پچھلے درجے سے ربط)</p>
          <p className="leading-[2.1]">{revisionHint}</p>
        </div>
      )}

      {offlineError && (
        <div className="bg-[#FAF0F0] border border-[#9A3434]/35 text-[#9A3434] rounded-2xl p-4 flex items-start gap-2.5 text-sm leading-[2.2]">
          <WifiOff className="w-5 h-5 shrink-0 mt-1" />
          <span>{offlineError}</span>
        </div>
      )}

      {/* Downloadable PDF Banner + Overall Progress */}
      <div className="bg-white border border-[#DED9CC] rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 shadow-xs">
        <div className="space-y-2 flex-1">
          <h2 className="font-editorial text-[22px] sm:text-[26px] font-bold text-[#0F3D34]">
            صرفی قوانین
          </h2>
          <p className="text-[#525E59] leading-[2.2]">
            ہر قاعدہ ترتیب سے پڑھیں، مشق کریں اور امتحان پاس کر کے اگلا باب کھولیں۔
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-1 text-sm font-semibold text-[#1A211F] leading-[2.2]">
            <span>
              مکمل ابواب:{' '}
              <span className="ltr-frac text-[#0F3D34]">
                {formatUrduFraction(babPassedCount, QAWANIN_ABWAB.length)}
              </span>
            </span>
            <button
              type="button"
              onClick={() => setShowIntro((v) => !v)}
              className="text-[#0F3D34] hover:underline cursor-pointer touch-btn px-2"
            >
              {showIntro ? 'دیباچہ چھپائیں' : 'رسالے کا دیباچہ پڑھیں'}
            </button>
          </div>
        </div>

        <a
          href={QAWANIN_PDF_URL}
          download={QAWANIN_PDF_NAME}
          className="touch-btn inline-flex items-center justify-center gap-2.5 px-6 py-3 bg-[#5B2333] hover:bg-[#712D41] text-white font-bold rounded-xl transition-colors shrink-0 shadow-xs"
        >
          <Download className="w-5 h-5 shrink-0" />
          <span>پی ڈی ایف ڈاؤنلوڈ کریں</span>
        </a>
      </div>

      {showIntro && (
        <div className="bg-[#F6F4EE] border border-[#DED9CC] rounded-2xl p-5 sm:p-6 space-y-2">
          <p className="font-arabic text-xl text-[#0F3D34] text-center">
            بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
          </p>
          <p className="text-[#1A211F] leading-[2.2]">{QAWANIN_INTRO}</p>
        </div>
      )}

      {/* Level 4 Completed Celebration */}
      {allAbwabPassed && (
        <div className="bg-[#E7F0ED] border border-[#0F3D34]/35 rounded-2xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1 flex-1">
              <p className="inline-flex items-center gap-2 font-bold text-[#0F3D34] text-lg">
                <Award className="w-6 h-6 shrink-0" />
                <span>ماشاءاللہ! درجہ 4 مکمل ہو گیا</span>
              </p>
              <p className="text-[#1A211F] leading-[2.1]">{QAWANIN_CONCLUSION}</p>
            </div>
            <button
              type="button"
              onClick={onOpenLevel5}
              className="touch-btn inline-flex items-center gap-2 px-6 py-3 bg-[#0F3D34] hover:bg-[#175246] text-white font-bold rounded-xl cursor-pointer shrink-0"
            >
              <span>درجہ 5: تعلیلات کھولیں</span>
              <ArrowLeft className="w-4 h-4 shrink-0" />
            </button>
          </div>
          {syncingLevel && (
            <p className="text-sm text-[#0F3D34]">پیش رفت محفوظ ہو رہی ہے...</p>
          )}
        </div>
      )}

      {/* 8 Bab Sequential Selector */}
      <div className="bg-white border border-[#DED9CC] rounded-2xl p-4 sm:p-5 space-y-3">
        <p className="font-bold text-[#1A211F]">ابواب منتخب کریں (ترتیب سے کھلیں گے):</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {QAWANIN_ABWAB.map((bab) => {
            const unlocked = isBabUnlocked(bab.id);
            const passed = progress.passedBabIds.includes(bab.id);
            const active = bab.id === activeBab.id;
            const rulesInBab = getRulesByBab(bab.id);
            const doneInBab = rulesInBab.filter((r) =>
              progress.passedRuleIds.includes(r.id)
            ).length;

            return (
              <button
                key={bab.id}
                type="button"
                disabled={!unlocked}
                onClick={() => handleSelectBab(bab.id)}
                className={`touch-btn text-start px-4 py-3 rounded-xl border transition-all flex flex-col justify-between gap-1.5 ${
                  !unlocked
                    ? 'bg-[#F4F1E9] border-[#DED9CC] text-[#7D8582] cursor-not-allowed opacity-80'
                    : active
                      ? 'bg-[#0F3D34] border-[#0F3D34] text-white cursor-pointer shadow-xs'
                      : 'bg-[#FAF9F5] border-[#DED9CC] text-[#1A211F] hover:border-[#0F3D34] cursor-pointer'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <span className="font-bold">باب {toUrduDigits(bab.id)}</span>
                  {passed ? (
                    <CheckCircle2
                      className={`w-4 h-4 shrink-0 ${active ? 'text-[#e3c485]' : 'text-[#0F3D34]'}`}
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
      <div className="bg-white border border-[#DED9CC] rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#EFECE4] pb-4">
          <div className="space-y-1">
            <h3 className="font-editorial text-[20px] sm:text-[26px] font-bold text-[#0F3D34]">
              {mode === 'teacher_preview' ? 'استاد کا جائزہ' : activeBab.title}
            </h3>
            <p className="text-[#525E59] leading-[2.2]">
              {mode === 'teacher_preview'
                ? 'تمام ابواب کے قوانین، مثالیں، مشقیں اور امتحانات مع جوابات۔'
                : activeBab.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMode('rule')}
              className={`touch-btn px-4 py-2 rounded-xl font-bold border transition-colors cursor-pointer text-sm ${
                mode === 'rule'
                  ? 'bg-[#0F3D34] border-[#0F3D34] text-white'
                  : 'bg-[#F6F4EE] border-[#DED9CC] text-[#1A211F] hover:border-[#0F3D34]'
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
              className={`touch-btn px-4 py-2 rounded-xl font-bold border transition-colors inline-flex items-center gap-2 text-sm ${
                !canTakeBabTest
                  ? 'bg-[#F4F1E9] border-[#DED9CC] text-[#7D8582] cursor-not-allowed'
                  : mode === 'bab_test'
                    ? 'bg-[#5B2333] border-[#5B2333] text-white cursor-pointer'
                    : 'bg-[#FAF2F3] border-[#5B2333]/35 text-[#5B2333] hover:bg-[#5B2333] hover:text-white cursor-pointer'
              }`}
            >
              {!canTakeBabTest && <Lock className="w-4 h-4 shrink-0" />}
              <span>مشترکہ ٹیسٹ ({formatUrduPercent(90)})</span>
            </button>
            {isTeacher && (
              <button
                type="button"
                onClick={() => setMode('teacher_preview')}
                className={`touch-btn px-4 py-2 rounded-xl font-bold border transition-colors inline-flex items-center gap-2 cursor-pointer text-sm ${
                  mode === 'teacher_preview'
                    ? 'bg-[#1E3A5F] border-[#1E3A5F] text-white'
                    : 'bg-[#EEF3FA] border-[#1E3A5F]/35 text-[#1E3A5F] hover:bg-[#1E3A5F] hover:text-white'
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
                    className={`touch-btn min-w-[64px] px-3 py-2 rounded-xl border font-bold transition-colors inline-flex items-center justify-center gap-1.5 ${
                      !unlocked
                        ? 'bg-[#F4F1E9] border-[#DED9CC] text-[#848C88] cursor-not-allowed'
                        : active
                          ? 'bg-[#0F3D34] border-[#0F3D34] text-white cursor-pointer'
                          : passed
                            ? 'bg-[#E7F0ED] border-[#0F3D34]/40 text-[#0F3D34] cursor-pointer'
                            : 'bg-white border-[#DED9CC] text-[#1A211F] hover:border-[#0F3D34] cursor-pointer'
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
            <div className="bg-[#FAF9F5] border border-[#DED9CC] rounded-2xl p-5 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-bold text-[#0F3D34] text-lg">
                  قانون {activeRule.id}{' '}
                  <span className="ltr-frac text-sm text-[#525E59]">
                    ({activeRuleIndex + 1}/{babRules.length})
                  </span>
                </span>
                <span
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl border font-bold text-sm leading-[2] ${badge.box}`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${badge.dot}`} />
                  <span>{activeRule.rulingLabel}</span>
                </span>
              </div>

              <div className="flex flex-wrap items-start justify-between gap-3">
                <p className="text-[#1A211F] dark:text-[#F0ECE1] font-bold leading-[2.3] text-[20px] flex-1 min-w-[220px]">
                  {activeRule.ruleText}
                </p>
                <button
                  type="button"
                  onClick={() => speakUrdu(`قانون ${activeRule.id}. ${activeRule.ruleText}`)}
                  className="touch-btn inline-flex items-center gap-2 px-3.5 py-2 bg-[#0F3D34] hover:bg-[#175246] text-white text-xs sm:text-sm font-bold rounded-xl cursor-pointer shrink-0"
                >
                  <Volume2 className="w-4 h-4 shrink-0" />
                  <span>قاعدہ سنیں</span>
                </button>
              </div>

              {/* Arabic Example */}
              <div className="bg-white border border-[#DED9CC] rounded-xl px-5 py-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="text-sm text-[#525E59]">مثال:</p>
                  <p className="font-arabic text-[26px] leading-[2.2] text-[#0F3D34]">
                    {activeRule.example}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => speakArabic(activeRule.example.replace(/[←،/]/g, ' '))}
                  className="touch-btn inline-flex items-center gap-2 px-4 py-2 bg-[#E7F0ED] hover:bg-[#d8e7e2] text-[#0F3D34] font-bold rounded-xl cursor-pointer"
                >
                  <Volume2 className="w-5 h-5 shrink-0" />
                  <span>سنیں</span>
                </button>
              </div>

              {/* Short Practice */}
              <div className="bg-white border border-[#DED9CC] rounded-xl p-4 sm:p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-[#0F3D34] inline-flex items-center gap-2">
                    <FileText className="w-4 h-4 shrink-0" />
                    <span>چھوٹی مشق</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setShowPracticeHint((v) => !v)}
                    className="touch-btn px-3 text-sm font-bold text-[#0F3D34] hover:underline cursor-pointer"
                  >
                    {showPracticeHint ? 'جواب / اشارہ چھپائیں' : 'جواب / اشارہ دیکھیں'}
                  </button>
                </div>
                <p className="text-[#1A211F] leading-[2.1]">{activeRule.practicePrompt}</p>
                <textarea
                  value={practiceText}
                  onChange={(e) => setPracticeText(e.target.value)}
                  rows={2}
                  placeholder="اپنی مشق یہاں لکھیں..."
                  className="w-full px-4 py-3 bg-[#F6F4EE] border border-[#DED9CC] rounded-xl focus:bg-white focus:outline-none focus:border-[#0F3D34] text-[#1A211F] leading-[2]"
                />
                {showPracticeHint && (
                  <div className="bg-[#E7F0ED] border border-[#0F3D34]/25 rounded-xl p-4 text-[#0F3D34] leading-[2.1]">
                    <strong>رہنمائی: </strong>
                    {activeRule.practiceHint}
                  </div>
                )}
              </div>

              {/* Single-Rule Mini Quiz */}
              <div className="bg-white border border-[#0F3D34]/25 rounded-xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-[#0F3D34]">
                    اس قانون کا چھوٹا امتحان (پاس کریں تاکہ اگلا قانون کھلے)
                  </p>
                  {ruleQuizPassed && (
                    <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0F3D34]">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>پاس</span>
                    </span>
                  )}
                </div>

                <p className="font-bold text-[#1A211F] leading-[2.1]">
                  {activeRule.quiz.question}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeRule.quiz.options.map((opt, optIdx) => {
                    const locked = selectedRuleOpt !== null;
                    const picked = selectedRuleOpt === optIdx;
                    const isCorrect = optIdx === activeRule.quiz.correctIndex;
                    let cls =
                      'bg-[#F6F4EE] border-[#DED9CC] text-[#1A211F] hover:border-[#0F3D34]';
                    if (locked) {
                      if (isCorrect) {
                        cls = 'bg-[#E7F0ED] border-[#0F3D34] text-[#0F3D34] font-bold';
                      } else if (picked && !isCorrect) {
                        cls = 'bg-[#FAF0F0] border-[#9A3434] text-[#9A3434] font-bold';
                      } else {
                        cls = 'bg-[#F4F3EF] border-[#E3DFD4] text-[#7D8582] opacity-75';
                      }
                    }

                    return (
                      <button
                        key={optIdx}
                        type="button"
                        disabled={locked}
                        onClick={() => handlePickRuleOption(optIdx)}
                        className={`touch-btn px-4 py-3 rounded-xl border text-start flex items-center justify-between gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed ${cls}`}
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
                    className={`rounded-xl p-4 border space-y-2 ${
                      ruleOptCorrect
                        ? 'bg-[#E7F0ED] border-[#0F3D34]/30 text-[#0F3D34]'
                        : 'bg-[#FAF0F0] border-[#9A3434]/30 text-[#9A3434]'
                    }`}
                  >
                    <p className="font-bold">
                      {ruleOptCorrect
                        ? 'درست جواب! ماشاءاللہ، اگلا قانون کھل گیا ہے۔'
                        : 'یہ جواب درست نہیں ہے۔ وضاحت پڑھ کر دوبارہ کوشش کریں۔'}
                    </p>
                    <p className="text-[#1A211F] leading-[2.1]">
                      <strong>وضاحت:</strong> {activeRule.quiz.explanation}
                    </p>
                    {!ruleOptCorrect && (
                      <button
                        type="button"
                        onClick={() => setSelectedRuleOpt(null)}
                        className="touch-btn inline-flex items-center gap-2 px-5 py-2.5 bg-[#9A3434] hover:bg-[#7F2424] text-white font-bold rounded-xl cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4 shrink-0" />
                        <span>دوبارہ کوشش کریں</span>
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Prev / Next Rule Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#DED9CC]">
                <button
                  type="button"
                  disabled={activeRuleIndex <= 0}
                  onClick={() => {
                    const prev = babRules[activeRuleIndex - 1];
                    if (prev) handleSelectRule(prev.id, activeRuleIndex - 1);
                  }}
                  className="touch-btn inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-[#DED9CC] hover:border-[#0F3D34] text-[#1A211F] font-bold rounded-xl disabled:opacity-40 cursor-pointer"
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
                    className="touch-btn inline-flex items-center gap-2 px-6 py-2.5 bg-[#0F3D34] hover:bg-[#175246] text-white font-bold rounded-xl disabled:opacity-45 cursor-pointer"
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
                    className="touch-btn inline-flex items-center gap-2 px-6 py-2.5 bg-[#5B2333] hover:bg-[#712D41] text-white font-bold rounded-xl disabled:opacity-45 cursor-pointer"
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
            <div className="bg-[#FAF2F3] border border-[#5B2333]/25 rounded-xl p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="font-bold text-[#5B2333] text-lg">
                  باب {activeBab.id} کا مشترکہ امتحان — مثالوں کے ساتھ
                </p>
                <p className="text-[#3A2B30] text-sm">
                  کامیابی کے لیے کم از کم{' '}
                  <strong className="ltr-frac">
                    {combinedRequired}/{combinedQuestions.length} (90%)
                  </strong>{' '}
                  درست جوابات ضروری ہیں۔ ایک بار جواب منتخب ہونے کے بعد بدلا نہیں جا سکتا۔
                </p>
              </div>
              <span className="font-bold text-[#5B2333] ltr-frac">
                {combinedAnsweredCount}/{combinedQuestions.length}
              </span>
            </div>

            {babTestResult && (
              <div
                className={`rounded-2xl p-5 border space-y-3 ${
                  babTestResult.passed
                    ? 'bg-[#E7F0ED] border-[#0F3D34]/35 text-[#0F3D34]'
                    : 'bg-[#FAF0F0] border-[#9A3434]/35 text-[#9A3434]'
                }`}
              >
                <p className="font-editorial text-2xl font-bold">
                  نتیجہ:{' '}
                  <span className="ltr-frac">
                    {babTestResult.score}/{babTestResult.total} ({babTestResult.percent}%)
                  </span>
                </p>
                <p className="text-[#1A211F] leading-[2.1]">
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
                      className="touch-btn inline-flex items-center gap-2 px-6 py-2.5 bg-[#0F3D34] hover:bg-[#175246] text-white font-bold rounded-xl cursor-pointer"
                    >
                      <span>باب {activeBab.id + 1} شروع کریں</span>
                      <ArrowLeft className="w-4 h-4 shrink-0" />
                    </button>
                  )}
                  {babTestResult.passed && activeBab.id === QAWANIN_ABWAB.length && (
                    <button
                      type="button"
                      onClick={onOpenLevel5}
                      className="touch-btn inline-flex items-center gap-2 px-6 py-2.5 bg-[#0F3D34] hover:bg-[#175246] text-white font-bold rounded-xl cursor-pointer"
                    >
                      <span>درجہ 5: تعلیلات کھولیں</span>
                      <ArrowLeft className="w-4 h-4 shrink-0" />
                    </button>
                  )}
                  {!babTestResult.passed && (
                    <button
                      type="button"
                      onClick={resetBabTestState}
                      className="touch-btn inline-flex items-center gap-2 px-5 py-2.5 bg-[#9A3434] hover:bg-[#7F2424] text-white font-bold rounded-xl cursor-pointer"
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
                    className="bg-[#FAF9F5] border border-[#DED9CC] rounded-xl p-4 sm:p-5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-[#0F3D34]">
                        سوال {qIdx + 1}{' '}
                        <span className="ltr-frac text-sm text-[#525E59]">
                          ({qIdx + 1}/{combinedQuestions.length})
                        </span>
                      </span>
                      {babTestSubmitted && (
                        <span className="font-arabic text-xl text-[#0F3D34]">{q.example}</span>
                      )}
                    </div>
                    <p className="font-bold text-[#1A211F] leading-[2.1]">{q.question}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {q.options.map((opt, optIdx) => {
                        const chosen = picked === optIdx;
                        const isCorrect = optIdx === q.correctIndex;
                        let cls =
                          'bg-white border-[#DED9CC] text-[#1A211F] hover:border-[#0F3D34]';
                        if (babTestSubmitted) {
                          if (isCorrect) {
                            cls = 'bg-[#E7F0ED] border-[#0F3D34] text-[#0F3D34] font-bold';
                          } else if (chosen && !isCorrect) {
                            cls = 'bg-[#FAF0F0] border-[#9A3434] text-[#9A3434] font-bold';
                          } else {
                            cls = 'bg-[#F4F3EF] border-[#E3DFD4] text-[#7D8582] opacity-75';
                          }
                        } else if (chosen) {
                          cls = 'bg-[#0F3D34] border-[#0F3D34] text-white font-bold';
                        } else if (isLocked) {
                          cls = 'bg-[#F4F3EF] border-[#E3DFD4] text-[#7D8582] opacity-75';
                        }

                        return (
                          <button
                            key={optIdx}
                            type="button"
                            disabled={isLocked}
                            onClick={() => handlePickCombinedOption(q.ruleId, optIdx)}
                            className={`touch-btn px-4 py-2.5 rounded-xl border text-start flex items-center justify-between gap-2 cursor-pointer disabled:cursor-not-allowed ${cls}`}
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
                      <p className="text-sm text-[#525E59] pt-2 border-t border-[#DED9CC] leading-[2]">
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
                  className="touch-btn px-5 py-2.5 bg-white border border-[#DED9CC] hover:border-[#0F3D34] text-[#1A211F] font-bold rounded-xl cursor-pointer"
                >
                  قوانین پر واپس جائیں
                </button>
                <button
                  type="button"
                  onClick={() => void handleSubmitBabTest()}
                  className="touch-btn px-7 py-3 bg-[#5B2333] hover:bg-[#712D41] text-white font-bold rounded-xl cursor-pointer shadow-xs"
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
            <div className="bg-[#EEF3FA] border border-[#1E3A5F]/30 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="font-bold text-[#1E3A5F] inline-flex items-center gap-2">
                  <Eye className="w-5 h-5 shrink-0" />
                  <span>استاد کا جائزہ</span>
                </p>
                <p className="text-sm text-[#394B61] leading-[2.2]">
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
                  className="min-h-[46px] px-4 py-2 rounded-xl border border-[#1E3A5F]/35 bg-white text-[#1E3A5F] font-bold text-sm"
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
                  className="border border-[#DED9CC] rounded-2xl overflow-hidden bg-[#FAF9F5]"
                >
                  <div className="bg-[#0F3D34] text-white px-5 py-4 flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-editorial text-[20px] sm:text-[22px] font-bold">
                      {bab.title}
                    </h4>
                    <span className="text-sm text-white/90">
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
                          className="bg-white border border-[#DED9CC] rounded-2xl p-4 sm:p-5 space-y-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-[#0F3D34]">
                              <span>قانون {toUrduDigits(rule.id)}</span>
                              <span aria-hidden="true" className="text-[#DED9CC]">·</span>
                              <span className="text-[#525E59]">{bab.shortTitle}</span>
                            </div>
                            <span
                              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border font-bold text-xs leading-[2] ${rBadge.box}`}
                            >
                              <span className={`w-2 h-2 rounded-full shrink-0 ${rBadge.dot}`} />
                              <span>{rule.rulingLabel}</span>
                            </span>
                          </div>

                          <p className="font-bold text-[#1A211F] leading-[2.25] text-[17px] sm:text-[18px]">
                            {rule.ruleText}
                          </p>

                          <div className="bg-[#FAF9F5] border border-[#E6E0D3] rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                            <p dir="rtl" lang="ar" className="font-arabic text-[22px] sm:text-[24px] leading-[2.2] text-[#0F3D34]">
                              {rule.example}
                            </p>
                            <button
                              type="button"
                              onClick={() => speakArabic(rule.example.replace(/[←،/]/g, ' '))}
                              className="touch-btn inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#E7F0ED] text-[#0F3D34] text-xs font-bold rounded-xl cursor-pointer"
                            >
                              <Volume2 className="w-4 h-4 shrink-0" />
                              <span>سنیں</span>
                            </button>
                          </div>

                          {/* Practice + Correct Guidance */}
                          <div className="bg-[#F6F4EE] border border-[#DED9CC] rounded-xl p-3.5 space-y-1 text-sm leading-[2.2]">
                            <p className="font-bold text-[#0F3D34]">مشق: <span className="font-normal text-[#1A211F]">{rule.practicePrompt}</span></p>
                            <p className="text-[#145333]"><strong>درست جواب / رہنمائی:</strong> {rule.practiceHint}</p>
                          </div>

                          {/* Single-Rule Quiz + Correct Answer */}
                          <div className="bg-[#FAFBFD] border border-[#C9D6E6] rounded-xl p-3.5 space-y-2 text-sm leading-[2.2]">
                            <p className="font-bold text-[#1E3A5F]">چھوٹا امتحان: <span className="font-normal text-[#1A211F]">{rule.quiz.question}</span></p>
                            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                              {rule.quiz.options.map((opt, oIdx) => {
                                const isAns = oIdx === rule.quiz.correctIndex;
                                return (
                                  <li
                                    key={oIdx}
                                    className={`px-3 py-1.5 rounded-lg border leading-[2.1] flex items-center justify-between gap-2 ${
                                      isAns
                                        ? 'bg-[#E7F0ED] border-[#0F3D34] text-[#0F3D34] font-bold'
                                        : 'bg-white border-[#DED9CC] text-[#525E59]'
                                    }`}
                                  >
                                    <span>{opt}</span>
                                    {isAns && <CheckCircle2 className="w-4 h-4 shrink-0" />}
                                  </li>
                                );
                              })}
                            </ul>
                            <p className="text-[#343E3B]"><strong>وضاحت:</strong> {rule.quiz.explanation}</p>
                          </div>
                        </div>
                      );
                    })}

                    {/* Combined Test for this Bab with Correct Answers */}
                    <div className="bg-[#FAF2F3] border border-[#5B2333]/30 rounded-2xl p-4 sm:p-5 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h5 className="font-editorial text-[19px] font-bold text-[#5B2333]">
                          باب {toUrduDigits(bab.id)} کا مشترکہ ٹیسٹ — درست جوابات ({toUrduDigits(babTest.length)} سوالات)
                        </h5>
                        <span className="text-xs sm:text-sm font-bold text-[#5B2333]">
                          پاسنگ حد: {formatUrduPercent(90)}
                        </span>
                      </div>

                      <div className="space-y-3">
                        {babTest.map((tq, idx) => (
                          <div key={tq.ruleId} className="bg-white border border-[#E6CFD5] rounded-xl p-3.5 space-y-2 text-sm leading-[2.2]">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold text-[#5B2333]">
                                سوال {toUrduDigits(idx + 1)} (قانون {toUrduDigits(tq.ruleId)})
                              </span>
                              <span dir="rtl" lang="ar" className="font-arabic text-lg text-[#0F3D34]">
                                {tq.example}
                              </span>
                            </div>
                            <p className="font-bold text-[#1A211F]">{tq.question}</p>
                            <p className="text-[#0F3D34] bg-[#E7F0ED] border border-[#0F3D34]/25 rounded-lg px-3 py-1.5 font-bold inline-flex items-center gap-1.5">
                              <CheckCircle2 className="w-4 h-4 shrink-0" />
                              <span>درست جواب: {tq.options[tq.correctIndex]}</span>
                            </p>
                            <p className="text-[#525E59]"><strong>وضاحت:</strong> {tq.explanation}</p>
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
