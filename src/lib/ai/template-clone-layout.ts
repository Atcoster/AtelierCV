import { z } from 'zod';
import { UniversalCloneSpecSchema, type CloneLayoutSpec } from '@/types';

const HEX_RE = /^#[0-9A-Fa-f]{6}$/;

export const ReferenceVisualHintsSchema = z.object({
  primaryHex: z.string().regex(HEX_RE).optional(),
  accentHex: z.string().regex(HEX_RE).optional(),
  accentCardHex: z.string().regex(HEX_RE).optional(),
  topBannerHex: z.string().regex(HEX_RE).optional(),
  contactStripHex: z.string().regex(HEX_RE).optional(),
  photoFrameBorderHex: z.string().regex(HEX_RE).optional(),
  isDarkCanvas: z.boolean().optional(),
  hasTopBanner: z.boolean().optional(),
  sidebarStartsBelowBanner: z.boolean().optional(),
  sidebarPosition: z.enum(['left', 'right', 'none']).optional(),
  sidebarWidthPercent: z.number().min(28).max(44).optional(),
  hasDarkSidebar: z.boolean().optional(),
  sidebarBgHex: z.string().regex(HEX_RE).optional(),
  hasHeaderInSidebar: z.boolean().optional(),
  hasPhoto: z.boolean().optional(),
  hasTopRightPhoto: z.boolean().optional(),
  photoPosition: z.enum(['top-right', 'top-left', 'sidebar-top', 'none']).optional(),
  sidebarStartsMidPage: z.boolean().optional(),
  hasAccentSkillsBlock: z.boolean().optional(),
  hasInterlockingArchLayout: z.boolean().optional(),
  hasBaxterRailLayout: z.boolean().optional(),
  hasSidebarAccentCrown: z.boolean().optional(),
  hasDiagonalCrown: z.boolean().optional(),
  hasSidebarBottomBand: z.boolean().optional(),
  photoFrame: z.enum(['none', 'circle', 'rounded', 'square', 'rounded-square', 'arch-bottom']).optional(),
  density: z.enum(['compact', 'balanced', 'airy']).optional(),
  universalClone: UniversalCloneSpecSchema.optional(),
  fusionSourceCount: z.number().int().min(1).max(4).optional(),
});

export type ReferenceVisualHints = z.infer<typeof ReferenceVisualHintsSchema>;

export interface BannerSplitHintShape {
  hasTopBanner?: boolean;
  sidebarStartsBelowBanner?: boolean;
  sidebarPosition?: 'left' | 'right' | 'none';
  hasDarkSidebar?: boolean;
  photoPosition?: 'top-right' | 'top-left' | 'sidebar-top' | 'none';
  topBannerHex?: string;
  contactStripHex?: string;
  photoFrameBorderHex?: string;
  sidebarBgHex?: string;
  sidebarWidthPercent?: number;
  primaryHex?: string;
  accentHex?: string;
}

/** Returns true when visual hints describe a full-width top banner above a 2-column split body. */
export function isBannerSplitCloneHints(hints?: BannerSplitHintShape): boolean {
  return Boolean(
    hints?.hasTopBanner &&
      hints?.sidebarStartsBelowBanner &&
      (hints.sidebarPosition === 'right' || hints.sidebarPosition === 'left'),
  );
}

/** Resolves clamped sidebar width percentage for banner-split clones. */
export function resolveBannerSplitSidebarPercent(hints?: BannerSplitHintShape): number {
  return Math.max(38, Math.min(41, Math.round(hints?.sidebarWidthPercent ?? 41)));
}

/** Resolves high-contrast rail (primary) + banner (accent) colors from banner-split visual hints. */
export function resolveBannerSplitPalette(hints?: BannerSplitHintShape): {
  primary: string;
  accent: string;
} {
  const sidebarHex = hints?.sidebarBgHex && HEX_RE.test(hints.sidebarBgHex)
    ? hints.sidebarBgHex.toUpperCase()
    : undefined;
  const primaryCandidate = hints?.primaryHex && HEX_RE.test(hints.primaryHex)
    ? hints.primaryHex.toUpperCase()
    : undefined;
  const primary = sidebarHex ?? primaryCandidate ?? '#0C3354';

  const bannerHex = hints?.topBannerHex && HEX_RE.test(hints.topBannerHex)
    ? hints.topBannerHex.toUpperCase()
    : undefined;
  const accentCandidate = hints?.accentHex && HEX_RE.test(hints.accentHex)
    ? hints.accentHex.toUpperCase()
    : undefined;
  const rawAccent = bannerHex ?? (accentCandidate && accentCandidate !== primary ? accentCandidate : primaryCandidate);
  const accent = rawAccent && rawAccent !== primary ? rawAccent : '#B3774B';

  return { primary, accent };
}

/** Builds a dynamic CloneLayoutSpec matching detected full-banner + lower-split pixel geometry. */
export function buildCloneLayoutFromHints(hints: BannerSplitHintShape, overrideBannerHex?: string): CloneLayoutSpec {
  const sidebarSide = hints.sidebarPosition === 'left' ? 'left' : 'right';
  const photoPosition = hints.photoPosition ?? (sidebarSide === 'left' ? 'top-left' : 'top-right');
  const topBannerHex =
    overrideBannerHex && HEX_RE.test(overrideBannerHex)
      ? overrideBannerHex.toUpperCase()
      : hints.topBannerHex && HEX_RE.test(hints.topBannerHex)
        ? hints.topBannerHex.toUpperCase()
        : undefined;
  const contactStripHex =
    hints.contactStripHex && HEX_RE.test(hints.contactStripHex)
      ? hints.contactStripHex.toUpperCase()
      : undefined;
  const photoFrameBorderHex =
    hints.photoFrameBorderHex && HEX_RE.test(hints.photoFrameBorderHex)
      ? hints.photoFrameBorderHex.toUpperCase()
      : undefined;

  return {
    topZone: 'colored-banner',
    topBannerIncludesSkills: true,
    contactStripBelowBanner: true,
    sidebarSide,
    sidebarStartsBelowBanner: true,
    sidebarDark: hints.hasDarkSidebar !== false,
    photoPosition,
    photoCornerAccent: true,
    sectionHeaderStyle: 'solid-bar',
    numberedEntries: true,
    languageBoxGrid: true,
    hobbyGrid2x2: true,
    referenceCards: true,
    bottomCornerWatermark: true,
    ...(topBannerHex ? { topBannerHex } : {}),
    ...(contactStripHex ? { contactStripHex } : {}),
    ...(photoFrameBorderHex ? { photoFrameBorderHex } : {}),
  };
}
