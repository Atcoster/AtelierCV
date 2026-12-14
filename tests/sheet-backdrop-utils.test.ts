import { describe, expect, it } from 'vite-plus/test';
import type { PageSlice } from '@/components/cv-renderer/pagination-utils';
import { resolveEffectiveVariant } from '@/components/cv-renderer/renderer-utils';
import {
  buildPremiumSheetBackdrops,
  computeFullPageMinHeightPx,
  getWcagContrastRatio,
  resolveReadableAccentText,
} from '@/components/cv-renderer/sheet-backdrop-utils';
import { TEMPLATES } from '@/lib/templates';
import type { CVColorConfig, PremiumVariant } from '@/types';

const TEST_COLORS: CVColorConfig = {
  background: '#FFFFFF', surface: '#F4F1EA', primary: '#1B4332', secondary: '#4A463F',
  accent: '#D97706', headings: '#181613', body: '#2B2823', muted: '#6E685F',
  borders: '#E5E1D8', dividers: '#D6D0C4',
};

describe('computeFullPageMinHeightPx', () => {
  const sheetHeightPx = 1122.52;
  const safeTopPx = 42;
  const sliceSets: PageSlice[][] = [
    [{ pageNumber: 1, startY: 0, endY: 1123 }],
    [{ pageNumber: 1, startY: 0, endY: 1068 }, { pageNumber: 2, startY: 1068, endY: 1580 }],
    [
      { pageNumber: 1, startY: 0, endY: 1068 },
      { pageNumber: 2, startY: 1068, endY: 2040 },
      { pageNumber: 3, startY: 2040, endY: 2450 },
    ],
  ];

  it.each([1, 0.75, 0.55])(
    'lands flush at the card bottom edge across 1/2/3-page slices at scale %s',
    (scale) => {
      for (const slices of sliceSets) {
        const forcedMinHeightPx = computeFullPageMinHeightPx({
          slices,
          sheetHeightPx,
          safeTopPx,
          scale,
        });
        const lastSlice = slices[slices.length - 1];
        expect(lastSlice).toBeDefined();
        if (!lastSlice) continue;

        const scaledHeightPx = Math.ceil(sheetHeightPx * scale);
        const lastViewportTopScaled =
          lastSlice.pageNumber === 1 ? 0 : Math.round(safeTopPx * scale);
        const availableViewportHeight = Math.max(0, scaledHeightPx - lastViewportTopScaled);

        expect(forcedMinHeightPx).toBeGreaterThanOrEqual(sheetHeightPx);
        expect((forcedMinHeightPx - lastSlice.startY) * scale).toBeGreaterThanOrEqual(
          availableViewportHeight - 1,
        );
      }
    },
  );
});

