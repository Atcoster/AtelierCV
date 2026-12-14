import type { ReferenceVisualHints } from '@/lib/ai/template-generator';
import { fuseReferenceVisualHints } from '@/lib/visual-clone/multi-image-fusion';
import {
  isPdfTemplateFile,
  rasterizePdfFirstPageToCanvas,
} from '@/lib/visual-clone/pdf-template-rasterizer';
import { analyzeRgbaBuffer } from './reference-image-pixels';

export interface ReferenceImageItem {
  id: string;
  name: string;
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  base64Data: string;
  previewUrl: string;
  visualHints: ReferenceVisualHints;
}

export const MAX_REFERENCE_IMAGES = 4;

const ALLOWED_MIME_SET = new Set<string>(['image/png', 'image/jpeg', 'image/webp']);

function analyzeCanvasPixels(canvas: HTMLCanvasElement): ReferenceVisualHints {
  // High-res 560x792 scan matching canonical CANONICAL_W x CANONICAL_H for exact pigment, border, halo, and piece measurements
  const w = 560;
  const h = 792;
  const sampleCanvas = document.createElement('canvas');
  sampleCanvas.width = w;
  sampleCanvas.height = h;
  const ctx = sampleCanvas.getContext('2d');
  if (!ctx) return {};

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(canvas, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h).data;
  return analyzeRgbaBuffer(imgData, w, h);
}

function loadFileAsImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result ?? '');
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
}

export async function analyzeReferenceImageFile(file: File): Promise<ReferenceImageItem> {
  if (isPdfTemplateFile(file)) {
    const canvas = await rasterizePdfFirstPageToCanvas(file, 1024);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
    const commaIdx = dataUrl.indexOf(',');
    const base64Data = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
    const visualHints = analyzeCanvasPixels(canvas);

    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: file.name || 'reference.pdf',
      mimeType: 'image/jpeg',
      base64Data,
      previewUrl: dataUrl,
      visualHints,
    };
  }

  if (!ALLOWED_MIME_SET.has(file.type)) {
    throw new Error('UNSUPPORTED_IMAGE_TYPE');
  }

  const img = await loadFileAsImage(file);
  const maxDim = 1024;
  const scale = Math.min(1, maxDim / Math.max(img.width || 1, img.height || 1));
  const targetW = Math.max(1, Math.round(img.width * scale));
  const targetH = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('CANVAS_UNAVAILABLE');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.86);
  const commaIdx = dataUrl.indexOf(',');
  const base64Data = commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
  const visualHints = analyzeCanvasPixels(canvas);

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: file.name || 'reference.jpg',
    mimeType: 'image/jpeg',
    base64Data,
    previewUrl: dataUrl,
    visualHints,
  };
}

export function mergeReferenceVisualHints(
  items: ReferenceImageItem[],
  variationSeed = 0,
): ReferenceVisualHints | undefined {
  if (items.length === 0) return undefined;
  return fuseReferenceVisualHints(
    items.map((item) => item.visualHints),
    variationSeed,
  ).hints;
}
