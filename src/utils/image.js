export const PRESET_AVATARS = [
  'user',
  'briefcase',
  'prototyping',
  'music',
  'folder',
  'globe',
  'star',
  'calendar',
  'clock',
  'sticky'
];

function renderSquareCropDataUrl(img, sx, sy, side, size = 256, quality = 0.88) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);
  const webp = canvas.toDataURL('image/webp', quality);
  return webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', quality);
}

/**
 * Crop a loaded HTMLImageElement to a 1:1 square Data URL from viewport pan/zoom metrics.
 */
export function cropImageToSquareDataUrl(
  img,
  { zoom = 1, offsetX = 0, offsetY = 0, viewportSize = 260 } = {},
  size = 256,
  quality = 0.88
) {
  if (!img || !img.naturalWidth || !img.naturalHeight) {
    throw new Error('Image is not ready to crop.');
  }
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  const coverScale = Math.max(viewportSize / iw, viewportSize / ih);
  const totalScale = coverScale * Math.max(1, zoom);
  const srcSide = viewportSize / totalScale;
  const srcCenterX = iw / 2 - offsetX / totalScale;
  const srcCenterY = ih / 2 - offsetY / totalScale;
  const sx = Math.max(0, Math.min(iw - srcSide, srcCenterX - srcSide / 2));
  const sy = Math.max(0, Math.min(ih - srcSide, srcCenterY - srcSide / 2));
  return renderSquareCropDataUrl(img, sx, sy, srcSide, size, quality);
}

/**
 * Center-crop and compress an uploaded image file to a compact square Data URL.
 */
export function compressSquareImage(file, size = 256, quality = 0.85) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please choose a valid image file.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image data.'));
      img.onload = () => {
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        resolve(renderSquareCropDataUrl(img, sx, sy, minSide, size, quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Resize an uploaded business logo while preserving aspect ratio and alpha transparency
 * so switching between square and rectangle card layouts never crops logo edges.
 */
export function compressLogoImage(file, maxWidth = 480, maxHeight = 240, quality = 0.9) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please choose a valid image file.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read logo file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image data.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width, maxHeight / img.height);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const webp = canvas.toDataURL('image/webp', quality);
        resolve(webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/png'));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

export function getInitials(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'R';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
