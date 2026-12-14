export interface MeasuredBlockRect {
  top: number;
  bottom: number;
  isHeading?: boolean;
}

export interface PageSlice {
  pageNumber: number;
  startY: number;
  endY: number;
}

export interface ComputePageBreaksInput {
  totalHeightPx: number;
  sheetHeightPx: number;
  topMarginPx: number;
  bottomMarginPx: number;
  blocks: MeasuredBlockRect[];
  maxPages?: number;
}

/**
 * Splits a rendered 1:1 CV document vertically into non-overlapping page slices,
 * pulling cuts upward to avoid slicing text lines or leaving orphan headings.
 */
export function computeSafePageBreaks({
  totalHeightPx,
  sheetHeightPx,
  topMarginPx,
  bottomMarginPx,
  blocks,
  maxPages = 12,
}: ComputePageBreaksInput): PageSlice[] {
  const safeSheetHeight = Math.max(200, sheetHeightPx);
  const safeTop = Math.max(20, Math.min(Math.round(topMarginPx), Math.round(safeSheetHeight * 0.2)));
  const safeBottom = Math.max(
    20,
    Math.min(Math.round(bottomMarginPx), Math.round(safeSheetHeight * 0.2)),
  );

  const validBlocks = blocks.filter(
    (b) => Number.isFinite(b.top) && Number.isFinite(b.bottom) && b.bottom - b.top > 1,
  );

  const highestBlockBottom =
    validBlocks.length > 0
      ? Math.max(...validBlocks.map((b) => b.bottom))
      : totalHeightPx;

  const contentBottomPx = Math.max(0, highestBlockBottom);
  const effectiveBottomPx =
    validBlocks.length > 0 ? contentBottomPx : Math.max(safeSheetHeight, totalHeightPx);

  // Small overshoot tolerance keeps single-page CVs on one crisp sheet.
  if (
    (validBlocks.length > 0 && contentBottomPx <= safeSheetHeight - 4) ||
    totalHeightPx <= safeSheetHeight + 10
  ) {
    return [
      {
        pageNumber: 1,
        startY: 0,
        endY: Math.ceil(Math.max(safeSheetHeight, effectiveBottomPx)),
      },
    ];
  }

  const pages: PageSlice[] = [];
  let startY = 0;

  while (startY < effectiveBottomPx - 4 && pages.length < maxPages) {
    const isFirst = pages.length === 0;
    const usableHeight = Math.max(
      120,
      isFirst ? safeSheetHeight - safeBottom : safeSheetHeight - safeTop - safeBottom,
    );
    const maxFinalSlice = Math.max(120, isFirst ? safeSheetHeight : safeSheetHeight - safeTop);

    if (effectiveBottomPx - startY <= maxFinalSlice - 2 || pages.length === maxPages - 1) {
      pages.push({
        pageNumber: pages.length + 1,
        startY,
        endY: Math.max(startY + 1, Math.ceil(Math.max(effectiveBottomPx, totalHeightPx))),
      });
      break;
    }

    const rawCut = Math.floor(startY + usableHeight);
    const maxPullUpPx = Math.min(120, Math.round(usableHeight * 0.12));
    const minAllowedCut = Math.max(startY + 120, rawCut - maxPullUpPx);
    let cut = rawCut;

    // Up to 6 passes pull the break above straddling lines and orphan headings
    // within a tight bottom-balance window so pages never end with huge blank gaps.
    for (let pass = 0; pass < 6; pass += 1) {
      let bestCandidate: number | null = null;

      for (const block of validBlocks) {
        const blockHeight = block.bottom - block.top;
        if (blockHeight > usableHeight * 0.45) continue;

        let candidate: number | null = null;
        if (block.top < cut - 1 && block.bottom > cut + 1) {
          candidate = Math.floor(block.top) - 3;
        } else if (
          block.isHeading &&
          block.bottom <= cut + 1 &&
          cut - block.bottom < 36 &&
          block.top > startY + 24
        ) {
          candidate = Math.floor(block.top) - 4;
        }

        if (
          candidate !== null &&
          candidate >= minAllowedCut &&
          candidate < cut &&
          (bestCandidate === null || candidate < bestCandidate)
        ) {
          bestCandidate = candidate;
        }
      }

      if (bestCandidate === null) {
        break;
      }
      cut = bestCandidate;
    }

    // If a staggered multi-column layout hits the pull-up floor with a line still
    // straddling, pick the cut closest to rawCut that minimizes straddling lines.
    const countStraddling = (probeCut: number): number => {
      let count = 0;
      for (const block of validBlocks) {
        if (block.bottom - block.top > usableHeight * 0.45) continue;
        if (block.top < probeCut - 1 && block.bottom > probeCut + 1) {
          count += 1;
        }
      }
      return count;
    };

    if (countStraddling(cut) > 0) {
      const candidates = new Set<number>([rawCut, cut]);
      for (const block of validBlocks) {
        if (block.bottom - block.top > usableHeight * 0.45) continue;
        const before = Math.floor(block.top) - 2;
        if (before >= minAllowedCut && before <= rawCut) {
          candidates.add(before);
        }
        const after = Math.ceil(block.bottom) + 2;
        if (after >= minAllowedCut && after <= rawCut) {
          candidates.add(after);
        }
      }

      let bestScore = Number.POSITIVE_INFINITY;
      let bestCut = cut;
      for (const candidate of candidates) {
        const straddles = countStraddling(candidate);
        if (
          straddles < bestScore ||
          (straddles === bestScore && candidate > bestCut)
        ) {
          bestScore = straddles;
          bestCut = candidate;
        }
      }
      cut = bestCut;
    }

    cut = Math.max(cut, startY + Math.max(80, Math.floor(usableHeight * 0.35)));
    pages.push({
      pageNumber: pages.length + 1,
      startY,
      endY: cut,
    });
    startY = cut;
  }

  if (pages.length === 0) {
    return [{ pageNumber: 1, startY: 0, endY: safeSheetHeight }];
  }

  return pages;
}
