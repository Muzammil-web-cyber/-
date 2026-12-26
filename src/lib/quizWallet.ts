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

export function saveQuizWallet(userId: string | undefined, wallet: QuizWalletState) {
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
