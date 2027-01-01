import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { SAFE_DAILY_QUIZ_BANK } from '../lib/dailyQuestions';
import { toUrduDigits } from '../lib/numerals';
import { speakArabic } from '../lib/speech';
import { addMistake } from '../lib/mistakeNotebook';

import {
  QUIZ_COINS_KEY_PREFIX,
  applyQuizCoinDelta,
  loadQuizWallet,
  saveQuizWallet,
  type QuizWalletState,
} from '../lib/quizWallet';

export { QUIZ_COINS_KEY_PREFIX, applyQuizCoinDelta, loadQuizWallet, type QuizWalletState };

interface QuizViewProps {
  userId?: string;
}

export function QuizView({ userId }: QuizViewProps) {
  const [wallet, setWallet] = useState<QuizWalletState>(() => loadQuizWallet(userId));
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [justAwarded, setJustAwarded] = useState(false);

  const topics = useMemo(() => {
    const unique = new Set(SAFE_DAILY_QUIZ_BANK.map((q) => q.topic));
    return ['all', ...Array.from(unique)];
  }, []);

  const filteredQuestions = useMemo(() => {
    if (topicFilter === 'all') return SAFE_DAILY_QUIZ_BANK;
    return SAFE_DAILY_QUIZ_BANK.filter((q) => q.topic === topicFilter);
  }, [topicFilter]);

  const currentQ = filteredQuestions[currentIndex] ?? filteredQuestions[0];

  const handleSelectOption = (optIndex: number) => {
    if (selectedOption !== null || !currentQ) return;
    setSelectedOption(optIndex);
    const isCorrect = optIndex === currentQ.correctIndex;

    const updated: QuizWalletState = {
      coins: wallet.coins + (isCorrect ? 5 : 0),
      answeredCount: wallet.answeredCount + 1,
      correctCount: wallet.correctCount + (isCorrect ? 1 : 0),
    };
    setWallet(updated);
    saveQuizWallet(userId, updated);
    setJustAwarded(isCorrect);

    if (!isCorrect) {
      addMistake(userId, {
        id: `quiz-${currentQ.id}`,
        source: 'chapter',
        sourceTitle: `ذہنی آزمائش — ${currentQ.topic}`,
        question: currentQ.question,
        arabicPrompt: currentQ.arabic,
        yourAnswer: currentQ.options[optIndex],
        correctAnswer: currentQ.options[currentQ.correctIndex],
        explanation: currentQ.explanation,
        options: currentQ.options,
        correctOptionIndex: currentQ.correctIndex,
      });
    }
  };

  const handleNext = () => {
    setSelectedOption(null);
    setJustAwarded(false);
    setCurrentIndex((prev) => (prev + 1) % filteredQuestions.length);
  };

  const handleTopicChange = (topic: string) => {
    setTopicFilter(topic);
    setCurrentIndex(0);
    setSelectedOption(null);
    setJustAwarded(false);
  };

  const isCorrect = selectedOption !== null && selectedOption === currentQ.correctIndex;

  return (
    <div
      dir="rtl"
      className="max-w-3xl mx-auto px-3 sm:px-5 py-4 sm:py-6 pb-16 space-y-4 page-enter"
    >
      {/* Quiz Wallet Header */}
      <section className="maktab-card-gold p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-[19px] sm:text-[23px] font-bold text-[#0B3D2E] dark:text-[#F2D58C] py-0">
            ذہنی آزمائش
          </h1>
          <p className="text-xs text-[#52615B] dark:text-[#B5C4BE]">
            ہر درست سوال کے جواب پر 5 کوائن اس ذہنی آزمائش فولڈر میں جمع ہوتے ہیں اور فوراً درست یا غلط کا پتہ چلتا ہے۔
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-2xl bg-[#FBF3E0] dark:bg-[#332712] border border-[#C9A227]/60 flex items-center gap-2">
            <Coins className="w-5 h-5 text-[#9A711D] dark:text-[#F2D58C]" />
            <div className="leading-tight">
              <p className="text-[10px] font-bold text-[#7A5917] dark:text-[#E5BC5E]">
                کوائن
              </p>
              <p className="text-base font-bold text-[#0B3D2E] dark:text-[#FFF2C8]">
                {toUrduDigits(wallet.coins)}
              </p>
            </div>
          </div>

          <div className="px-3 py-2 rounded-2xl bg-[#E8F2EE] dark:bg-[#193B33] border border-[#0B3D2E]/15 dark:border-[#243B35] text-center leading-tight">
            <p className="text-[10px] font-bold text-[#52615B] dark:text-[#A9DFCE]">درست</p>
            <p className="text-sm font-bold text-[#0B3D2E] dark:text-[#F2D58C]">
              {toUrduDigits(wallet.correctCount)}/{toUrduDigits(wallet.answeredCount)}
            </p>
          </div>
        </div>
      </section>

      {/* Topic Filter Pills */}
      <div className="flex flex-wrap gap-1.5">
        {topics.map((tp) => (
          <button
            key={tp}
            type="button"
            onClick={() => handleTopicChange(tp)}
            className={`px-3 py-1 rounded-xl text-[11px] font-bold border cursor-pointer transition-colors ${
              topicFilter === tp
                ? 'bg-[#0B3D2E] text-white border-[#0B3D2E]'
                : 'bg-[#FFFDF8] dark:bg-[#13221F] text-[#52615B] dark:text-[#B5C4BE] border-[#E2DAC6] dark:border-[#243B35] hover:border-[#C9A227]'
            }`}
          >
            {tp === 'all' ? `سب (${toUrduDigits(SAFE_DAILY_QUIZ_BANK.length)})` : tp}
          </button>
        ))}
      </div>

      {/* Question Card */}
      {currentQ && (
        <section className="maktab-card p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 text-xs text-[#52615B] dark:text-[#A9B8B2] font-bold">
            <span className="text-[#9A711D] dark:text-[#E5BC5E]">{currentQ.topic}</span>
            <span>
              سوال {toUrduDigits(currentIndex + 1)} / {toUrduDigits(filteredQuestions.length)}
            </span>
          </div>

          {currentQ.arabic && (
            <div className="maktab-inset flex items-center justify-center gap-2 py-2.5">
              <p
                lang="ar"
                className="font-arabic text-[22px] sm:text-[26px] font-bold text-[#0B3D2E] dark:text-[#F2D58C]"
              >
                {currentQ.arabic}
              </p>
              <button
                type="button"
                onClick={() => speakArabic(currentQ.arabic!)}
                aria-label="سنیں"
                className="p-1.5 rounded-xl bg-[#E8F2EE] dark:bg-[#193B33] text-[#0B3D2E] dark:text-[#A9DFCE] cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
          )}

          <h2 className="font-editorial text-[16px] sm:text-[19px] font-bold text-[#16221E] dark:text-[#F0ECE1] py-0 leading-[1.95]">
            {currentQ.question}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {currentQ.options.map((opt, idx) => {
              const chosen = selectedOption === idx;
              const isRightOpt = idx === currentQ.correctIndex;
              let styleClass =
                'bg-[#FFFDF8] dark:bg-[#101D1A] border-[#E2DAC6] dark:border-[#243B35] hover:border-[#C9A227] text-[#16221E] dark:text-[#F0ECE1]';
              if (selectedOption !== null) {
                if (isRightOpt) {
                  styleClass =
                    'bg-[#E8F2EE] dark:bg-[#173B30] border-[#0B3D2E] dark:border-[#53B898] text-[#0B3D2E] dark:text-[#D5F5EA]';
                } else if (chosen && !isRightOpt) {
                  styleClass =
                    'bg-[#FAF0F0] dark:bg-[#3A1E1E] border-[#9A3434] dark:border-[#D97979] text-[#9A3434] dark:text-[#F7BABA]';
                } else {
                  styleClass =
                    'bg-[#FFFDF8]/60 dark:bg-[#101D1A]/60 border-[#E6E0D3] dark:border-[#1E302C] text-[#6B7672] opacity-75';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={selectedOption !== null}
                  onClick={() => handleSelectOption(idx)}
                  className={`touch-btn px-3.5 py-2.5 rounded-2xl border text-xs sm:text-sm font-bold text-start flex items-center justify-between gap-2 transition-colors ${
                    selectedOption === null ? 'cursor-pointer' : 'cursor-default'
                  } ${styleClass}`}
                >
                  <span>{opt}</span>
                  {selectedOption !== null && isRightOpt && (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-[#0B3D2E] dark:text-[#6EE7B7]" />
                  )}
                  {selectedOption !== null && chosen && !isRightOpt && (
                    <XCircle className="w-4 h-4 shrink-0 text-[#9A3434] dark:text-[#F87171]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Instant Right/Wrong Feedback + +5 Coins Notice */}
          {selectedOption !== null && (
            <div
              className={`rounded-2xl p-3.5 border space-y-1.5 text-xs sm:text-sm leading-[1.95] ${
                isCorrect
                  ? 'bg-[#E8F2EE] dark:bg-[#132E27] border-[#0B3D2E]/35 text-[#0B3D2E] dark:text-[#A9DFCE]'
                  : 'bg-[#FAF0F0] dark:bg-[#311A1A] border-[#9A3434]/35 text-[#9A3434] dark:text-[#F3B0B0]'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                <span>
                  {isCorrect
                    ? '✓ ما شاء اللہ! آپ کا جواب درست ہے۔'
                    : `✗ غلط جواب! درست جواب ہے: ${currentQ.options[currentQ.correctIndex]}`}
                </span>
                {justAwarded && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#C9A227] text-[#093326] text-[11px] font-bold star-pop">
                    <Coins className="w-3 h-3" />
                    +5 کوائن جمع!
                  </span>
                )}
              </div>
              <p className="text-[11.5px] sm:text-xs opacity-95">
                {currentQ.explanation}
              </p>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setCurrentIndex(0);
                setSelectedOption(null);
                setJustAwarded(false);
              }}
              className="maktab-btn-secondary touch-btn px-3.5 py-2 text-xs cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>دوبارہ شروع</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="maktab-btn-primary touch-btn px-5 py-2 text-xs sm:text-sm cursor-pointer"
            >
              {selectedOption === null ? 'اگلا سوال چھوڑیں' : 'اگلا سوال ←'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
