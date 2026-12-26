let cachedArabicVoice: SpeechSynthesisVoice | null = null;
let cachedUrduVoice: SpeechSynthesisVoice | null = null;
let voicesReady = false;

function refreshVoiceCache(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const voices = window.speechSynthesis.getVoices();
    if (!voices || voices.length === 0) return;

    const pickFastest = (matchers: Array<(lang: string) => boolean>): SpeechSynthesisVoice | null => {
      for (const match of matchers) {
        const local = voices.find((v) => v.localService && match(v.lang.toLowerCase()));
        if (local) return local;
        const any = voices.find((v) => match(v.lang.toLowerCase()));
        if (any) return any;
      }
      return null;
    };

    cachedArabicVoice = pickFastest([(l) => l.startsWith('ar-sa'), (l) => l.startsWith('ar')]);
    cachedUrduVoice = pickFastest([
      (l) => l.startsWith('ur-pk'),
      (l) => l.startsWith('ur'),
      (l) => l.startsWith('hi'),
      (l) => l.startsWith('ar'),
    ]);
    voicesReady = true;
  } catch {
    // Ignore voice enumeration errors
  }
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoiceCache();
  try {
    window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoiceCache);
  } catch {
    // Ignore listener errors in restricted browsers
  }
}

function speakNow(text: string, lang: string, rate: number, isArabic: boolean): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return;
  try {
    const synth = window.speechSynthesis;
    if (!voicesReady) {
      refreshVoiceCache();
    }
    if (synth.speaking || synth.pending) {
      synth.cancel();
    }
    if (synth.paused) {
      synth.resume();
    }
    const utterance = new SpeechSynthesisUtterance(cleaned);
    utterance.lang = lang;
    utterance.rate = rate;
    utterance.pitch = 1.0;
    const voice = isArabic ? cachedArabicVoice : cachedUrduVoice;
    if (voice) {
      utterance.voice = voice;
    }
    synth.speak(utterance);
  } catch {
    // Gracefully ignore speech synthesis failures in restricted browsers
  }
}

export function speakArabic(text: string): void {
  speakNow(text, 'ar-SA', 0.92, true);
}

export function speakUrdu(text: string): void {
  speakNow(text, 'ur-PK', 1.0, false);
}

export function stopSpeech(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  try {
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      window.speechSynthesis.cancel();
    }
  } catch {
    // Ignore
  }
}

export function formatTimestampUrdu(ts?: { seconds: number; nanoseconds: number } | null): string {
  if (!ts || typeof ts.seconds !== 'number') {
    return 'ابھی';
  }
  try {
    const date = new Date(ts.seconds * 1000);
    return new Intl.DateTimeFormat('ur-PK-u-nu-latn', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return 'ابھی';
  }
}
