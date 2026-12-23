import { useEffect, useMemo, useRef } from 'react';

interface FlowerShowerProps {
  active: boolean;
  welcomeName?: string;
  onComplete?: () => void;
}

interface PetalSpec {
  id: number;
  left: number;
  delay: number;
  duration: number;
  size: number;
  drift: number;
  rotate: number;
  color: string;
  secondary: string;
  variant: 'rose' | 'jasmine' | 'blossom' | 'leaf' | 'marigold';
}

const PALETTE: Array<{ color: string; secondary: string; variant: PetalSpec['variant'] }> = [
  { color: '#E88FA3', secondary: '#F7CFD7', variant: 'rose' },
  { color: '#D45D79', secondary: '#F0B6C3', variant: 'rose' },
  { color: '#FFF7E8', secondary: '#E8C56E', variant: 'jasmine' },
  { color: '#F2C14E', secondary: '#FCE29F', variant: 'marigold' },
  { color: '#EBA6A9', secondary: '#FBE3E4', variant: 'blossom' },
  { color: '#F59E0B', secondary: '#FDE68A', variant: 'marigold' },
  { color: '#6AA18D', secondary: '#3E715F', variant: 'leaf' },
];

const GARLAND_COLORS = [
  { color: '#E88FA3', secondary: '#FDE8EC' },
  { color: '#F2C14E', secondary: '#FFF3C4' },
  { color: '#FFF7E8', secondary: '#E8C56E' },
  { color: '#D45D79', secondary: '#F7CFD7' },
  { color: '#EBA6A9', secondary: '#FBE3E4' },
  { color: '#6AA18D', secondary: '#3E715F' },
];

function TinyFlowerSvg({
  color,
  secondary,
  className = 'w-6 h-6',
}: {
  color: string;
  secondary: string;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 32 32" className={`${className} drop-shadow-sm`}>
      {[0, 72, 144, 216, 288].map((deg) => (
        <ellipse
          key={deg}
          cx="16"
          cy="9"
          rx="4.4"
          ry="7.2"
          fill={color}
          transform={`rotate(${deg} 16 16)`}
        />
      ))}
      <circle cx="16" cy="16" r="3.6" fill={secondary} />
    </svg>
  );
}

