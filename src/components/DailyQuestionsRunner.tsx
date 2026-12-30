import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Sparkles,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import {
  DAILY_CORRECT_COINS,
  DAILY_QUESTIONS_COUNT,
  DAILY_WRONG_PENALTY,
  clearDailyDraft,
  computeDailyCoins,
  getDailyQuestionsForDate,
  getLocalDateKey,
  loadDailyDraft,
  loadLocalDailyAttempt,
  saveDailyDraft,
  saveLocalDailyAttempt,
} from '../lib/dailyQuestions';
import { submitDailyQuizAttempt } from '../lib/firestoreService';
import { addMistake } from '../lib/mistakeNotebook';
import { toUrduDigits } from '../lib/numerals';
import { speakArabic } from '../lib/speech';
import { applyQuizCoinDelta } from '../lib/quizWallet';
import type { DailyQuizAttempt, UserProfile } from '../types/sarf';

interface DailyQuestionsRunnerProps {
  user: UserProfile | null;
  compact?: boolean;
  onCompleted?: (attempt: DailyQuizAttempt) => void;
  existingAttempt?: DailyQuizAttempt | null;
}

export function DailyQuestionsRunner({
  user,
  compact = false,
  onCompleted,
  existingAttempt,
}: DailyQuestionsRunnerProps) {
  const dateKey = useMemo(() => getLocalDateKey(), []);
  const questions = useMemo(() => getDailyQuestionsForDate(), [dateKey]);

  const [completedAttempt, setCompletedAttempt] = useState<DailyQuizAttempt | null>(
    () => existingAttempt ?? loadLocalDailyAttempt(user?.uid, dateKey)
  );
  const [answers, setAnswers] = useState<Record<string, number>>(
    () => loadDailyDraft(user?.uid, dateKey).answers
  );
  const [currentIndex, setCurrentIndex] = useState<number>(
    () => loadDailyDraft(user?.uid, dateKey).currentIndex
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (existingAttempt) {
      setCompletedAttempt(existingAttempt);
    }
  }, [existingAttempt]);

  // Compute running stats from current answers
  const stats = useMemo(() => {
    let correct = 0;
    let wrong = 0;
    for (const q of questions) {
      if (answers[q.id] === undefined) continue;
      if (answers[q.id] === q.correctIndex) correct += 1;
      else wrong += 1;
    }
    return {
      answered: correct + wrong,
      correct,
      wrong,
      netCoins: computeDailyCoins(correct, wrong),
    };
  }, [answers, questions]);

  const currentQ = questions[Math.min(currentIndex, questions.length - 1)];
  const selectedForCurrent = currentQ ? answers[currentQ.id] : undefined;
  const isCurrentAnswered =
    typeof selectedForCurrent === 'number' &&
    selectedForCurrent >= 0 &&
    selectedForCurrent < (currentQ?.options.length ?? 0);
  const isCurrentCorrect = isCurrentAnswered && selectedForCurrent === currentQ.correctIndex;

  const handleSelectOption = async (optIdx: number) => {
    if (!currentQ || isCurrentAnswered || completedAttempt) return;

    const isCorrect = optIdx === currentQ.correctIndex;
    const nextAnswers = { ...answers, [currentQ.id]: optIdx };
    setAnswers(nextAnswers);

    const delta = isCorrect ? DAILY_CORRECT_COINS : -DAILY_WRONG_PENALTY;
    applyQuizCoinDelta(user?.uid, delta, isCorrect);

    if (!isCorrect) {
      addMistake(user?.uid, {
        id: `daily_${dateKey}_${currentQ.id}`,
        source: 'chapter',
        sourceTitle: `آج کے سوالات (${dateKey})`,
        question: currentQ.question,
        arabicPrompt: currentQ.arabic,
        yourAnswer: currentQ.options[optIdx],
        correctAnswer: currentQ.options[currentQ.correctIndex],
        explanation: currentQ.explanation,
        options: [...currentQ.options],
        correctOptionIndex: currentQ.correctIndex,
      });
    }

    saveDailyDraft(user?.uid, {
      dateKey,
      answers: nextAnswers,
      currentIndex,
    });
  };

  const handleNextOrFinish = async () => {
    if (!currentQ || !isCurrentAnswered) return;

    if (currentIndex < questions.length - 1) {
      const nextIdx = currentIndex + 1;
      setCurrentIndex(nextIdx);
      saveDailyDraft(user?.uid, {
        dateKey,
        answers,
        currentIndex: nextIdx,
      });
      return;
    }

    // All 5 answered -> finalize attempt
    let correctCount = 0;
    let wrongCount = 0;
    for (const q of questions) {
      if (answers[q.id] === q.correctIndex) correctCount += 1;
      else wrongCount += 1;
    }
    const coinsEarned = computeDailyCoins(correctCount, wrongCount);
    const questionIds = questions.map((q) => q.id);

    const localRecord: DailyQuizAttempt = {
      id: `${user?.uid || 'guest'}__${dateKey}`,
      studentId: user?.uid || 'guest',
      studentName: user?.displayName || 'طالب علم',
      dateKey,
      correctCount,
      wrongCount,
      coinsEarned,
      questionIds,
    };

    setSaving(true);
    try {
      let finalRecord = localRecord;
      if (user) {
        try {
          finalRecord = await submitDailyQuizAttempt({
            studentId: user.uid,
            studentName: user.displayName || user.username || 'طالب علم',
            dateKey,
            correctCount,
            wrongCount,
            questionIds,
          });
        } catch {
          // If already saved earlier on another device or offline, keep local record
          finalRecord = localRecord;
        }
      }
      saveLocalDailyAttempt(user?.uid, finalRecord);
      clearDailyDraft(user?.uid, dateKey);
      setCompletedAttempt(finalRecord);
      onCompleted?.(finalRecord);
    } finally {
      setSaving(false);
    }
  };

  // Completed Summary Card
  if (completedAttempt) {
    const netPositive = completedAttempt.coinsEarned >= 0;
    return (
      <div className="bg-gradient-to-br from-[#0B352D] via-[#0F3D34] to-[#194A3E] text-white rounded-2xl p-5 sm:p-7 border-2 border-[#D4AF5A]/80 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-full gold-seal-3d flex items-center justify-center text-[#0B2822] shadow-lg">
          <Trophy className="w-7 h-7" strokeWidth={1.8} />
        </div>

        <div className="space-y-1">
          <p className="text-xs font-bold text-[#F5E0A3]">
            ما شاء اللہ! آج کے 5 سوالات مکمل ہو گئے
          </p>
          <h3 className="font-editorial text-2xl sm:text-3xl font-bold text-[#FFF4CE]">
            آج کا نتیجہ
          </h3>
        </div>

        <div className="grid grid-cols-3 gap-2.5 max-w-md mx-auto">
          <div className="bg-white/10 border border-white/15 rounded-xl p-3">
            <p className="text-[11px] text-[#C7DDD6]">درست</p>
            <p className="text-xl font-bold text-[#A9DFCE] tabular-nums">
              {toUrduDigits(completedAttempt.correctCount)}
            </p>
          </div>
          <div className="bg-white/10 border border-white/15 rounded-xl p-3">
            <p className="text-[11px] text-[#C7DDD6]">غلط</p>
            <p className="text-xl font-bold text-[#F6B4B4] tabular-nums">
              {toUrduDigits(completedAttempt.wrongCount)}
            </p>
          </div>
          <div className="bg-[#D4AF5A]/20 border border-[#F2D58C]/40 rounded-xl p-3">
            <p className="text-[11px] text-[#F5E0A3]">کوائن</p>
            <p className="text-xl font-bold text-[#FFF4CE] tabular-nums" dir="ltr">
              {netPositive ? `+${completedAttempt.coinsEarned}` : completedAttempt.coinsEarned}
            </p>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-[#EAF2EF] leading-[2] max-w-md mx-auto">
          کل نئے 5 سوالات ان شاء اللہ پھر ملیں گے۔ ہر ہفتے انہی جمع شدہ کوائن کی بنیاد پر ڈیویلپر کی جانب سے <strong>نمایاں طالب علم</strong> کا انتخاب کیا جاتا ہے۔
        </p>
      </div>
    );
  }

  return (
    <div className={compact ? 'space-y-3.5' : 'space-y-4'}>
      {/* Progress & Live Coin Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#FAF8F2] dark:bg-[#0D1816] border border-[#E5DEC9] dark:border-[#243B35] rounded-xl px-3.5 py-2.5 text-xs">
        <div className="flex items-center gap-2 font-bold text-[#0F3D34] dark:text-[#A9DFCE]">
          <Sparkles className="w-3.5 h-3.5 text-[#A67C2E] dark:text-[#F2D58C]" />
          <span>
            سوال {toUrduDigits(currentIndex + 1)} از {toUrduDigits(DAILY_QUESTIONS_COUNT)}
          </span>
        </div>

        <div className="flex items-center gap-3 font-bold">
          <span className="text-[#0F3D34] dark:text-[#9CE0C9] text-[11px]">
            درست: +{DAILY_CORRECT_COINS}
          </span>
          <span className="text-[#9A3434] dark:text-[#F09A9A] text-[11px]">
            غلط: -{DAILY_WRONG_PENALTY}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#FEF3C7] dark:bg-[#3A280A] text-[#92400E] dark:text-[#FCD34D] tabular-nums" dir="ltr">
            <Coins className="w-3 h-3" />
            {stats.netCoins >= 0 ? `+${stats.netCoins}` : stats.netCoins}
          </span>
        </div>
      </div>

      {/* Step dots */}
      <div className="flex items-center justify-center gap-1.5">
        {questions.map((q, idx) => {
          const ans = answers[q.id];
          const done = ans !== undefined;
          const ok = done && ans === q.correctIndex;
          return (
            <span
              key={q.id}
              className={`h-1.5 rounded-full transition-all ${
                idx === currentIndex
                  ? 'w-7 bg-[#0F3D34] dark:bg-[#E5BC5E]'
                  : done
                    ? ok
                      ? 'w-3.5 bg-[#15803D]'
                      : 'w-3.5 bg-[#B91C1C]'
                    : 'w-2.5 bg-[#D4CFC2] dark:bg-[#2F4741]'
              }`}
            />
          );
        })}
      </div>

      {/* Question Body */}
      <div className="bg-white dark:bg-[#13221F] border border-[#DED9CC] dark:border-[#243B35] rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="space-y-2">
          <p className="text-[11px] font-bold text-[#A67C2E] dark:text-[#E5BC5E]">
            موضوع: {currentQ.topic}
          </p>

          {currentQ.arabic && (
            <div className="flex items-center justify-center gap-2 bg-[#FAF8F2] dark:bg-[#0D1816] border border-[#E5DEC9] dark:border-[#243B35] rounded-xl py-2.5 px-3">
              <span
                dir="rtl"
                lang="ar"
                className="font-arabic text-2xl sm:text-3xl font-bold text-[#0F3D34] dark:text-[#F2D58C]"
              >
                {currentQ.arabic}
              </span>
              <button
                type="button"
                onClick={() => speakArabic(currentQ.arabic!)}
                aria-label="عربی آواز سنیں"
                className="p-1.5 rounded-lg bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#A9DFCE] hover:opacity-85 cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
          )}

          <p className="font-editorial text-[16px] sm:text-[19px] font-bold text-[#1A211F] dark:text-[#F0ECE1] leading-[1.9]">
            {currentQ.question}
          </p>
        </div>

        {/* 4 Options */}
        <div className="grid grid-cols-1 gap-2">
          {currentQ.options.map((opt, idx) => {
            const isPicked = selectedForCurrent === idx;
            const isRight = idx === currentQ.correctIndex;

            let cls =
              'bg-[#FAF8F2] dark:bg-[#0E1A18] border-[#DED9CC] dark:border-[#243B35] text-[#1A211F] dark:text-[#E5E2D8] hover:border-[#0F3D34] dark:hover:border-[#E5BC5E]';
            if (isCurrentAnswered) {
              if (isRight) {
                cls =
                  'bg-[#E7F5EE] dark:bg-[#12382B] border-[#15803D] text-[#0F3D34] dark:text-[#9CE0C9]';
              } else if (isPicked && !isRight) {
                cls =
                  'bg-[#FAF0F0] dark:bg-[#3A1E1E] border-[#9A3434] text-[#9A3434] dark:text-[#F6B4B4]';
              } else {
                cls =
                  'bg-[#FAF8F2]/60 dark:bg-[#0E1A18]/60 border-[#E5DEC9] dark:border-[#1E332E] text-[#7A8480] opacity-75';
              }
            }

            return (
              <button
                key={idx}
                type="button"
                disabled={isCurrentAnswered}
                onClick={() => handleSelectOption(idx)}
                className={`w-full text-start px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold transition-all flex items-center justify-between gap-2 ${cls} ${
                  !isCurrentAnswered ? 'cursor-pointer active:scale-[0.99]' : 'cursor-default'
                }`}
              >
                <span className="leading-[1.85]">{opt}</span>
                {isCurrentAnswered && isRight && (
                  <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
                )}
                {isCurrentAnswered && isPicked && !isRight && (
                  <XCircle className="w-4 h-4 text-[#9A3434] shrink-0" />
                )}
              </button>
            );
          })}
        </div>

        {/* Instant Feedback & Explanation */}
        {isCurrentAnswered && (
          <div
            className={`p-3.5 rounded-xl border text-xs sm:text-sm space-y-1.5 ${
              isCurrentCorrect
                ? 'bg-[#E7F5EE] dark:bg-[#12382B] border-[#15803D]/35 text-[#0F3D34] dark:text-[#A9DFCE]'
                : 'bg-[#FAF0F0] dark:bg-[#3A1E1E] border-[#9A3434]/35 text-[#9A3434] dark:text-[#F6B4B4]'
            }`}
          >
            <p className="font-bold">
              {isCurrentCorrect
                ? `ما شاء اللہ! درست جواب (+${DAILY_CORRECT_COINS} کوائن)`
                : `غلط جواب (-${DAILY_WRONG_PENALTY} کوائن) — درست جواب اوپر سبز رنگ میں ہے۔`}
            </p>
            <p className="text-[#2A3330] dark:text-[#E5E2D8] leading-[1.9]">
              {currentQ.explanation}
            </p>
          </div>
        )}

        {/* Next / Finish Button */}
        {isCurrentAnswered && (
          <div className="flex justify-end pt-1">
            <button
              type="button"
              disabled={saving}
              onClick={handleNextOrFinish}
              className="touch-btn px-6 py-2.5 rounded-xl bg-[#0F3D34] hover:bg-[#175246] disabled:opacity-50 text-white text-xs sm:text-sm font-bold cursor-pointer transition-colors"
            >
              {currentIndex < questions.length - 1
                ? 'اگلا سوال ←'
                : saving
                  ? 'نتیجہ محفوظ ہو رہا ہے...'
                  : 'نتیجہ دیکھیں'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
