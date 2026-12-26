import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import { SARF_QUIZ_BANK } from '../data/quizBank';
import { toUrduDigits } from '../lib/numerals';
import { speakArabic } from '../lib/speech';
import { addMistake } from '../lib/mistakeNotebook';

export const QUIZ_COINS_KEY_PREFIX = 'maktab_quiz_wallet_';

export interface QuizWalletState {
  coins: number;
  answeredCount: number;
  correctCount: number;
}

export function loadQuizWallet(userId?: string): QuizWalletState {
  try {
    const raw = localStorage.getItem(`${QUIZ_COINS_KEY_PREFIX}${userId || 'guest'}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<QuizWalletState>;
      return {
        coins: Number.isFinite(parsed.coins) ? Number(parsed.coins) : 0,
        answeredCount: Number.isFinite(parsed.answeredCount)
          ? Number(parsed.answeredCount)
          : 0,
        correctCount: Number.isFinite(parsed.correctCount)
          ? Number(parsed.correctCount)
          : 0,
      };
    }
  } catch {
    // ignore storage errors
  }
  return { coins: 0, answeredCount: 0, correctCount: 0 };
}

function saveQuizWallet(userId: string | undefined, wallet: QuizWalletState) {
  try {
    localStorage.setItem(
      `${QUIZ_COINS_KEY_PREFIX}${userId || 'guest'}`,
      JSON.stringify(wallet)
    );
    window.dispatchEvent(new Event('maktab-quiz-wallet-updated'));
  } catch {
    // ignore storage errors
  }
}

export function applyQuizCoinDelta(
  userId: string | undefined,
  delta: number,
  isCorrect: boolean
): QuizWalletState {
  const current = loadQuizWallet(userId);
  const next: QuizWalletState = {
    coins: Math.max(0, current.coins + delta),
    answeredCount: current.answeredCount + 1,
    correctCount: current.correctCount + (isCorrect ? 1 : 0),
  };
  saveQuizWallet(userId, next);
  return next;
}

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
    const unique = new Set(SARF_QUIZ_BANK.map((q) => q.topic));
    return ['all', ...Array.from(unique)];
  }, []);

  const filteredQuestions = useMemo(() => {
    if (topicFilter === 'all') return SARF_QUIZ_BANK;
    return SARF_QUIZ_BANK.filter((q) => q.topic === topicFilter);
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
      <section className="glass-card border border-[#D4AF5A]/60 dark:border-[#E5BC5E]/40 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-editorial text-[19px] sm:text-[23px] font-bold text-[#0F3D34] dark:text-[#F2D58C] py-0">
            ذہنی آزمائش
          </h1>
          <p className="text-xs text-[#525E59] dark:text-[#B5C4BE]">
            ہر درست سوال کے جواب پر 5 کوائن اس ذہنی آزمائش فولڈر میں جمع ہوتے ہیں اور فوراً درست یا غلط کا پتہ چلتا ہے۔
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="px-3.5 py-2 rounded-xl bg-[#FBF3E0] dark:bg-[#332712] border border-[#D4AF5A]/60 flex items-center gap-2">
            <Coins className="w-5 h-5 text-[#A67C2E] dark:text-[#F2D58C]" />
            <div className="leading-tight">
              <p className="text-[10px] font-bold text-[#7A5917] dark:text-[#E5BC5E]">
                کوائن
              </p>
              <p className="text-base font-bold text-[#0F3D34] dark:text-[#FFF2C8]">
                {toUrduDigits(wallet.coins)}
              </p>
            </div>
          </div>

          <div className="px-3 py-2 rounded-xl bg-[#E7F0ED] dark:bg-[#193B33] text-center leading-tight">
            <p className="text-[10px] font-bold text-[#525E59] dark:text-[#A9DFCE]">درست</p>
            <p className="text-sm font-bold text-[#0F3D34] dark:text-[#F2D58C]">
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
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
              topicFilter === tp
                ? 'bg-[#0F3D34] text-white border-[#0F3D34]'
                : 'bg-white dark:bg-[#13221F] text-[#525E59] dark:text-[#B5C4BE] border-[#DED9CC] dark:border-[#243B35]'
            }`}
          >
            {tp === 'all' ? `سب (${toUrduDigits(SARF_QUIZ_BANK.length)})` : tp}
          </button>
        ))}
      </div>

      {/* Question Card */}
      {currentQ && (
        <section className="glass-card border border-[#DED9CC] dark:border-[#243B35] rounded-2xl p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 text-xs text-[#525E59] dark:text-[#A9B8B2] font-bold">
            <span className="text-[#A67C2E] dark:text-[#E5BC5E]">{currentQ.topic}</span>
            <span>
              سوال {toUrduDigits(currentIndex + 1)} / {toUrduDigits(filteredQuestions.length)}
            </span>
          </div>

          {currentQ.arabic && (
            <div className="flex items-center justify-center gap-2 py-2 bg-[#FAF8F2] dark:bg-[#0D1816] border border-[#E5DEC9] dark:border-[#243B35] rounded-xl">
              <p
                lang="ar"
                className="font-arabic text-[22px] sm:text-[26px] font-bold text-[#0F3D34] dark:text-[#F2D58C]"
              >
                {currentQ.arabic}
              </p>
              <button
                type="button"
                onClick={() => speakArabic(currentQ.arabic!)}
                aria-label="سنیں"
                className="p-1.5 rounded-lg bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#A9DFCE] cursor-pointer"
              >
                <Volume2 className="w-4 h-4" />
              </button>
            </div>
          )}

          <h2 className="font-editorial text-[16px] sm:text-[19px] font-bold text-[#1A211F] dark:text-[#F0ECE1] py-0 leading-[1.95]">
            {currentQ.question}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {currentQ.options.map((opt, idx) => {
              const chosen = selectedOption === idx;
              const isRightOpt = idx === currentQ.correctIndex;
              let styleClass =
                'bg-white dark:bg-[#101D1A] border-[#DED9CC] dark:border-[#243B35] hover:border-[#0F3D34] text-[#1A211F] dark:text-[#F0ECE1]';
              if (selectedOption !== null) {
                if (isRightOpt) {
                  styleClass =
                    'bg-[#E7F0ED] dark:bg-[#173B30] border-[#0F3D34] dark:border-[#53B898] text-[#0F3D34] dark:text-[#D5F5EA]';
                } else if (chosen && !isRightOpt) {
                  styleClass =
                    'bg-[#FAF0F0] dark:bg-[#3A1E1E] border-[#9A3434] dark:border-[#D97979] text-[#9A3434] dark:text-[#F7BABA]';
                } else {
                  styleClass =
                    'bg-white/60 dark:bg-[#101D1A]/60 border-[#E6E0D3] dark:border-[#1E302C] text-[#6B7672] opacity-75';
                }
              }

              return (
                <button
                  key={idx}
                  type="button"
                  disabled={selectedOption !== null}
                  onClick={() => handleSelectOption(idx)}
                  className={`touch-btn px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-bold text-start flex items-center justify-between gap-2 transition-colors ${
                    selectedOption === null ? 'cursor-pointer' : 'cursor-default'
                  } ${styleClass}`}
                >
                  <span>{opt}</span>
                  {selectedOption !== null && isRightOpt && (
                    <CheckCircle2 className="w-4 h-4 shrink-0 text-[#0F3D34] dark:text-[#6EE7B7]" />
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
              className={`rounded-xl p-3.5 border space-y-1.5 text-xs sm:text-sm leading-[1.95] ${
                isCorrect
                  ? 'bg-[#E7F0ED] dark:bg-[#132E27] border-[#0F3D34]/35 text-[#0F3D34] dark:text-[#A9DFCE]'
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
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D4AF5A] text-[#0F3D34] text-[11px] font-bold star-pop">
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
              className="touch-btn inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#DED9CC] dark:border-[#243B35] text-xs font-bold text-[#525E59] dark:text-[#B5C4BE] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>دوبارہ شروع</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="touch-btn px-5 py-2 rounded-xl bg-[#0F3D34] hover:bg-[#175246] text-white text-xs sm:text-sm font-bold cursor-pointer"
            >
              {selectedOption === null ? 'اگلا سوال چھوڑیں' : 'اگلا سوال ←'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
