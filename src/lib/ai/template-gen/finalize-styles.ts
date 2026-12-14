import type { CVDesignConfig, HeaderStyleOption, SidebarStyleOption } from '@/types';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import { isBannerSplitCloneHints, resolveBannerSplitSidebarPercent } from '../template-clone-layout';
import type { ReferenceVisualHints } from '../template-variations';
import { resolveArchCloneSidebarPercent, type VisualCloneMode } from '../template-visual-matcher';
import type { AiTemplateDraft, TemplateDensity } from './draft-schema';
import { STANDARD_SECTION_ORDER } from './types';

function pickNonAuto<T extends string>(draftVal: T | undefined, baseVal: T, variantVal: T): T {
  if (draftVal && draftVal !== 'auto') return draftVal;
  if (baseVal && baseVal !== 'auto') return baseVal;
  return variantVal;
}

/** Applies compact or airy density constraints onto a finalized CVDesignConfig. */
export function applyDensityToDesign(
  design: CVDesignConfig,
  density: TemplateDensity,
): CVDesignConfig {
  if (density === 'compact') {
    return {
      ...design,
      layout: {
        ...design.layout,
        marginsMm: {
          top: Math.min(design.layout.marginsMm.top, 11),
          right: Math.min(design.layout.marginsMm.right, 11),
          bottom: Math.min(design.layout.marginsMm.bottom, 11),
          left: Math.min(design.layout.marginsMm.left, 11),
        },
        sectionSpacingPx: Math.min(design.layout.sectionSpacingPx, 11),
        elementSpacingPx: Math.min(design.layout.elementSpacingPx, 5),
      },
      typography: {
        ...design.typography,
        fontSizePt: Math.min(design.typography.fontSizePt, 9.3),
        lineHeight: Math.min(design.typography.lineHeight, 1.36),
      },
    };
  }

  if (density === 'airy') {
    return {
      ...design,
      layout: {
        ...design.layout,
        marginsMm: {
          top: Math.max(design.layout.marginsMm.top, 16),
          right: Math.max(design.layout.marginsMm.right, 16),
          bottom: Math.max(design.layout.marginsMm.bottom, 16),
          left: Math.max(design.layout.marginsMm.left, 16),
        },
        sectionSpacingPx: Math.max(design.layout.sectionSpacingPx, 18),
        elementSpacingPx: Math.max(design.layout.elementSpacingPx, 9),
      },
      typography: {
        ...design.typography,
        fontSizePt: Math.max(design.typography.fontSizePt, 10.1),
        lineHeight: Math.max(design.typography.lineHeight, 1.48),
      },
    };
  }

  return design;
}

