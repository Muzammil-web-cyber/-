import { useEffect, useRef } from 'react';
import { RefreshCw } from 'lucide-react';

const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateCaptchaCode(length = 6): string {
  let code = '';
  for (let i = 0; i < length; i++) {
    code += CHARS[Math.floor(Math.random() * CHARS.length)];
  }
  return code;
}

interface CaptchaWidgetProps {
  code: string;
  value: string;
  onChange: (val: string) => void;
  onRefresh: () => void;
  error?: string | null;
}

export function CaptchaWidget({
  code,
  value,
  onChange,
  onRefresh,
  error,
}: CaptchaWidgetProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;

    // Subtle parchment textured background
    ctx.fillStyle = '#EFECE4';
    ctx.fillRect(0, 0, w, h);

    // Subtle background diagonal lines
    for (let i = 0; i < 6; i++) {
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(15, 61, 52, 0.16)' : 'rgba(166, 124, 46, 0.22)';
      ctx.lineWidth = 1.2 + Math.random();
      ctx.beginPath();
      ctx.moveTo(Math.random() * w, Math.random() * h);
      ctx.lineTo(Math.random() * w, Math.random() * h);
      ctx.stroke();
    }

    // Subtle noise dots
    for (let i = 0; i < 45; i++) {
      ctx.fillStyle =
        i % 3 === 0 ? 'rgba(15, 61, 52, 0.25)' : 'rgba(26, 33, 31, 0.18)';
      ctx.beginPath();
      ctx.arc(Math.random() * w, Math.random() * h, 1 + Math.random() * 1.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Render each character with slight rotation & vertical jitter
    const step = (w - 28) / code.length;
    ctx.textBaseline = 'middle';
    for (let i = 0; i < code.length; i++) {
      const ch = code[i];
      ctx.save();
      const x = 18 + i * step + (Math.random() * 4 - 2);
      const y = h / 2 + (Math.random() * 10 - 5);
      const angle = (Math.random() - 0.5) * 0.42;
      ctx.translate(x, y);
      ctx.rotate(angle);
      ctx.font = `700 ${21 + Math.floor(Math.random() * 4)}px "IBM Plex Mono", monospace`;
      ctx.fillStyle = i % 2 === 0 ? '#0F3D34' : '#263834';
      ctx.fillText(ch, 0, 0);
      ctx.restore();
    }
  }, [code]);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between text-xs text-[#525E59]">
        <span>Enter CAPTCHA verification code</span>
        <span className="font-ui text-[11px] text-[#525E59]">Human Check</span>
      </div>

      <div className="flex flex-wrap sm:flex-nowrap items-center gap-3">
        <div className="flex items-center gap-2 shrink-0">
          <canvas
            ref={canvasRef}
            width={176}
            height={48}
            className="rounded-lg border border-[#DED9CC] select-none"
            aria-label="CAPTCHA verification image"
          />
          <button
            type="button"
            onClick={onRefresh}
            title="Refresh code"
            aria-label="Generate new CAPTCHA code"
            className="p-2.5 bg-[#F6F4EE] hover:bg-[#EFECE4] border border-[#DED9CC] rounded-lg text-[#0F3D34] transition-colors cursor-pointer"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        <input
          type="text"
          dir="ltr"
          value={value}
          onChange={(e) => onChange(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
          placeholder="Enter code"
          autoComplete="off"
          className={`flex-1 min-w-[120px] px-3.5 py-2.5 text-sm font-mono tracking-[0.22em] text-center border rounded-lg bg-[#F6F4EE] focus:bg-white focus:outline-none ${
            error
              ? 'border-[#9A3434] focus:border-[#9A3434]'
              : 'border-[#DED9CC] focus:border-[#0F3D34]'
          }`}
        />
      </div>

      {error && <p className="text-xs text-[#9A3434]">{error}</p>}
    </div>
  );
}
