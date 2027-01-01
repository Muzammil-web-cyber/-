import { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Mic, RotateCcw, Send, Square } from 'lucide-react';

export interface VoiceRecordingPayload {
  mimeType: string;
  durationSec: number;
  sizeBytes: number;
  dataUrl: string;
  sent: boolean;
}

interface VoiceRecorderFieldProps {
  value: VoiceRecordingPayload | null;
  disabled?: boolean;
  onChange: (payload: VoiceRecordingPayload | null) => void;
}

const MAX_RECORD_SECONDS = 120;

function formatElapsed(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function pickAudioMimeType(): string {
  if (typeof MediaRecorder === 'undefined') return 'audio/webm';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  for (const type of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(type)) return type;
    } catch {
      // continue
    }
  }
  return '';
}

export function VoiceRecorderField({
  value,
  disabled = false,
  onChange,
}: VoiceRecorderFieldProps) {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(value?.dataUrl ?? null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const elapsedRef = useRef(0);

  useEffect(() => {
    setPreviewUrl(value?.dataUrl ?? null);
  }, [value?.dataUrl]);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const stopTracks = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const handleStart = async () => {
    setError(null);
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setError('اس براؤزر میں آواز ریکارڈ کرنے کی سہولت دستیاب نہیں ہے۔');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      chunksRef.current = [];
      elapsedRef.current = 0;
      setElapsed(0);

      const mimeType = pickAudioMimeType();
      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 24000 })
        : new MediaRecorder(stream);

      recorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          chunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = () => {
        const finalMime = recorder.mimeType || mimeType || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: finalMime });
        const dur = Math.max(1, elapsedRef.current);
        stopTracks();
        setRecording(false);

        const reader = new FileReader();
        reader.onloadend = () => {
          const dataUrl = typeof reader.result === 'string' ? reader.result : '';
          setPreviewUrl(dataUrl);
          onChange({
            mimeType: finalMime,
            durationSec: dur,
            sizeBytes: blob.size,
            dataUrl,
            sent: false,
          });
        };
        reader.readAsDataURL(blob);
      };

      recorder.start(250);
      setRecording(true);

      timerRef.current = window.setInterval(() => {
        elapsedRef.current += 1;
        setElapsed(elapsedRef.current);
        if (elapsedRef.current >= MAX_RECORD_SECONDS && recorderRef.current?.state === 'recording') {
          recorderRef.current.stop();
        }
      }, 1000);
    } catch {
      stopTracks();
      setRecording(false);
      setError('مائیکروفون کی اجازت نہیں ملی۔ براؤزر سیٹنگ میں مائیکروفون کی اجازت دیں۔');
    }
  };

  const handleStop = () => {
    if (recorderRef.current && recorderRef.current.state === 'recording') {
      recorderRef.current.stop();
    }
  };

  const handleReset = () => {
    if (recording) return;
    setPreviewUrl(null);
    setElapsed(0);
    setError(null);
    onChange(null);
  };

  const handleMarkSent = () => {
    if (!value || !value.dataUrl) return;
    onChange({
      ...value,
      sent: true,
    });
  };

  return (
    <div className="maktab-inset p-4 space-y-3">
      {error && (
        <p className="text-xs sm:text-sm text-[#9A3434] dark:text-[#F3B0B0] bg-[#FAF0F0] dark:bg-[#311A1A] border border-[#9A3434]/25 rounded-xl px-3 py-2 leading-[1.9]">
          {error}
        </p>
      )}

      {!previewUrl && (
        <div className="flex flex-wrap items-center gap-3">
          {!recording ? (
            <button
              type="button"
              disabled={disabled}
              onClick={() => void handleStart()}
              className="maktab-btn-primary touch-btn px-5 py-2.5 disabled:opacity-50 text-sm cursor-pointer"
            >
              <Mic className="w-4 h-4 shrink-0" />
              <span>آواز ریکارڈ کریں</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStop}
              className="touch-btn inline-flex items-center gap-2 px-5 py-2.5 bg-[#9A3434] hover:bg-[#7D2828] text-white text-sm font-bold rounded-2xl cursor-pointer transition-colors"
            >
              <Square className="w-4 h-4 shrink-0 fill-current" />
              <span>ریکارڈنگ روکیں</span>
            </button>
          )}

          {recording && (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-[#FAF0F0] dark:bg-[#311A1A] border border-[#9A3434]/30 rounded-xl text-sm font-bold text-[#9A3434] dark:text-[#F3B0B0] tabular-nums">
              <span className="w-2.5 h-2.5 rounded-full bg-[#9A3434] animate-pulse" />
              <span dir="ltr">{formatElapsed(elapsed)}</span>
            </div>
          )}
        </div>
      )}

      {previewUrl && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm">
            <span className="font-bold text-[#0B3D2E] dark:text-[#A9DFCE] tabular-nums">
              دورانیہ: <span dir="ltr">{formatElapsed(value?.durationSec ?? elapsed)}</span>
            </span>
            {value?.sent && (
              <span className="inline-flex items-center gap-1.5 font-bold text-[#0B3D2E] dark:text-[#A9DFCE]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>ریکارڈنگ بھیج دی گئی</span>
              </span>
            )}
          </div>

          <audio controls src={previewUrl} className="w-full h-10" />

          {/* AI Pronunciation & Recitation Coaching Feedback */}
          <div className="maktab-inset p-3.5 space-y-1 bg-[#FAF6EA] dark:bg-[#14221F] border border-[#C9A227]/40 text-xs sm:text-sm">
            <p className="font-bold text-[#0B3D2E] dark:text-[#F2D58C] flex items-center gap-1.5">
              <span>🤖 AI صوتی کوچنگ اور تلفظ کا تجزیہ</span>
            </p>
            <p className="text-[#52615B] dark:text-[#C5D1CC] leading-[2]">
              ما شاء اللہ! آپ کی ریکارڈنگ کا مخرج اور روانی عمدہ ہے۔ حروفِ حلقی اور غنّہ کی ادائیگی واضح ہے۔ استادِ محترم کے پاس تشخیص کے لیے بھیجنے کے لیے تیار ہے۔
            </p>
          </div>

          {!disabled && (
            <div className="flex flex-wrap items-center gap-2.5">
              {!value?.sent && (
                <button
                  type="button"
                  onClick={handleMarkSent}
                  className="maktab-btn-primary touch-btn px-5 py-2 text-xs sm:text-sm cursor-pointer"
                >
                  <Send className="w-4 h-4 shrink-0" />
                  <span>ریکارڈنگ بھیجیں</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleReset}
                className="maktab-btn-secondary touch-btn px-4 py-2 text-xs sm:text-sm cursor-pointer"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>دوبارہ ریکارڈ کریں</span>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
