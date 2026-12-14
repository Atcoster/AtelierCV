import type { CVDesignConfig } from '@/types';
import { resolveEffectiveVariant } from '@/components/cv-renderer/core/layout-partition';
import { isDarkHexBg } from './style';

export interface VisualLayoutPlan {
  isTwoColumn: boolean;
  sidebarSide: 'left' | 'right';
  sidebarPercent: number;
  sidebarFillHex?: string;
  mainFillHex?: string;
  hasTopBanner: boolean;
  bannerFillHex?: string;
}

const DARK_HEADER_VARIANTS = new Set(['obsidian-gilt', 'sapphire-executive', 'noir-bento']);
const DARK_SIDEBAR_VARIANTS = new Set([
  'maritime-arch',
  'aurelia-split',
  'baxter-rail',
  'horizon-ribbon',
  'arch-obsidian',
  'bronze-cards',
  'vital-teal',
  'coral-capsule',
]);

/** Computes DOCX column layout, fill shading, and banner strategy from CVDesignConfig. */
export function resolveVisualLayoutPlan(design: CVDesignConfig): VisualLayoutPlan {
  const { layout, colors } = design;
  const variant = resolveEffectiveVariant(design);
  const pv = layout.premiumVariant;

  const isTwoColumn =
    (layout.columns === 2 || layout.sidebarPosition === 'left' || layout.sidebarPosition === 'right') &&
    layout.sidebarPosition !== 'none' &&
    pv !== 'obsidian-gilt' &&
    pv !== 'sapphire-executive';

  const sidebarSide: 'left' | 'right' = layout.sidebarPosition === 'right' ? 'right' : 'left';
  const sidebarPercent = Math.min(45, Math.max(26, layout.columnWidth?.sidebarPercent || 34));

  let sidebarFillHex: string | undefined;
  if (variant.sidebarStyle === 'full-bleed-dark' || (pv && DARK_SIDEBAR_VARIANTS.has(pv))) {
    sidebarFillHex = colors.primary;
  } else if (variant.sidebarStyle === 'full-bleed-tinted' || variant.sidebarStyle === 'tinted') {
    sidebarFillHex = colors.surface;
  } else if (isDarkHexBg(colors.background)) {
    sidebarFillHex = colors.surface;
  }

  const mainFillHex = isDarkHexBg(colors.background) ? colors.background : undefined;

  const hs = variant.headerStyle;
  const hasTopBanner =
    hs === 'full-bleed-banner' ||
    hs === 'two-tone-banner' ||
    hs === 'full-width-band' ||
    hs === 'split-contact-bar' ||
    pv === 'obsidian-gilt' ||
    pv === 'sapphire-executive' ||
    pv === 'horizon-ribbon' ||
    pv === 'maritime-arch';

  let bannerFillHex: string | undefined;
  if (hasTopBanner) {
    if (pv === 'horizon-ribbon') {
      bannerFillHex = colors.accent;
    } else if (
      hs === 'full-bleed-banner' ||
      hs === 'full-width-band' ||
      (pv && DARK_HEADER_VARIANTS.has(pv))
    ) {
      bannerFillHex = colors.primary;
    } else if (hs === 'two-tone-banner') {
      bannerFillHex = colors.surface;
    }
  }

  return {
    isTwoColumn,
    sidebarSide,
    sidebarPercent,
    sidebarFillHex,
    mainFillHex,
    hasTopBanner,
    bannerFillHex,
  };
}
