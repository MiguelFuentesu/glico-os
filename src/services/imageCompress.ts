export interface CompressedImageResult {
  base64Data: string;
  mimeType: 'image/jpeg';
  width: number;
  height: number;
  approxBytes: number;
}

function loadImageElement(file: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo decodificar la imagen seleccionada.'));
    };
    img.src = objectUrl;
  });
}

/**
 * Compresses client-side plate photo to JPEG <= maxDimension (default 1024px, quality 0.8)
 * before sending to Gemini Vision.
 */
export async function compressImageToJpegBase64(
  file: Blob,
  maxDimension = 1024,
  quality = 0.8
): Promise<CompressedImageResult> {
  const img = await loadImageElement(file);
  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;

  if (srcWidth <= 0 || srcHeight <= 0) {
    throw new Error('Dimensiones de imagen inválidas.');
  }

  const scale = Math.min(1, maxDimension / Math.max(srcWidth, srcHeight));
  const targetWidth = Math.max(1, Math.round(srcWidth * scale));
  const targetHeight = Math.max(1, Math.round(srcHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('No se pudo inicializar el lienzo de compresión.');
  }

  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
  const dataUrl = canvas.toDataURL('image/jpeg', quality);
  const commaIdx = dataUrl.indexOf(',');
  const base64Data = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const approxBytes = Math.round((base64Data.length * 3) / 4);

  return {
    base64Data,
    mimeType: 'image/jpeg',
    width: targetWidth,
    height: targetHeight,
    approxBytes,
  };
}
