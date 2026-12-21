export interface CompressedImageResult {
  dataUrl: string;
  mimeType: 'image/jpeg';
  byteSize: number;
  width: number;
  height: number;
}

const MAX_DIMENSION = 960;
const MAX_DATA_URL_LENGTH = 340_000;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('تصویر پڑھی نہیں جا سکی۔ براہ کرم دوسری تصویر منتخب کریں۔'));
    img.src = src;
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('فائل لوڈ کرنے میں مسئلہ پیش آیا۔'));
      }
    };
    reader.onerror = () => reject(new Error('فائل پڑھنے میں ناکامی۔'));
    reader.readAsDataURL(file);
  });
}

export async function compressNotebookImage(
  file: File,
  rotationDegrees = 0
): Promise<CompressedImageResult> {
  if (!file.type.startsWith('image/')) {
    throw new Error('صرف تصویری فائل (JPG, PNG, WebP) اپلوڈ کریں۔');
  }
  const rawUrl = await readFileAsDataUrl(file);
  return compressDataUrl(rawUrl, rotationDegrees);
}

export async function compressDataUrl(
  rawDataUrl: string,
  rotationDegrees = 0
): Promise<CompressedImageResult> {
  const img = await loadImage(rawDataUrl);
  const rotated = Math.abs(rotationDegrees % 180) === 90;

  let targetW = rotated ? img.naturalHeight : img.naturalWidth;
  let targetH = rotated ? img.naturalWidth : img.naturalHeight;

  if (targetW > MAX_DIMENSION || targetH > MAX_DIMENSION) {
    const ratio = Math.min(MAX_DIMENSION / targetW, MAX_DIMENSION / targetH);
    targetW = Math.round(targetW * ratio);
    targetH = Math.round(targetH * ratio);
  }

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('تصویر تیار کرنے کے لیے براؤزر کینوس دستیاب نہیں۔');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);

  ctx.save();
  ctx.translate(targetW / 2, targetH / 2);
  ctx.rotate((rotationDegrees * Math.PI) / 180);
  const drawW = rotated ? targetH : targetW;
  const drawH = rotated ? targetW : targetH;
  ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
  ctx.restore();

  const qualities = [0.74, 0.62, 0.5, 0.38];
  let bestUrl = canvas.toDataURL('image/jpeg', qualities[0]);
  for (const q of qualities) {
    const candidate = canvas.toDataURL('image/jpeg', q);
    bestUrl = candidate;
    if (candidate.length <= MAX_DATA_URL_LENGTH) {
      break;
    }
  }

  if (bestUrl.length > 440_000) {
    // Downscale once more if image is extremely dense
    const shrink = 0.72;
    const smallCanvas = document.createElement('canvas');
    smallCanvas.width = Math.round(targetW * shrink);
    smallCanvas.height = Math.round(targetH * shrink);
    const sCtx = smallCanvas.getContext('2d');
    if (sCtx) {
      sCtx.fillStyle = '#FFFFFF';
      sCtx.fillRect(0, 0, smallCanvas.width, smallCanvas.height);
      sCtx.drawImage(canvas, 0, 0, smallCanvas.width, smallCanvas.height);
      bestUrl = smallCanvas.toDataURL('image/jpeg', 0.48);
    }
  }

  return {
    dataUrl: bestUrl,
    mimeType: 'image/jpeg',
    byteSize: Math.round((bestUrl.length * 3) / 4),
    width: targetW,
    height: targetH,
  };
}

export async function compressAvatarImage(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file.');
  }
  const rawUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawUrl);
  const size = 280;
  const minSide = Math.min(img.naturalWidth, img.naturalHeight);
  const sx = Math.floor((img.naturalWidth - minSide) / 2);
  const sy = Math.floor((img.naturalHeight - minSide) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable.');
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

  for (const q of [0.8, 0.65, 0.5, 0.35]) {
    const out = canvas.toDataURL('image/jpeg', q);
    if (out.length <= 120_000) return out;
  }
  return canvas.toDataURL('image/jpeg', 0.3);
}

export function formatBytesUrdu(bytes: number): string {
  if (bytes < 1024) return `${bytes} بائٹ`;
  return `${Math.round(bytes / 1024)} کلو بائٹ`;
}
