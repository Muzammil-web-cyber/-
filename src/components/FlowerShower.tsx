import { useEffect, useMemo, useRef } from 'react';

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

export function FlowerShower({ active, onComplete }: FlowerShowerProps) {
  const onCompleteRef = useRef(onComplete);
  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const petals = useMemo<PetalSpec[]>(() => {
    const items: PetalSpec[] = [];
    for (let i = 0; i < 72; i++) {
      const style = PALETTE[i % PALETTE.length];
      const seed = Math.sin(i * 12.9898) * 43758.5453;
      const frac = seed - Math.floor(seed);
      const seed2 = Math.sin((i + 7) * 78.233) * 43758.5453;
      const frac2 = seed2 - Math.floor(seed2);
      // First 24 petals drop immediately so the welcome shower feels instantaneous
      const delay = i < 24 ? frac * 0.45 : 0.45 + frac * 2.5;
      items.push({
        id: i,
        left: (i * 1.45 + frac * 5) % 97,
        delay,
        duration: 3.4 + frac2 * 2.8,
        size: 18 + Math.round(frac * 15),
        drift: (frac2 - 0.5) * 150,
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
      onCompleteRef.current?.();
    }, 8200);
    return () => window.clearTimeout(timer);
  }, [active]);

  if (!active) return null;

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
    </div>
  );
}
