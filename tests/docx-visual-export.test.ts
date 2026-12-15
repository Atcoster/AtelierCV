import { describe, expect, it, vi } from 'vite-plus/test';
import JSZip from 'jszip';

const capturePrintPagesAsPngsMock = vi.hoisted(() => vi.fn());

vi.mock('@/lib/export/playwright-capture', () => ({
  capturePrintPagesAsPngs: capturePrintPagesAsPngsMock,
}));

import { exportCvToDocx, exportCvToDocxWithMeta } from '@/lib/export';
import { packPagePngsIntoDocx } from '@/lib/export/docx/exact-visual';
import { applyTemplateToDesign, SAMPLE_DEMO_PROFILE } from '@/lib/templates';
import type { CVDocument } from '@/types';

const TINY_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAADklEQVR42mNk+M9QzwAEAAgAAQJm9oQAAAAASUVORK5CYII=';

function makeTestCv(templateId: string): CVDocument {
  const now = new Date().toISOString();
  const design = applyTemplateToDesign(templateId);
  return {
    id: `cv-docx-${templateId}`,
    userId: 'user-docx-test',
    title: 'Elena Vance CV',
    targetRole: 'Staff Design Engineer',
    targetCompany: 'Helvetia',
    jobAnalysisId: null,
    templateId,
    profileSnapshot: {
      ...SAMPLE_DEMO_PROFILE,
      personalDetails: {
        ...SAMPLE_DEMO_PROFILE.personalDetails,
        photoConfig: {
          ...SAMPLE_DEMO_PROFILE.personalDetails.photoConfig,
          dataUrl: `data:image/png;base64,${TINY_PNG_BASE64}`,
        },
      },
    },
    designConfig: design,
    atsReport: null,
    isDemo: false,
    createdAt: now,
    updatedAt: now,
  };
}

describe('Visual-Fidelity & ATS DOCX Exports', () => {
  it('renders 2-column fixed OOXML layout, dark sidebar shading, light inverted text, and embedded PNG photo', async () => {
    const cv = makeTestCv('premium-nordic-slate');
    const buffer = await exportCvToDocx(cv, { mode: 'visual' });
    expect(buffer.subarray(0, 2).toString('ascii')).toBe('PK');

    const zip = await JSZip.loadAsync(buffer);
    const xml = await zip.file('word/document.xml')?.async('string');
    expect(xml).toBeTruthy();

    const expectedSidebarHex = cv.designConfig.colors.primary.replace('#', '').toUpperCase();
    expect(xml).toContain('w:tblLayout w:type="fixed"');
    expect(xml).toContain(`w:fill="${expectedSidebarHex}"`);
    expect(xml).toContain('w:color w:val="FFFFFF"');
    expect(xml).toContain('<w:drawing>');
    expect(xml).toContain('Helvetia Cloud Systems');
  });

  it('supports right-sidebar templates (horizon-ribbon) and single-column banner mastheads (obsidian-gilt)', async () => {
    const ribbonBuffer = await exportCvToDocx(makeTestCv('premium-horizon-ribbon'), {
      mode: 'visual',
    });
    const ribbonZip = await JSZip.loadAsync(ribbonBuffer);
    const ribbonXml = await ribbonZip.file('word/document.xml')!.async('string');
    expect(ribbonXml).toContain('w:fill="EA580C"');
    expect(ribbonXml).toContain('w:fill="1F2421"');

    const giltBuffer = await exportCvToDocx(makeTestCv('premium-obsidian-gilt'), {
      mode: 'visual',
    });
    const giltZip = await JSZip.loadAsync(giltBuffer);
    const giltXml = await giltZip.file('word/document.xml')!.async('string');
    expect(giltXml).toContain('w:tblLayout w:type="fixed"');
    expect(giltXml).toContain('Elena Vance');
  });

  it('produces a clean 1-column text flow without layout tables or embedded images in ats mode', async () => {
    const cv = makeTestCv('premium-nordic-slate');
    const atsBuffer = await exportCvToDocx(cv, { mode: 'ats' });
    const atsZip = await JSZip.loadAsync(atsBuffer);
    const atsXml = await atsZip.file('word/document.xml')!.async('string');

    expect(atsXml).not.toContain('<w:tbl>');
    expect(atsXml).not.toContain('<w:drawing>');
    expect(atsXml).toContain('Helvetia Cloud Systems');
  });

  it('packs 0mm full-bleed PNG pages into exact DOCX and falls back cleanly when headless route is offline', async () => {
    const pngBuf = Buffer.from(TINY_PNG_BASE64, 'base64');
    const packed = await packPagePngsIntoDocx([pngBuf, pngBuf], { widthMm: 210, heightMm: 297 });
    const zip = await JSZip.loadAsync(packed);
    const xml = await zip.file('word/document.xml')!.async('string');

    expect(xml).toContain('w:pgMar w:top="0" w:right="0" w:bottom="0" w:left="0"');
    expect(xml).toContain('<w:drawing>');
    expect(xml).toContain('<w:pageBreakBefore/>');

    vi.stubEnv('PORT', '59998');
    capturePrintPagesAsPngsMock.mockReset();
    capturePrintPagesAsPngsMock.mockRejectedValueOnce(
      new Error('Playwright PNG capture failed: net::ERR_CONNECTION_REFUSED'),
    );
    try {
      const offlineExact = await exportCvToDocxWithMeta(makeTestCv('premium-nordic-slate'), {
        mode: 'exact',
        baseUrls: ['http://127.0.0.1:59999'],
      });
      expect(capturePrintPagesAsPngsMock).toHaveBeenCalledTimes(1);
      expect(capturePrintPagesAsPngsMock).toHaveBeenCalledWith(
        expect.objectContaining({
          origins: expect.arrayContaining(['http://127.0.0.1:59999']),
        }),
      );
      expect(offlineExact.engine).toBe('editable-visual-fallback');
      expect(offlineExact.buffer.subarray(0, 2).toString('ascii')).toBe('PK');
    } finally {
      vi.unstubAllEnvs();
    }
  }, 15_000);
});
