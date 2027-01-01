import { useEffect, useState } from 'react';
import { Eye, Loader2, Trash2, ZoomIn } from 'lucide-react';
import { fetchTestPhoto } from '../lib/firestoreService';

const photoMemoryCache = new Map<string, string>();

export function cacheTestPhotoUrl(photoId: string, dataUrl: string): void {
  photoMemoryCache.set(photoId, dataUrl);
}

interface TestPhotoThumbProps {
  photoId: string;
  alt: string;
  onZoom?: (dataUrl: string, caption: string) => void;
  onRemove?: () => void;
  compact?: boolean;
}

export function TestPhotoThumb({
  photoId,
  alt,
  onZoom,
  onRemove,
  compact = false,
}: TestPhotoThumbProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(
    () => photoMemoryCache.get(photoId) ?? null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const cached = photoMemoryCache.get(photoId);
    if (cached) {
      setDataUrl(cached);
      setError(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(false);
    fetchTestPhoto(photoId)
      .then((res) => {
        if (cancelled) return;
        if (res?.dataUrl) {
          photoMemoryCache.set(photoId, res.dataUrl);
          setDataUrl(res.dataUrl);
        } else {
          setError(true);
        }
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [photoId]);

  if (loading && !dataUrl) {
    return (
      <div
        className={`${
          compact ? 'w-24 h-24' : 'w-32 h-32'
        } rounded-xl border border-[#E2DAC6] dark:border-[#243B35] bg-[#FAF6EA] dark:bg-[#0E1A18] flex items-center justify-center text-[#52615B]`}
      >
        <Loader2 className="w-5 h-5 animate-spin" />
      </div>
    );
  }

  if (error || !dataUrl) {
    return (
      <div
        className={`${
          compact ? 'w-24 h-24' : 'w-32 h-32'
        } rounded-xl border border-[#E2DAC6] dark:border-[#243B35] bg-[#FAF6EA] dark:bg-[#0E1A18] flex flex-col items-center justify-center gap-1 p-2 text-center text-[10px] text-[#9A3434]`}
      >
        <Eye className="w-4 h-4" />
        <span>تصویر دستیاب نہیں</span>
      </div>
    );
  }

  return (
    <div className="relative group inline-block">
      <button
        type="button"
        onClick={() => onZoom?.(dataUrl, alt)}
        className={`${
          compact ? 'w-24 h-24' : 'w-36 h-36 sm:w-44 sm:h-40'
        } rounded-xl border border-[#E2DAC6] dark:border-[#243B35] hover:border-[#0B3D2E] dark:hover:border-[#C9A227] bg-[#FFFDF8] dark:bg-[#0E1A18] overflow-hidden p-1 flex items-center justify-center cursor-zoom-in transition-colors`}
      >
        <img
          src={dataUrl}
          alt={alt}
          className="w-full h-full object-contain rounded-lg"
        />
        <span className="absolute inset-x-1 bottom-1 py-0.5 px-1.5 rounded-md bg-black/55 text-white text-[10px] font-semibold opacity-0 group-hover:opacity-100 transition-opacity inline-flex items-center justify-center gap-1">
          <ZoomIn className="w-3 h-3" />
          <span>بڑا کریں</span>
        </span>
      </button>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label="تصویر ہٹائیں"
          className="absolute -top-2 -left-2 w-6 h-6 rounded-full bg-[#9A3434] hover:bg-[#7d2828] text-white flex items-center justify-center shadow cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
