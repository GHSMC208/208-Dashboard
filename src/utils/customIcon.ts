import { normalizeAppUrl } from './url';

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB raw upload cap
const MAX_DATA_URL_LENGTH = 72_000;

export function buildFaviconUrl(rawSiteUrl: string): string | null {
  const normalized = normalizeAppUrl(rawSiteUrl);
  if (!normalized) return null;
  try {
    const parsed = new URL(normalized);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (!parsed.hostname) return null;
    return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(parsed.hostname)}&sz=128`;
  } catch {
    return null;
  }
}

export function isUploadedDataIcon(url: string): boolean {
  return url.trim().startsWith('data:image/');
}

function renderToDataUrl(
  img: HTMLImageElement,
  size: number,
  mime: 'image/png' | 'image/webp' | 'image/jpeg',
  quality?: number
): string {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not initialize image processor.');
  }

  ctx.clearRect(0, 0, size, size);
  if (mime === 'image/jpeg') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, size, size);
  }

  const naturalW = img.naturalWidth || img.width || size;
  const naturalH = img.naturalHeight || img.height || size;
  const scale = Math.min(size / naturalW, size / naturalH);
  const drawW = Math.max(1, Math.round(naturalW * scale));
  const drawH = Math.max(1, Math.round(naturalH * scale));
  const offsetX = Math.round((size - drawW) / 2);
  const offsetY = Math.round((size - drawH) / 2);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, offsetX, offsetY, drawW, drawH);

  return quality !== undefined ? canvas.toDataURL(mime, quality) : canvas.toDataURL(mime);
}

/**
 * Resizes and rasterizes an uploaded icon file (PNG, JPG, WebP, SVG, ICO, GIF)
 * into a crisp, compact, safe raster data URL suitable for dashboard persistence.
 */
export async function processUploadedIconFile(file: File): Promise<string> {
  if (!file) {
    throw new Error('No image file selected.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Icon file must be smaller than 5 MB.');
  }
  if (
    file.type &&
    !file.type.startsWith('image/') &&
    !/\.(png|jpe?g|webp|gif|svg|ico)$/i.test(file.name)
  ) {
    throw new Error('Please choose an image file (PNG, JPG, WebP, SVG, or ICO).');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not read that image file. Try a PNG or JPG icon.'));
      el.src = objectUrl;
    });

    // Prefer lossless transparent PNG at 128x128 if compact, otherwise crisp WebP / smaller PNG
    const attempts: Array<{ size: number; mime: 'image/png' | 'image/webp' | 'image/jpeg'; q?: number }> = [
      { size: 128, mime: 'image/png' },
      { size: 128, mime: 'image/webp', q: 0.9 },
      { size: 96, mime: 'image/png' },
      { size: 96, mime: 'image/webp', q: 0.85 },
      { size: 96, mime: 'image/jpeg', q: 0.85 },
    ];

    for (const attempt of attempts) {
      const dataUrl = renderToDataUrl(img, attempt.size, attempt.mime, attempt.q);
      if (dataUrl.startsWith(`data:${attempt.mime};base64,`) && dataUrl.length <= MAX_DATA_URL_LENGTH) {
        return dataUrl;
      }
    }

    throw new Error('Image could not be compressed small enough for an icon.');
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
