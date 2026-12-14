import { describe, expect, it } from 'vite-plus/test';
import { applyTemplateToDesign } from '@/lib/templates';
import { buildFreeCalibrationCandidate } from '@/lib/visual-clone/free-calibration';
import {
  isPdfTemplateFile,
  rasterizePdfFirstPageToCanvas,
} from '@/lib/visual-clone/pdf-template-rasterizer';
import { scoreStructuralChrome } from '@/lib/visual-clone/structural-fidelity';
import { runVisualPolishWithRatchet } from '@/lib/visual-clone/visual-polish';
import { POLISH_SCORE_H, POLISH_SCORE_W } from '@/lib/visual-clone/visual-polish-helpers';

function makeSplitRgba(
  w: number,
  h: number,
  splitFrac: number,
  leftRgb: [number, number, number],
  rightRgb: [number, number, number],
): Uint8ClampedArray {
  const buf = new Uint8ClampedArray(w * h * 4);
  const splitX = Math.round(w * splitFrac);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const rgb = x < splitX ? leftRgb : rightRgb;
      const i = (y * w + x) * 4;
      buf[i] = rgb[0];
      buf[i + 1] = rgb[1];
      buf[i + 2] = rgb[2];
      buf[i + 3] = 255;
    }
  }
  return buf;
}

describe('100% Free Local Cloner Calibration & PDF Rasterizer', () => {
  it('deterministically calibrates mismatched sidebar pigment and background without any LLM', () => {
    const baseDesign = applyTemplateToDesign('premium-nordic-slate');
    const refRgba = makeSplitRgba(POLISH_SCORE_W, POLISH_SCORE_H, 0.34, [27, 67, 50], [250, 248, 245]);
    const renderedRgba = makeSplitRgba(POLISH_SCORE_W, POLISH_SCORE_H, 0.34, [15, 41, 66], [255, 255, 255]);
    const baseline = scoreStructuralChrome(refRgba, renderedRgba, POLISH_SCORE_W, POLISH_SCORE_H);

    const { candidate, changed } = buildFreeCalibrationCandidate(
      baseDesign,
      refRgba,
      renderedRgba,
      POLISH_SCORE_W,
      POLISH_SCORE_H,
      baseline,
    );

    expect(changed).toBe(true);
    expect(candidate.colors.primary).toBe('#1B4332');
  });

  it('detects PDF template files cleanly and rejects oversized PDFs safely', async () => {
    expect(isPdfTemplateFile({ type: 'application/pdf', name: 'template.pdf' })).toBe(true);
    expect(isPdfTemplateFile({ type: '', name: 'CV-Design.PDF' })).toBe(true);
    expect(isPdfTemplateFile({ type: 'image/png', name: 'template.png' })).toBe(false);

    const oversized = {
      name: 'huge.pdf',
      type: 'application/pdf',
      size: 11 * 1024 * 1024,
    } as File;
    await expect(rasterizePdfFirstPageToCanvas(oversized)).rejects.toThrow('PDF_TOO_LARGE');
  });

  it('never blocks calibration with NO_AI_PROVIDER when given valid loopback/no-browser input', async () => {
    const req = new Request('http://127.0.0.1:3000/api/templates/clone', { method: 'POST' });
    const design = applyTemplateToDesign('editorial-classic');
    const res = await runVisualPolishWithRatchet({
      userId: 'nonexistent-local-user',
      req,
      designConfig: design,
    });
    expect(res.skipReason).not.toBe('NO_AI_PROVIDER');
  });
});
