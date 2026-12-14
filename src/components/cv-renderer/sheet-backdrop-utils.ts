import type { CVColorConfig, PremiumVariant } from '@/types';
import type { PageSlice } from './pagination-utils';

/** Computes a minimum document height so the final sheet reaches its card bottom. */
export function computeFullPageMinHeightPx({
  slices,
  sheetHeightPx,
  safeTopPx,
  scale,
}: {
  slices: PageSlice[];
  sheetHeightPx: number;
  safeTopPx: number;
  scale: number;
}): number {
  if (slices.length === 0) return sheetHeightPx;
  const lastSlice = slices[slices.length - 1]!;
  const safeScale = scale > 0 ? scale : 1;
  const scaledHeightPx = Math.ceil(sheetHeightPx * safeScale);
  const lastViewportTopScaled = lastSlice.pageNumber === 1 ? 0 : Math.round(safeTopPx * safeScale);
  const lastAvailableViewportHeight = Math.max(0, scaledHeightPx - lastViewportTopScaled);
  const target = lastSlice.startY + lastAvailableViewportHeight / safeScale;
  return Math.max(sheetHeightPx, Math.ceil(target * 100) / 100);
}

/** Builds a crisp 6-stop horizontal CSS gradient for an inset colored rail. */
export function buildInsetRailGradient({
  leftPct,
  rightPct,
  railColor,
  backgroundColor,
}: {
  leftPct: number;
  rightPct: number;
  railColor: string;
  backgroundColor: string;
}): string {
  const safeLeft = Math.max(0, Math.min(100, leftPct));
  const safeRight = Math.max(safeLeft, Math.min(100, rightPct));
  const l = safeLeft.toFixed(4);
  const r = safeRight.toFixed(4);
  return `linear-gradient(to right, ${backgroundColor} 0%, ${backgroundColor} ${l}%, ${railColor} ${l}%, ${railColor} ${r}%, ${backgroundColor} ${r}%, ${backgroundColor} 100%)`;
}

function buildSplitGradient(leftColor: string, rightColor: string, splitPct: number): string {
  const pct = Number(Math.max(0, Math.min(100, splitPct)).toFixed(4));
  return `linear-gradient(to right, ${leftColor} 0%, ${leftColor} ${pct}%, ${rightColor} ${pct}%, ${rightColor} 100%)`;
}

/**
 * Resolves page-1 and continuation-page full-bleed background gradients
 * for premium CV template variants.
 */
export function buildPremiumSheetBackdrops({
  premiumVariant,
  sidebarPercent,
  mainPercent,
  sheetWidthPx,
  marginLeftPx,
  marginRightPx,
  colors,
  showDecorations,
}: {
  premiumVariant: PremiumVariant;
  sidebarPercent: number;
  mainPercent: number;
  sheetWidthPx: number;
  marginLeftPx: number;
  marginRightPx: number;
  colors: CVColorConfig;
  showDecorations: boolean;
}): { pageBackgroundImage?: string; continuationPageBackgroundImage?: string } {
  const both = (grad: string) => ({
    pageBackgroundImage: grad,
    continuationPageBackgroundImage: grad,
  });

  switch (premiumVariant) {
    case 'aurelia-split':
    case 'baxter-rail':
    case 'vital-teal':
      return both(buildSplitGradient(colors.primary, colors.background, sidebarPercent));
    case 'maritime-arch':
      return {
        pageBackgroundImage: undefined,
        continuationPageBackgroundImage: buildSplitGradient(colors.primary, colors.background, sidebarPercent),
      };
    case 'horizon-ribbon':
      return both(buildSplitGradient(colors.background, colors.primary, mainPercent));
    case 'ivory-editorial':
    case 'champagne-band':
      return both(buildSplitGradient(colors.surface, colors.background, sidebarPercent));
    case 'botanical-atelier':
      return both(buildSplitGradient(colors.background, colors.surface, mainPercent));
    case 'bronze-cards': {
      const cardRight = (sidebarPercent + mainPercent * 0.86).toFixed(2);
      return both(
        showDecorations
          ? `linear-gradient(to right, ${colors.primary} 0%, ${colors.primary} ${sidebarPercent}%, ${colors.surface} ${sidebarPercent}%, ${colors.surface} ${cardRight}%, ${colors.background} ${cardRight}%, ${colors.background} 100%)`
          : buildSplitGradient(colors.primary, colors.background, sidebarPercent),
      );
    }
    case 'vermilion-avant': {
      if (!showDecorations || sheetWidthPx <= 0) {
        return { pageBackgroundImage: undefined, continuationPageBackgroundImage: undefined };
      }
      const barPct = ((9 / sheetWidthPx) * 100).toFixed(4);
      return both(
        `linear-gradient(to right, ${colors.accent} 0%, ${colors.accent} ${barPct}%, ${colors.background} ${barPct}%, ${colors.background} 100%)`,
      );
    }
    case 'arch-obsidian': {
      const safeSheetW = Math.max(1, sheetWidthPx);
      const innerW = Math.max(0, sheetWidthPx - marginLeftPx - marginRightPx);
      const railW =
        Math.max(0, innerW - 22) * (sidebarPercent / Math.max(1, sidebarPercent + mainPercent));
      return {
        pageBackgroundImage: undefined,
        continuationPageBackgroundImage: buildInsetRailGradient({
          leftPct: (marginLeftPx / safeSheetW) * 100,
          rightPct: ((marginLeftPx + railW) / safeSheetW) * 100,
          railColor: colors.primary,
          backgroundColor: colors.background,
        }),
      };
    }
    case 'coral-capsule': {
      const safeSheetW = Math.max(1, sheetWidthPx);
      const railRatio = sidebarPercent / Math.max(1, sidebarPercent + mainPercent);
      const pct = ((Math.max(0, sheetWidthPx - 20) * railRatio) / safeSheetW) * 100;
      return {
        pageBackgroundImage: undefined,
        continuationPageBackgroundImage: buildSplitGradient(colors.primary, colors.background, pct),
      };
    }
    default:
      return { pageBackgroundImage: undefined, continuationPageBackgroundImage: undefined };
  }
}

export { getWcagContrastRatio, resolveReadableAccentText } from './core/contrast-utils';
