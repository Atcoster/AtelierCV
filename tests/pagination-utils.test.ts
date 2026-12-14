import { describe, expect, it } from 'vite-plus/test';
import {
  computeSafePageBreaks,
  type MeasuredBlockRect,
} from '@/components/cv-renderer/pagination-utils';

const A4_HEIGHT = 1122.52;

describe('computeSafePageBreaks', () => {
  it('keeps single-page content on 1 page even with minor bottom-padding overshoot', () => {
    const blocks: MeasuredBlockRect[] = [
      { top: 40, bottom: 160, isHeading: true },
      { top: 180, bottom: 600 },
      { top: 620, bottom: 1090 },
    ];

    const slices = computeSafePageBreaks({
      totalHeightPx: A4_HEIGHT + 8,
      sheetHeightPx: A4_HEIGHT,
      topMarginPx: 38,
      bottomMarginPx: 42,
      blocks,
    });

    expect(slices).toHaveLength(1);
    expect(slices[0]).toEqual({
      pageNumber: 1,
      startY: 0,
      endY: Math.ceil(A4_HEIGHT),
    });
  });

  it('splits 2-page and 3+ page content into contiguous non-overlapping slices', () => {
    const twoPageBlocks: MeasuredBlockRect[] = Array.from({ length: 24 }, (_, idx) => ({
      top: 40 + idx * 62,
      bottom: 40 + idx * 62 + 44,
    }));

    const twoPageSlices = computeSafePageBreaks({
      totalHeightPx: 1650,
      sheetHeightPx: A4_HEIGHT,
      topMarginPx: 36,
      bottomMarginPx: 40,
      blocks: twoPageBlocks,
    });

    expect(twoPageSlices.length).toBe(2);
    expect(twoPageSlices[0]!.startY).toBe(0);
    expect(twoPageSlices[1]!.startY).toBe(twoPageSlices[0]!.endY);

    const threePageBlocks: MeasuredBlockRect[] = Array.from({ length: 44 }, (_, idx) => ({
      top: 40 + idx * 62,
      bottom: 40 + idx * 62 + 44,
    }));

    const threePageSlices = computeSafePageBreaks({
      totalHeightPx: 2900,
      sheetHeightPx: A4_HEIGHT,
      topMarginPx: 36,
      bottomMarginPx: 40,
      blocks: threePageBlocks,
    });

    expect(threePageSlices.length).toBeGreaterThanOrEqual(3);
    for (let i = 1; i < threePageSlices.length; i += 1) {
      expect(threePageSlices[i]!.pageNumber).toBe(i + 1);
      expect(threePageSlices[i]!.startY).toBe(threePageSlices[i - 1]!.endY);
    }
  });

  it('pulls cuts upward above straddling blocks across two-column layouts', () => {
    // Raw cut on page 1 lands at floor(1122.52 - 40) = 1082.
    // Right column has a block straddling 1082 (1065..1105),
    // and left column has another block straddling the pulled cut 1062 (1040..1072).
    const twoColumnBlocks: MeasuredBlockRect[] = [
      { top: 40, bottom: 1030 },
      { top: 1040, bottom: 1072 }, // left column block hit when pulling above right column
      { top: 1065, bottom: 1105 }, // right column block straddling initial cut 1082
      { top: 1120, bottom: 1480 },
    ];

    const slices = computeSafePageBreaks({
      totalHeightPx: 1520,
      sheetHeightPx: A4_HEIGHT,
      topMarginPx: 36,
      bottomMarginPx: 40,
      blocks: twoColumnBlocks,
    });

    expect(slices.length).toBe(2);
    const cut = slices[0]!.endY;
    expect(cut).toBeLessThanOrEqual(1037);
    for (const block of twoColumnBlocks) {
      const slicedThrough = block.top < cut && block.bottom > cut;
      expect(slicedThrough).toBe(false);
    }
  });

  it('moves an orphan heading sitting just above a page cut onto the next page', () => {
    // Raw cut = floor(1122.52 - 40) = 1082.
    // Heading sits at 1030..1054 with its content block below 1082 (1090..1380).
    const blocks: MeasuredBlockRect[] = [
      { top: 40, bottom: 1015 },
      { top: 1030, bottom: 1054, isHeading: true },
      { top: 1090, bottom: 1380 },
    ];

    const slices = computeSafePageBreaks({
      totalHeightPx: 1420,
      sheetHeightPx: A4_HEIGHT,
      topMarginPx: 36,
      bottomMarginPx: 40,
      blocks,
    });

    expect(slices.length).toBe(2);
    expect(slices[0]!.endY).toBeLessThanOrEqual(1026);
    expect(slices[1]!.startY).toBeLessThanOrEqual(1026);
  });

  it('prevents staggered two-column cascades from leaving a huge blank bottom gap', () => {
    // Staggered overlapping lines in two columns across 750..1450px
    const staggeredLines: MeasuredBlockRect[] = [];
    for (let i = 0; i < 40; i += 1) {
      staggeredLines.push({ top: 720 + i * 18, bottom: 720 + i * 18 + 15 });
      staggeredLines.push({ top: 729 + i * 18, bottom: 729 + i * 18 + 15 });
    }

    const slices = computeSafePageBreaks({
      totalHeightPx: 1480,
      sheetHeightPx: A4_HEIGHT,
      topMarginPx: 53,
      bottomMarginPx: 53,
      blocks: staggeredLines,
    });

    expect(slices.length).toBe(2);
    const rawCut = Math.floor(A4_HEIGHT - 53);
    expect(rawCut - slices[0]!.endY).toBeLessThanOrEqual(120);
    expect(slices[1]!.startY).toBe(slices[0]!.endY);
  });

  it('finds a clean zero-straddle cut via top-2 and bottom+2 across dense staggered dot-meter and bullet rows', () => {
    const blocks: MeasuredBlockRect[] = [
      { top: 40, bottom: 300 },
      { top: 942, bottom: 960 }, // left column bullet ending just before clean gap
      { top: 944, bottom: 960 }, // right column skill dot-meter ending just before clean gap
      // 7 staggered overlapping pairs spanning 966..1098 (exhausting the 6-pass pull-up loop)
      { top: 966, bottom: 984 },
      { top: 967, bottom: 985 },
      { top: 976, bottom: 994 },
      { top: 985, bottom: 1003 },
      { top: 995, bottom: 1013 },
      { top: 1004, bottom: 1022 },
      { top: 1014, bottom: 1032 },
      { top: 1023, bottom: 1041 },
      { top: 1033, bottom: 1051 },
      { top: 1042, bottom: 1060 },
      { top: 1052, bottom: 1070 },
      { top: 1061, bottom: 1079 },
      { top: 1071, bottom: 1089 },
      { top: 1080, bottom: 1098 },
      { top: 1110, bottom: 1460 },
    ];

    const slices = computeSafePageBreaks({
      totalHeightPx: 1490,
      sheetHeightPx: A4_HEIGHT,
      topMarginPx: 40,
      bottomMarginPx: 40,
      blocks,
    });

    expect(slices.length).toBe(2);
    const cut = slices[0]?.endY ?? 0;
    expect(cut).toBeGreaterThanOrEqual(962);
    expect(cut).toBeLessThanOrEqual(965);
    expect(slices[1]?.startY).toBe(cut);
    for (const block of blocks) {
      const slicedThrough = block.top < cut && block.bottom > cut;
      expect(slicedThrough).toBe(false);
    }
  });
});
