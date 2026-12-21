import { useEffect, useMemo } from 'react';

interface FlowerShowerProps {
  active: boolean;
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
  variant: 'rose' | 'jasmine' | 'blossom' | 'leaf';
}

const PALETTE: Array<{ color: string; secondary: string; variant: PetalSpec['variant'] }> = [
  { color: '#E88FA3', secondary: '#F7CFD7', variant: 'rose' },
  { color: '#D45D79', secondary: '#F0B6C3', variant: 'rose' },
  { color: '#FFF7E8', secondary: '#E8C56E', variant: 'jasmine' },
  { color: '#F2C14E', secondary: '#FCE29F', variant: 'blossom' },
  { color: '#EBA6A9', secondary: '#FBE3E4', variant: 'blossom' },
  { color: '#6AA18D', secondary: '#3E715F', variant: 'leaf' },
];

export function FlowerShower({ active, onComplete }: FlowerShowerProps) {
  const petals = useMemo<PetalSpec[]>(() => {
    const items: PetalSpec[] = [];
    for (let i = 0; i < 56; i++) {
      const style = PALETTE[i % PALETTE.length];
      // Deterministic pseudo-random distribution across viewport
      const seed = Math.sin(i * 12.9898) * 43758.5453;
      const frac = seed - Math.floor(seed);
      const seed2 = Math.sin((i + 7) * 78.233) * 43758.5453;
      const frac2 = seed2 - Math.floor(seed2);
      items.push({
        id: i,
        left: (i * 1.8 + frac * 4) % 98,
        delay: frac * 2.4,
        duration: 3.6 + frac2 * 2.6,
        size: 16 + Math.round(frac * 14),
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
    const timer = window.setTimeout(() => {
      onComplete?.();
    }, 6800);
    return () => window.clearTimeout(timer);
  }, [active, onComplete]);

  if (!active) return null;

  return (
    <div
      className="fixed inset-0 z-[70] pointer-events-none overflow-hidden no-print"
      aria-hidden="true"
    >
      {petals.map((p) => (
        <span
          key={p.id}
          className="flower-petal absolute top-[-40px]"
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
            <svg viewBox="0 0 32 32" className="w-full h-full drop-shadow-xs">
              <path
                d="M16 4C22 4 28 10 26 18C24 25 18 28 16 28C14 28 8 25 6 18C4 10 10 4 16 4Z"
                fill={p.color}
              />
              <path
                d="M16 7C20 8 23 13 21 19C19 23 17 25 16 25"
                fill={p.secondary}
                opacity="0.55"
              />
            </svg>
          )}
          {p.variant === 'jasmine' && (
            <svg viewBox="0 0 32 32" className="w-full h-full drop-shadow-xs">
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
          {p.variant === 'blossom' && (
            <svg viewBox="0 0 32 32" className="w-full h-full drop-shadow-xs">
              {[0, 90, 180, 270].map((deg) => (
                <circle
                  key={deg}
                  cx="16"
                  cy="9.5"
                  r="6"
                  fill={p.color}
                  transform={`rotate(${deg} 16 16)`}
                />
              ))}
              <circle cx="16" cy="16" r="4" fill={p.secondary} />
            </svg>
          )}
          {p.variant === 'leaf' && (
            <svg viewBox="0 0 32 32" className="w-full h-full drop-shadow-xs">
              <path
                d="M16 3C24 8 27 18 16 29C5 18 8 8 16 3Z"
                fill={p.color}
              />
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
    </div>
  );
}
