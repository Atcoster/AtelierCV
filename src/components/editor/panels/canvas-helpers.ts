import type { CVDesignConfig, PaperFormat } from '@/types';

export const MM_TO_PX = 96 / 25.4;

/**
 * Return an updated design config with paper dimensions for the selected format.
 */
export function updatePaperFormat(
  design: CVDesignConfig,
  format: PaperFormat,
): CVDesignConfig {
  if (format === 'A4') {
    return {
      ...design,
      paperSize: { format: 'A4', widthMm: 210, heightMm: 297 },
    };
  }
  if (format === 'Letter') {
    return {
      ...design,
      paperSize: { format: 'Letter', widthMm: 215.9, heightMm: 279.4 },
    };
  }
  return {
    ...design,
    paperSize: {
      format: 'Custom',
      widthMm: design.paperSize.widthMm || 210,
      heightMm: design.paperSize.heightMm || 297,
    },
  };
}

/**
 * Determine which rendered CV page is closest to the viewport probe line.
 */
export function findVisiblePageNumber(
  viewport: HTMLElement,
  sheetContainer: HTMLElement,
): number | null {
  const pageEls = sheetContainer.querySelectorAll<HTMLElement>('[data-cv-page]');
  if (pageEls.length <= 1) return null;

  const vpRect = viewport.getBoundingClientRect();
  const probeY = vpRect.top + vpRect.height * 0.35;
  let bestPage = 1;
  let bestDist = Number.POSITIVE_INFINITY;

  pageEls.forEach((el) => {
    const rect = el.getBoundingClientRect();
    const centerY = rect.top + rect.height / 2;
    const dist = Math.abs(centerY - probeY);
    const pageNum = Number(el.dataset.cvPage);
    if (Number.isFinite(pageNum) && dist < bestDist) {
      bestDist = dist;
      bestPage = pageNum;
    }
  });

  return bestPage;
}