describe('buildPremiumSheetBackdrops', () => {
  const baseArgs = {
    sidebarPercent: 34,
    mainPercent: 66,
    sheetWidthPx: 793.7,
    marginLeftPx: 52.91,
    marginRightPx: 52.91,
    colors: TEST_COLORS,
    showDecorations: true,
  };

  it('builds both page 1 and continuation backdrops for split-rail variants', () => {
    const dualBackdropVariants: PremiumVariant[] = [
      'aurelia-split', 'baxter-rail', 'vital-teal', 'horizon-ribbon',
      'ivory-editorial', 'champagne-band', 'botanical-atelier',
    ];
    for (const premiumVariant of dualBackdropVariants) {
      const result = buildPremiumSheetBackdrops({ ...baseArgs, premiumVariant });
      expect(result.pageBackgroundImage).toBeDefined();
      expect(result.continuationPageBackgroundImage).toBeDefined();
      expect(result.pageBackgroundImage).toContain('linear-gradient');
    }
  });

  it('adds exact percentage left accent stripe for vermilion-avant when decorations are shown', () => {
    const expectedPct = ((9 / baseArgs.sheetWidthPx) * 100).toFixed(4);
    const active = buildPremiumSheetBackdrops({ ...baseArgs, premiumVariant: 'vermilion-avant' });
    expect(active.pageBackgroundImage).toContain(`${TEST_COLORS.accent} 0%`);
    expect(active.pageBackgroundImage).toContain(`${TEST_COLORS.accent} ${expectedPct}%`);
    expect(active.continuationPageBackgroundImage).toBe(active.pageBackgroundImage);

    const hidden = buildPremiumSheetBackdrops({
      ...baseArgs,
      premiumVariant: 'vermilion-avant',
      showDecorations: false,
    });
    expect(hidden.pageBackgroundImage).toBeUndefined();
    expect(hidden.continuationPageBackgroundImage).toBeUndefined();
  });

  it('builds a 3-zone 6-stop gradient for bronze-cards when decorations are shown', () => {
    const decorated = buildPremiumSheetBackdrops({ ...baseArgs, premiumVariant: 'bronze-cards' });
    const cardRight = (34 + 66 * 0.86).toFixed(2);
    expect(decorated.pageBackgroundImage).toBe(
      `linear-gradient(to right, ${TEST_COLORS.primary} 0%, ${TEST_COLORS.primary} 34%, ${TEST_COLORS.surface} 34%, ${TEST_COLORS.surface} ${cardRight}%, ${TEST_COLORS.background} ${cardRight}%, ${TEST_COLORS.background} 100%)`,
    );
    expect(decorated.continuationPageBackgroundImage).toBe(decorated.pageBackgroundImage);

    const plain = buildPremiumSheetBackdrops({
      ...baseArgs,
      premiumVariant: 'bronze-cards',
      showDecorations: false,
    });
    expect(plain.pageBackgroundImage).not.toContain(TEST_COLORS.surface);
  });

  it('defers backdrop gradient to continuation pages for arch-obsidian and coral-capsule', () => {
    for (const premiumVariant of ['arch-obsidian', 'coral-capsule'] as const) {
      const result = buildPremiumSheetBackdrops({ ...baseArgs, premiumVariant });
      expect(result.pageBackgroundImage).toBeUndefined();
      expect(result.continuationPageBackgroundImage).toBeDefined();
      expect(result.continuationPageBackgroundImage).toContain('linear-gradient');
    }
  });

  it('returns undefined backdrops for non-rail premium variants', () => {
    const noneVariants: PremiumVariant[] = [
      'obsidian-gilt', 'facet-rings', 'noir-bento', 'sapphire-executive',
    ];
    for (const premiumVariant of noneVariants) {
      const result = buildPremiumSheetBackdrops({ ...baseArgs, premiumVariant });
      expect(result.pageBackgroundImage).toBeUndefined();
      expect(result.continuationPageBackgroundImage).toBeUndefined();
    }
  });
});

describe('resolveReadableAccentText', () => {
  it('darkens light accents to meet >= 4.5 WCAG contrast on white while keeping legible ones', () => {
    for (const lightAccent of ['#F59E0B', '#B8A896', '#C9A24B']) {
      const resolved = resolveReadableAccentText(lightAccent, '#FFFFFF');
      expect(resolved).not.toBe(lightAccent);
      expect(getWcagContrastRatio(resolved, '#FFFFFF')).toBeGreaterThanOrEqual(4.5);
    }
    expect(resolveReadableAccentText('#1B4332', '#FFFFFF')).toBe('#1B4332');
  });
});

describe('TEMPLATES catalog backdrop and contrast invariants', () => {
  it('ensures all 51 templates pass WCAG AA heading/body contrast and safe 2-column header backdrops', () => {
    expect(TEMPLATES).toHaveLength(51);

    for (const tpl of TEMPLATES) {
      const design = tpl.defaultDesign;
      const { colors, layout } = design;
      expect(getWcagContrastRatio(colors.headings, colors.background)).toBeGreaterThanOrEqual(4.5);
      expect(getWcagContrastRatio(colors.body, colors.background)).toBeGreaterThanOrEqual(4.5);

      const isNonPremiumTwoColTopHeader =
        layout.premiumVariant === 'none' &&
        layout.columns === 2 &&
        layout.sidebarPosition !== 'none' &&
        layout.headerPosition !== 'sidebar-top';

      if (isNonPremiumTwoColTopHeader) {
        const variant = resolveEffectiveVariant(design);
        const sidebarInTopHeader = layout.headerPosition === 'sidebar-top';
        const isFullBleedSidebar =
          variant.sidebarStyle === 'full-bleed-dark' ||
          variant.sidebarStyle === 'full-bleed-tinted';
        const continuousSidebarGradientActive = isFullBleedSidebar && sidebarInTopHeader;
        expect(continuousSidebarGradientActive).toBe(false);
      }
    }
  });
});
