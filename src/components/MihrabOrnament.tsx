interface MihrabCrownProps {
  variant?: 'teal' | 'ivory';
}

/**
 * Purely decorative pointed Islamic mihrab arch header cap + layered copper-gold double outline.
 * Scales cleanly across mobile and desktop viewports with zero distortion on the central apex ornament.
 */
export function MihrabArchCrown({ variant = 'teal' }: MihrabCrownProps) {
  const isTeal = variant === 'teal';
  const strokeOuter = isTeal ? '#D4AF37' : '#B08D57';
  const strokeInner = isTeal ? '#F3D785' : '#C9A227';

  return (
    <div
      aria-hidden="true"
      className="relative w-full h-9 sm:h-12 pointer-events-none select-none overflow-hidden"
    >
      {/* Stretched subtle pointed ogee arch ribs */}
      <svg
        viewBox="0 0 600 56"
        preserveAspectRatio="none"
        className="w-full h-full block"
      >
        <path
          d="M0 54 C 130 52, 235 30, 300 6 C 365 30, 470 52, 600 54"
          fill="none"
          stroke={strokeOuter}
          strokeOpacity={isTeal ? '0.68' : '0.72'}
          strokeWidth="1.6"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M24 54 C 145 50, 240 34, 300 13 C 360 34, 455 50, 576 54"
          fill="none"
          stroke={strokeInner}
          strokeOpacity={isTeal ? '0.45' : '0.48'}
          strokeWidth="1.1"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M72 54 C 175 49, 250 38, 300 21 C 350 38, 425 49, 528 54"
          fill="none"
          stroke={strokeOuter}
          strokeOpacity={isTeal ? '0.26' : '0.25'}
          strokeWidth="0.9"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      {/* Non-stretched centered apex ornament (8-point star + pointed teardrop) */}
      <svg
        viewBox="0 0 48 48"
        className="w-7 h-7 sm:w-8 sm:h-8 absolute top-1 left-1/2 -translate-x-1/2"
      >
        <polygon
          points="24,5 28.5,14.5 39,14.5 32,22.5 35,33 24,27.5 13,33 16,22.5 9,14.5 19.5,14.5"
          fill={isTeal ? '#0E5A4C' : '#FBF6EC'}
          stroke={strokeOuter}
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <circle cx="24" cy="20" r="2.6" fill={strokeInner} />
      </svg>
    </div>
  );
}

/**
 * Subtle CSS/SVG copper-gold geometric arch divider between major home sections.
 */
export function GeometricArchDivider() {
  return (
    <div
      aria-hidden="true"
      className="flex items-center justify-center gap-3 py-0.5 select-none pointer-events-none"
    >
      <span className="h-px flex-1 bg-gradient-to-l from-[#B08D57]/55 via-[#C9A227]/35 to-transparent" />
      <svg viewBox="0 0 44 20" className="w-9 h-4 shrink-0 text-[#B08D57] dark:text-[#C9A227]">
        <path
          d="M2 10 L14 10 L22 3 L30 10 L42 10 L30 10 L22 17 L14 10 Z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinejoin="round"
          strokeOpacity="0.8"
        />
        <circle cx="22" cy="10" r="2.3" fill="#0E5A4C" className="dark:fill-[#C9A227]" />
      </svg>
      <span className="h-px flex-1 bg-gradient-to-r from-[#B08D57]/55 via-[#C9A227]/35 to-transparent" />
    </div>
  );
}
