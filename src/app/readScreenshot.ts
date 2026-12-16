import { compressImage } from './imageCompress';

// The OCR engine (tesseract.js) is fetched from a CDN only when a customer attaches a payment screenshot,
// so it adds nothing to the normal site download. It runs on the customer's phone; nothing is sent to a server.
// It is loaded with a pinned version. If it cannot load or times out, the customer simply types the UTR.
const TESSERACT_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.esm.min.js';

interface TesseractWorker {
  recognize: (image: File | Blob) => Promise<{ data: { text: string } }>;
  terminate: () => Promise<unknown>;
}
interface TesseractModule {
  createWorker: (lang: string, oem?: number, options?: { logger?: (message: { status: string; progress: number }) => void }) => Promise<TesseractWorker>;
}

// Turns light text (white on dark or coloured backgrounds) into black on white, at nearly full size.
async function highContrast(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const context = canvas.getContext('2d');
  if (!context) return file;
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close?.();
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
  const data = pixels.data;
  for (let i = 0; i < data.length; i += 4) {
    const value = Math.min(data[i], data[i + 1], data[i + 2]) > 140 ? 0 : 255;
    data[i] = data[i + 1] = data[i + 2] = value;
  }
  context.putImageData(pixels, 0, 0);
  return new Promise(resolve => canvas.toBlob(blob => resolve(blob || file), 'image/png'));
}

export async function readScreenshotText(
  file: File,
  onProgress?: (fraction: number) => void,
  timeoutMs = 40000,
  enhance = false,
): Promise<string> {
  let worker: TesseractWorker | null = null;
  const work = (async () => {
    const small = enhance ? await highContrast(file) : await compressImage(file, 1400, 0.85);
    const mod = await import(/* @vite-ignore */ TESSERACT_URL) as unknown as TesseractModule;
    worker = await mod.createWorker('eng', 1, {
      logger: message => {
        if (message.status === 'recognizing text' && onProgress) onProgress(message.progress);
      },
    });
    const { data } = await worker.recognize(small);
    return data.text || '';
  })();
  const timeout = new Promise<never>((_, reject) => {
    window.setTimeout(() => reject(new Error('Reading the screenshot took too long.')), timeoutMs);
  });
  try {
    return await Promise.race([work, timeout]);
  } finally {
    const active = worker as TesseractWorker | null;
    if (active) void active.terminate().catch(() => undefined);
  }
}
