export interface VoiceRecognitionResult {
  transcript: string;
  alternatives: string[];
}

export interface SpeechRecognitionEventLike {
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
      return 'مائیکروفون کی اجازت نہیں ملی۔ براہ کرم براؤزر کی سیٹنگ سے اجازت دیں، یا فہرست / ٹائپنگ کے ذریعے جواب دیں۔';
    case 'audio-capture':
      return 'مائیکروفون دستیاب نہیں ہے۔ براہ کرم فہرست یا ٹائپنگ کے ذریعے جواب دیں۔';
    case 'no-speech':
      return 'کوئی آواز سنائی نہیں دی۔ براہ کرم دوبارہ مائیک دبا کر بولیں۔';
    case 'network':
      return 'انٹرنیٹ یا آواز کی سروس میں رکاوٹ ہے۔ براہ کرم ٹائپنگ یا فہرست استعمال کریں۔';
    case 'aborted':
      return '';
    default:
      return 'آواز شناخت نہیں ہو سکی۔ براہ کرم دوبارہ کوشش کریں یا ٹائپنگ / فہرست استعمال کریں۔';
  }
}

/** Starts a single-utterance Urdu (`ur-PK`) speech recognition session. */
export function startUrduVoiceRecognition(callbacks: {
  onResult: (result: VoiceRecognitionResult) => void;
  onError: (urduMessage: string) => void;
  onEnd: () => void;
}): SpeechRecognitionInstance | null {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) return null;

  const recognition = new Ctor();
  recognition.lang = 'ur-PK';
  recognition.continuous = false; // stop automatically when student stops speaking
  recognition.interimResults = false;
  recognition.maxAlternatives = 3;

  recognition.onresult = (event) => {
    const firstResult = event.results?.[0];
    if (!firstResult || firstResult.length === 0) return;
    const transcript = (firstResult[0]?.transcript ?? '').trim();
    const alternatives: string[] = [];
    for (let i = 0; i < firstResult.length; i++) {
      const alt = (firstResult[i]?.transcript ?? '').trim();
      if (alt) alternatives.push(alt);
    }
    if (transcript) {
      callbacks.onResult({ transcript, alternatives });
    }
  };

  recognition.onerror = (event) => {
    const msg = mapVoiceErrorUrdu(event.error);
    if (msg) callbacks.onError(msg);
  };

  recognition.onend = () => {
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
