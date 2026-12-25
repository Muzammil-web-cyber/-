import { useState } from 'react';

interface StudentAvatarProps {
  name: string;
  photoUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
  onZoom?: (url: string, caption: string) => void;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
};

export function StudentAvatar({
  name,
  photoUrl,
  size = 'md',
  onZoom,
}: StudentAvatarProps) {
  const [failed, setFailed] = useState(false);
  const initial = (name?.trim()?.[0] || 'ط').toUpperCase();
  const hasImage = Boolean(photoUrl) && !failed;
  const sizeClass = SIZE_CLASSES[size];

  if (hasImage && photoUrl) {
    if (onZoom) {
      return (
        <button
          type="button"
          onClick={() => onZoom(photoUrl, name)}
          title={`${name} — تصویر بڑی کر کے دیکھیں`}
          className={`${sizeClass} rounded-full overflow-hidden border border-[#D4AF5A]/60 dark:border-[#E5BC5E]/50 shrink-0 cursor-zoom-in hover:ring-2 hover:ring-[#0F3D34]/40 dark:hover:ring-[#E5BC5E]/50 transition-all bg-[#EFECE4] dark:bg-[#192A26]`}
        >
          <img
            src={photoUrl}
            alt={name}
            onError={() => setFailed(true)}
            className="w-full h-full object-cover"
          />
        </button>
      );
    }

    return (
      <img
        src={photoUrl}
        alt={name}
        onError={() => setFailed(true)}
        className={`${sizeClass} rounded-full object-cover border border-[#D4AF5A]/60 dark:border-[#E5BC5E]/50 shrink-0 bg-[#EFECE4] dark:bg-[#192A26]`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`${sizeClass} rounded-full bg-[#E7F0ED] dark:bg-[#193B33] text-[#0F3D34] dark:text-[#A9DFCE] border border-[#0F3D34]/15 dark:border-[#2C5C50] font-bold flex items-center justify-center shrink-0 select-none`}
    >
      {initial}
    </span>
  );
}
