import { cropDocumentBox, type DocBox } from './crop';

export const CANONICAL_W = 560;
export const CANONICAL_H = 792;
export const VIEWBOX_W = 1000;
export const VIEWBOX_H = 1414;

/** Crops outer mockup chrome and bilinearly resamples the CV sheet into canonical 560x792 RGBA. */
export function cropAndResampleSheet(
  srcData: Uint8ClampedArray,
  srcW: number,
  srcH: number,
): { rgba: Uint8ClampedArray; w: number; h: number; cropBox: DocBox } {
  const cropBox = cropDocumentBox(srcData, srcW, srcH);
  const cw = Math.max(1, cropBox.x1 - cropBox.x0);
  const ch = Math.max(1, cropBox.y1 - cropBox.y0);
  const out = new Uint8ClampedArray(CANONICAL_W * CANONICAL_H * 4);

  for (let dy = 0; dy < CANONICAL_H; dy++) {
    const syF = cropBox.y0 + ((dy + 0.5) / CANONICAL_H) * ch - 0.5;
    const y0 = Math.max(cropBox.y0, Math.min(cropBox.y1 - 1, Math.floor(syF)));
    const y1 = Math.max(cropBox.y0, Math.min(cropBox.y1 - 1, y0 + 1));
    const fy = Math.max(0, Math.min(1, syF - y0));

    for (let dx = 0; dx < CANONICAL_W; dx++) {
      const sxF = cropBox.x0 + ((dx + 0.5) / CANONICAL_W) * cw - 0.5;
      const x0 = Math.max(cropBox.x0, Math.min(cropBox.x1 - 1, Math.floor(sxF)));
      const x1 = Math.max(cropBox.x0, Math.min(cropBox.x1 - 1, x0 + 1));
      const fx = Math.max(0, Math.min(1, sxF - x0));

      const i00 = (y0 * srcW + x0) * 4;
      const i10 = (y0 * srcW + x1) * 4;
      const i01 = (y1 * srcW + x0) * 4;
      const i11 = (y1 * srcW + x1) * 4;
      const di = (dy * CANONICAL_W + dx) * 4;

      for (let c = 0; c < 3; c++) {
        const top = srcData[i00 + c]! * (1 - fx) + srcData[i10 + c]! * fx;
        const bot = srcData[i01 + c]! * (1 - fx) + srcData[i11 + c]! * fx;
        out[di + c] = Math.round(top * (1 - fy) + bot * fy);
      }
      out[di + 3] = 255;
    }
  }

  return { rgba: out, w: CANONICAL_W, h: CANONICAL_H, cropBox };
}
