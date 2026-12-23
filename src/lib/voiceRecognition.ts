export interface VoiceRecognitionResult {
  transcript: string;
  alternatives: string[];
}

export interface SpeechRecognitionEventLike {
  resultIndex?: number;
  results: {
    length: number;
    [index: number]: {
      length: number;
      isFinal: boolean;
      [altIndex: number]: {
        transcript: string;
        confidence: number;
      };
    };
  };
}

export interface SpeechRecognitionErrorEventLike {
  error: string;
  message?: string;
}

export interface SpeechRecognitionInstance {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

/** Returns true only when the browser natively supports Web Speech Recognition. */
export function isVoiceRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

/** Maps Web Speech API error codes into polite Urdu messages. */
export function mapVoiceErrorUrdu(errorCode: string): string {
  switch (errorCode) {
    case 'not-allowed':
    case 'service-not-allowed':
      return 'مائیکروفون کی اجازت نہیں ملی۔ براہ کرم براؤزر کی سیٹنگ سے مائیک کی اجازت دیں، یا ٹائپ / فہرست کے ذریعے جواب دیں۔';
    case 'audio-capture':
      return 'مائیکروفون دستیاب نہیں ہے۔ براہ کرم ٹائپنگ یا فہرست کے ذریعے جواب دیں۔';
    case 'no-speech':
      return 'کوئی آواز سنائی نہیں دی۔ براہ کرم مائیک دبا کر صاف اور واضح بولیں۔';
    case 'network':
      return 'آواز کی سروس کے لیے انٹرنیٹ ضروری ہے۔ براہ کرم ٹائپنگ یا فہرست استعمال کریں۔';
    case 'aborted':
      return '';
    case 'language-not-supported':
      return 'آپ کے براؤزر میں یہ زبان سپورٹ نہیں۔ براہ کرم دوسری زبان (عربی/اردو) منتخب کریں یا ٹائپ کریں۔';
    default:
      return 'آواز شناخت نہیں ہو سکی۔ براہ کرم دوبارہ کوشش کریں یا ٹائپنگ / فہرست استعمال کریں۔';
  }
}

/** Starts a live speech recognition session (Urdu `ur-PK` or Arabic `ar-SA`). */
export function startUrduVoiceRecognition(callbacks: {
  lang?: 'ur-PK' | 'ar-SA';
  onStart?: () => void;
  onInterim?: (text: string) => void;
  onResult: (result: VoiceRecognitionResult) => void;
  onError: (urduMessage: string) => void;
  onEnd: () => void;
}): SpeechRecognitionInstance | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    callbacks.onError(
      'آپ کے براؤزر میں آواز سے لکھنے کی سہولت دستیاب نہیں۔ براہ کرم Chrome براؤزر استعمال کریں یا ٹائپنگ / فہرست سے جواب دیں۔'
    );
    callbacks.onEnd();
    return null;
  }

  const recognition = new Ctor();
  recognition.lang = callbacks.lang ?? 'ur-PK';
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.maxAlternatives = 3;

  let finalParts: string[] = [];
  let lastInterim = '';
  let emittedFinal = false;

  recognition.onstart = () => {
    callbacks.onStart?.();
  };

  recognition.onresult = (event) => {
    const results = event.results;
    if (!results || results.length === 0) return;

    const currentFinal: string[] = [];
    const currentInterim: string[] = [];
    const alternatives: string[] = [];

    for (let i = 0; i < results.length; i++) {
      const res = results[i];
      if (!res || res.length === 0) continue;
      const topText = (res[0]?.transcript ?? '').trim();
      if (!topText) continue;

      if (res.isFinal) {
        currentFinal.push(topText);
        for (let a = 0; a < res.length; a++) {
          const alt = (res[a]?.transcript ?? '').trim();
          if (alt) alternatives.push(alt);
        }
      } else {
        currentInterim.push(topText);
      }
    }

    if (currentFinal.length > 0) {
      finalParts = currentFinal;
      const transcript = currentFinal.join(' ').trim();
      if (transcript) {
        emittedFinal = true;
        callbacks.onResult({
          transcript,
          alternatives: alternatives.length > 0 ? alternatives : [transcript],
        });
      }
    } else if (currentInterim.length > 0) {
      lastInterim = currentInterim.join(' ').trim();
      if (lastInterim) {
        callbacks.onInterim?.(lastInterim);
      }
    }
  };

  recognition.onerror = (event) => {
    const msg = mapVoiceErrorUrdu(event.error);
    if (msg) callbacks.onError(msg);
  };

  recognition.onend = () => {
    // Flush last interim speech so spoken words are never lost on early stop
    if (!emittedFinal && (finalParts.length > 0 || lastInterim)) {
      const fallbackText = (finalParts.join(' ') || lastInterim).trim();
      if (fallbackText) {
        callbacks.onResult({
          transcript: fallbackText,
          alternatives: [fallbackText],
        });
      }
    }
    callbacks.onEnd();
  };

  try {
    recognition.start();
    return recognition;
  } catch {
    callbacks.onError('مائیکروفون شروع نہیں ہو سکا۔ براہ کرم ٹائپنگ یا فہرست استعمال کریں۔');
    callbacks.onEnd();
    return null;
  }
}
