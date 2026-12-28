import { useId } from 'react';

interface LogoProps {
  size?: number;
  className?: string;
  rounded?: boolean;
  title?: string;
}

export function Logo({
  size = 40,
  className = '',
  rounded = true,
  title = 'Maktab-e-Sarf',
}: LogoProps) {
  const uid = useId().replace(/:/g, '');
  const bgId = `maktab-bg-${uid}`;
  const glowId = `maktab-glow-${uid}`;
  const goldId = `maktab-gold-${uid}`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 128 128"
      width={size}
      height={size}
      role="img"
      aria-label={title}
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={bgId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#065f46" />
          <stop offset="55%" stopColor="#064e3b" />
          <stop offset="100%" stopColor="#033225" />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="22%" r="65%">
          <stop offset="0%" stopColor="#fde68a" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#064e3b" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={goldId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="48%" stopColor="#e5be53" />
          <stop offset="100%" stopColor="#b48622" />
        </linearGradient>
      </defs>

      {/* Deep emerald rounded-square badge */}
      <rect width="128" height="128" rx={rounded ? 28 : 0} fill={`url(#${bgId})`} />
      <rect width="128" height="128" rx={rounded ? 28 : 0} fill={`url(#${glowId})`} />

      {/* Subtle gold inner frame */}
      <rect
        x="6.5"
        y="6.5"
        width="115"
        height="115"
        rx={rounded ? 22 : 18}
        fill="none"
        stroke={`url(#${goldId})`}
        strokeWidth="2.4"
        strokeOpacity="0.82"
      />

      {/* Gold crescent and 4-point star ornament at top center */}
      <path
        d="M58.5 14.5 C54 19.5 57.5 27 64 27 C68.5 27 71.5 24.5 72.5 21.5 C69.5 24 65.5 24.2 62.5 22 C59.5 19.8 58.8 17 58.5 14.5 Z"
        fill={`url(#${goldId})`}
      />
      <polygon
        points="69,14 70.3,16.7 73,18 70.3,19.3 69,22 67.7,19.3 65,18 67.7,16.7"
        fill="#fef3c7"
      />

      {/* Large prominent gold Arabic letter ص */}
      <path
        fill={`url(#${goldId})`}
        fillRule="evenodd"
        d="M53 46 C54 50.5 56 53.5 58 53.5 C63 38.5 73 32.5 84 33.5 C94.5 34.5 99.5 43.5 97.5 52.5 C95.5 60.5 84 62.5 70 61.5 C63 61.5 58 60.5 57 61.5 C57 72 51 80 41 80 C31 80 26 68 28 55 C28.2 51.2 29.8 49.2 31.8 49.8 C33.4 50.3 33.8 52.8 33.6 55.2 C32.6 64.2 35.6 71 41.5 71 C46.5 71 49.5 66 49 57.5 C49 52.5 50.5 47.5 53 46 Z M63 53.5 C66 43.5 74 39.5 82 40.5 C88 41.5 90 46.5 88 51.5 C86 54.5 79 55.5 70 54.5 C66 54.5 63 54.5 63 53.5 Z"
      />

      {/* Open book in gold & cream at bottom center */}
      <path
        d="M21 103 Q42.5 96 64 108 Q85.5 96 107 103 L107 109 Q85.5 102 64 114 Q42.5 102 21 109 Z"
        fill={`url(#${goldId})`}
      />
      <path
        d="M62 89 C50 83 36 82 25 86 L25 101 C36 97 50 98 62 105 Z"
        fill="#fffdf5"
        stroke={`url(#${goldId})`}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M66 89 C78 83 92 82 103 86 L103 101 C92 97 78 98 66 105 Z"
        fill="#f7edd2"
        stroke={`url(#${goldId})`}
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      <path
        d="M33 91.5 Q43.5 90 54 94"
        fill="none"
        stroke="#b89028"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity="0.5"
      />
      <path
        d="M33 96.5 Q43.5 95 54 99"
        fill="none"
        stroke="#b89028"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity="0.5"
      />
      <path
        d="M95 91.5 Q84.5 90 74 94"
        fill="none"
        stroke="#b89028"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity="0.5"
      />
      <path
        d="M95 96.5 Q84.5 95 74 99"
        fill="none"
        stroke="#b89028"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeOpacity="0.5"
      />
      <path d="M61 89 Q64 92 67 89 L67 106 Q64 109 61 106 Z" fill={`url(#${goldId})`} />
    </svg>
  );
}