export function FlowerShower({ active, welcomeName, onComplete }: FlowerShowerProps) {
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const petals = useMemo<PetalSpec[]>(() => {
    const items: PetalSpec[] = [];
    for (let i = 0; i < 84; i++) {
      const style = PALETTE[i % PALETTE.length];
      const seed = Math.sin(i * 12.9898) * 43758.5453;
      const frac = seed - Math.floor(seed);
      const seed2 = Math.sin((i + 7) * 78.233) * 43758.5453;
      const frac2 = seed2 - Math.floor(seed2);
      const delay = i < 28 ? frac * 0.4 : 0.4 + frac * 2.6;
      items.push({
        id: i,
        left: (i * 1.25 + frac * 4.5) % 97,
        delay,
        duration: 3.1 + frac2 * 2.6,
        size: 16 + Math.round(frac * 15),
        drift: (frac2 - 0.5) * 140,
        rotate: Math.round(frac * 360),
        color: style.color,
        secondary: style.secondary,
        variant: style.variant,
      });
    }
    return items;
  }, []);

  useEffect(() => {
    if (!active) return;
    const durationMs = welcomeName ? 9500 : 8200;
    const timer = window.setTimeout(() => {
      onCompleteRef.current?.();
    }, durationMs);
    return () => window.clearTimeout(timer);
  }, [active, welcomeName]);

  if (!active) return null;

  const trimmedName = welcomeName?.trim();

  return (
    <div
      className="fixed inset-0 z-[120] pointer-events-none overflow-hidden no-print"
      aria-hidden="true"
    >
      {petals.map((p) => (
        <span
          key={p.id}
          className="flower-petal absolute top-[-44px]"
          style={
            {
              left: `${p.left}%`,
              width: `${p.size}px`,
              height: `${p.size}px`,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.duration}s`,
              '--petal-drift': `${p.drift}px`,
              '--petal-rotate': `${p.rotate}deg`,
            } as React.CSSProperties
          }
        >
          {p.variant === 'rose' && (
            <svg viewBox="0 0 32 32" className="w-full h-full drop-shadow-sm">
              <path
                d="M16 4C22 4 28 10 26 18C24 25 18 28 16 28C14 28 8 25 6 18C4 10 10 4 16 4Z"
                fill={p.color}
              />
              <path
                d="M16 7C20 8 23 13 21 19C19 23 17 25 16 25"
                fill={p.secondary}
                opacity="0.6"
              />
            </svg>
          )}
          {p.variant === 'jasmine' && (
            <svg viewBox="0 0 32 32" className="w-full h-full drop-shadow-sm">
              {[0, 72, 144, 216, 288].map((deg) => (
                <ellipse
                  key={deg}
                  cx="16"
                  cy="9"
                  rx="4.4"
                  ry="7.5"
                  fill={p.color}
                  transform={`rotate(${deg} 16 16)`}
                />
              ))}
              <circle cx="16" cy="16" r="3.4" fill={p.secondary} />
            </svg>
          )}
          {(p.variant === 'blossom' || p.variant === 'marigold') && (
            <svg viewBox="0 0 32 32" className="w-full h-full drop-shadow-sm">
              {[0, 60, 120, 180, 240, 300].map((deg) => (
                <ellipse
                  key={deg}
                  cx="16"
                  cy="9"
                  rx="3.8"
                  ry="6.6"
                  fill={p.color}
                  transform={`rotate(${deg} 16 16)`}
                />
              ))}
              <circle cx="16" cy="16" r="3.8" fill={p.secondary} />
            </svg>
          )}
          {p.variant === 'leaf' && (
            <svg viewBox="0 0 32 32" className="w-full h-full drop-shadow-sm">
              <path d="M16 3C24 8 27 18 16 29C5 18 8 8 16 3Z" fill={p.color} />
              <path
                d="M16 5V27"
                stroke={p.secondary}
                strokeWidth="1.4"
                strokeLinecap="round"
              />
            </svg>
          )}
        </span>
      ))}

      {/* Falling flowers gather at the bottom into a blooming floral name garland */}
      {trimmedName && (
        <div className="fixed inset-x-0 bottom-5 sm:bottom-8 px-4 flex justify-center">
          <div className="floral-name-reveal relative max-w-[92vw] sm:max-w-lg rounded-3xl px-6 sm:px-9 py-4 sm:py-5 bg-[#0C2E26]/92 border-2 border-[#E5BC5E]/75 shadow-[0_18px_46px_rgba(0,0,0,0.48),0_0_32px_rgba(242,193,78,0.28)] backdrop-blur-md text-center">
            {/* Top flower garland row */}
            <div className="absolute -top-3.5 inset-x-4 flex items-center justify-around pointer-events-none">
              {GARLAND_COLORS.map((f, idx) => (
                <span
                  key={`top-${idx}`}
                  className="floral-bud-pop"
                  style={{ animationDelay: `${1.15 + idx * 0.1}s` }}
                >
                  <TinyFlowerSvg
                    color={f.color}
                    secondary={f.secondary}
                    className={idx % 2 === 0 ? 'w-6 h-6 sm:w-7 sm:h-7' : 'w-5 h-5 sm:w-6 sm:h-6'}
                  />
                </span>
              ))}
            </div>

            {/* Side accent blossoms */}
            <span
              className="floral-bud-pop absolute -start-3 top-1/2 -translate-y-1/2"
              style={{ animationDelay: '1.35s' }}
            >
              <TinyFlowerSvg color="#E88FA3" secondary="#FFF3C4" className="w-7 h-7" />
            </span>
            <span
              className="floral-bud-pop absolute -end-3 top-1/2 -translate-y-1/2"
              style={{ animationDelay: '1.45s' }}
            >
              <TinyFlowerSvg color="#F2C14E" secondary="#FFF7E8" className="w-7 h-7" />
            </span>

            <p
              dir="rtl"
              className="text-[11px] sm:text-xs font-bold text-[#F2D58C] leading-[1.8] tracking-normal"
            >
              مکتبِ صرف میں دل کی گہرائیوں سے
            </p>
            <p
              dir="rtl"
              className="mt-0.5 font-editorial text-[19px] sm:text-[24px] font-bold bg-gradient-to-l from-[#FDE68A] via-[#FFF8E7] to-[#F7CFD7] bg-clip-text text-transparent leading-[1.9] break-words drop-shadow-sm"
            >
              خوش آمدید، {trimmedName}!
            </p>

            {/* Bottom flower garland row */}
            <div className="absolute -bottom-3.5 inset-x-6 flex items-center justify-around pointer-events-none">
              {[...GARLAND_COLORS].reverse().map((f, idx) => (
                <span
                  key={`bot-${idx}`}
                  className="floral-bud-pop"
                  style={{ animationDelay: `${1.35 + idx * 0.09}s` }}
                >
                  <TinyFlowerSvg
                    color={f.color}
                    secondary={f.secondary}
                    className={idx % 2 === 1 ? 'w-6 h-6 sm:w-7 sm:h-7' : 'w-5 h-5'}
                  />
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
