/**
 * Procesamiento de retratos 100% en cliente (Canvas).
 * Recorta al centro en relación 1:1, redimensiona a un máximo de 256×256px
 * y comprime en JPEG (calidad 0.75, ~15-25 KB) para no saturar localStorage.
 */

export const PORTRAIT_MAX_SIZE = 256;
export const PORTRAIT_JPEG_QUALITY = 0.75;

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('No se pudo leer la imagen seleccionada.'));
    };
    img.src = objectUrl;
  });
}

export async function processPortraitImage(
  file: File,
  maxSize = PORTRAIT_MAX_SIZE,
  quality = PORTRAIT_JPEG_QUALITY
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Selecciona un archivo de imagen válido (JPG, PNG, WebP...).');
  }

  const img = await loadImageFromFile(file);
  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;

  if (!srcWidth || !srcHeight) {
    throw new Error('La imagen no tiene dimensiones válidas.');
  }

  // Recorte cuadrado centrado (1:1)
  const cropSide = Math.min(srcWidth, srcHeight);
  const sx = Math.floor((srcWidth - cropSide) / 2);
  const sy = Math.floor((srcHeight - cropSide) / 2);

  // Redimensionar a un máximo de 256×256px
  const targetSize = Math.min(maxSize, cropSide);

  const canvas = document.createElement('canvas');
  canvas.width = targetSize;
  canvas.height = targetSize;

  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('El navegador no soporta el procesamiento en lienzo (Canvas).');
  }

  // Fondo blanco para imágenes con transparencia antes de exportar a JPEG
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetSize, targetSize);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, sx, sy, cropSide, cropSide, 0, 0, targetSize, targetSize);

  return canvas.toDataURL('image/jpeg', quality);
}