/** Resolves explicit non-'auto' layout, divider, skill, bullet, icon, and column-width styles. */
export function resolveFinalStyles(params: {
  draft: AiTemplateDraft;
  baseDesign: CVDesignConfig;
  baseVariant: ResolvedTemplateVariantStyle;
  isDiagonalClone: boolean;
  isArchClone?: boolean;
  cloneMode?: VisualCloneMode;
  visualHints?: ReferenceVisualHints;
}) {
  const { draft, baseDesign, baseVariant, isDiagonalClone, isArchClone = false, cloneMode = 'exact-clone', visualHints } = params;
  const flags = draft.promptOverrideFlags;
  const univ = cloneMode !== 'same-colors-fresh-layout' ? visualHints?.universalClone : undefined;
  const isBannerClone = !univ && isBannerSplitCloneHints(visualHints);
  const lockArchLayout = !univ && isArchClone && cloneMode !== 'same-colors-fresh-layout';
  const lockBannerLayout = isBannerClone && cloneMode !== 'same-colors-fresh-layout';
  const lockStructured = lockArchLayout || lockBannerLayout;

  const resolvedHeaderStyle: HeaderStyleOption =
    flags?.header && draft.headerStyle && draft.headerStyle !== 'auto'
      ? draft.headerStyle
      : lockStructured
        ? 'auto'
        : isDiagonalClone
          ? 'ribbon-accent'
          : pickNonAuto(draft.headerStyle, baseDesign.layout.headerStyle, baseVariant.headerStyle);

  const resolvedSidebarStyle: SidebarStyleOption =
    flags?.sidebar && draft.sidebarStyle && draft.sidebarStyle !== 'auto'
      ? draft.sidebarStyle
      : lockStructured || isDiagonalClone
        ? 'full-bleed-dark'
        : pickNonAuto(draft.sidebarStyle, baseDesign.layout.sidebarStyle, baseVariant.sidebarStyle);

  const resolvedDividerStyle =
    flags?.divider && draft.dividerStyle && draft.dividerStyle !== 'auto'
      ? draft.dividerStyle
      : lockStructured || isDiagonalClone
        ? 'hairline'
        : pickNonAuto(draft.dividerStyle, baseDesign.icons.dividerStyle, baseVariant.dividerStyle);

  const resolvedSkillStyle =
    flags?.skill && draft.skillStyle && draft.skillStyle !== 'auto'
      ? draft.skillStyle
      : univ
        ? univ.skillStyle
        : lockStructured
          ? 'knob-slider'
          : pickNonAuto(draft.skillStyle, baseDesign.icons.skillStyle, baseVariant.skillStyle);

  const resolvedLanguageStyle = lockStructured || univ
    ? 'rings'
    : baseDesign.icons.languageStyle !== 'auto'
      ? baseDesign.icons.languageStyle
      : baseVariant.languageStyle;

  const resolvedBulletStyle =
    flags?.bullet && draft.bulletStyle && draft.bulletStyle !== 'auto'
      ? draft.bulletStyle
      : lockStructured || univ
        ? 'disc'
        : isDiagonalClone
          ? 'chevron'
          : pickNonAuto(draft.bulletStyle, baseDesign.icons.bulletStyle, baseVariant.bulletStyle);

  const showContactIcons =
    flags?.icons && draft.showContactIcons !== undefined
      ? draft.showContactIcons
      : lockStructured || isDiagonalClone || Boolean(univ)
        ? true
        : draft.showContactIcons ?? (baseDesign.icons.showContactIcons || baseVariant.showContactIcons);

  const showSectionIcons =
    flags?.icons && draft.showSectionIcons !== undefined
      ? draft.showSectionIcons
      : univ
        ? true
        : lockStructured || isDiagonalClone
          ? lockBannerLayout
          : draft.showSectionIcons ?? (baseDesign.icons.showSectionIcons || baseVariant.showSectionIcons);

  const resolvedIconStyle =
    flags?.icons && draft.iconStyle
      ? draft.iconStyle
      : lockStructured || isDiagonalClone || Boolean(univ)
        ? 'solid-accent'
        : draft.iconStyle ??
          (baseDesign.icons.style !== 'none'
            ? baseDesign.icons.style
            : showContactIcons || showSectionIcons
              ? baseVariant.iconStyle !== 'none' ? baseVariant.iconStyle : 'minimal'
              : 'none');

  const sectionOrder = !lockStructured && !univ && draft.sectionOrder && draft.sectionOrder.length > 0
    ? Array.from(new Set([...draft.sectionOrder, ...STANDARD_SECTION_ORDER]))
    : baseDesign.sectionOrder;

  const atsFriendlyMode = lockStructured || isDiagonalClone || Boolean(univ)
    ? false
    : draft.columns === 2 && draft.atsFriendlyMode !== true
      ? false
      : draft.atsFriendlyMode ?? baseDesign.atsFriendlyMode;

  const resolvedSidebarPercent = lockArchLayout
    ? resolveArchCloneSidebarPercent(visualHints)
    : lockBannerLayout
      ? resolveBannerSplitSidebarPercent(visualHints)
      : isDiagonalClone
        ? Math.max(28, Math.min(44, Math.round(visualHints?.sidebarWidthPercent ?? 36)))
        : cloneMode !== 'same-colors-fresh-layout' && baseDesign.layout.columns === 2 && visualHints?.sidebarWidthPercent !== undefined
          ? Math.max(28, Math.min(44, Math.round(visualHints.sidebarWidthPercent)))
          : undefined;

  const resolvedColumnWidth =
    resolvedSidebarPercent !== undefined
      ? { mainPercent: 100 - resolvedSidebarPercent, sidebarPercent: resolvedSidebarPercent }
      : baseDesign.layout.columnWidth;

  return {
    resolvedHeaderStyle,
    resolvedSidebarStyle,
    resolvedDividerStyle,
    resolvedSkillStyle,
    resolvedLanguageStyle,
    resolvedBulletStyle,
    showContactIcons,
    showSectionIcons,
    resolvedIconStyle,
    sectionOrder,
    atsFriendlyMode,
    resolvedColumnWidth,
  };
}
