import { CVDesignConfigSchema, type CVDesignConfig } from '@/types';
import { getTemplateById, getTemplateVariantStyle, type TemplateCategory } from '@/lib/templates';
import { buildCloneLayoutFromHints, isBannerSplitCloneHints } from '../template-clone-layout';
import { isDiagonalCloneHints, type ReferenceVisualHints } from '../template-variations';
import { isBaxterRailCloneHints, isInterlockingArchCloneHints, isUniversalCloneHints, resolveVisualCloneMode } from '../template-visual-matcher';
import type { AiTemplateDraft } from './draft-schema';
import { resolveFinalColors } from './finalize-colors';
import { applyDensityToDesign, resolveFinalStyles } from './finalize-styles';
import { sanitizeBaseTemplateId, sanitizeFont } from './sanitize';

const UNIV_SKILL_STYLES = new Set(['competence-bars', 'knob-slider', 'dot-meter', 'subtle-pills']);

function resolvePhotoSettings(
  draft: AiTemplateDraft,
  baseDesign: CVDesignConfig,
  baseSupportsPhoto: boolean,
  resolvedFrame: CVDesignConfig['photoSettings']['frame'],
  accentColor: string,
  modes: { univ: boolean; arch: boolean; banner: boolean; baxter: boolean; diag: boolean },
  visualHints?: ReferenceVisualHints,
): CVDesignConfig['photoSettings'] {
  const { univ, arch, banner, baxter, diag } = modes;
  let basePhoto: CVDesignConfig['photoSettings'] = {
    ...baseDesign.photoSettings,
    enabled: diag ? true : visualHints?.hasPhoto && baseSupportsPhoto ? true : baseDesign.photoSettings.enabled,
    frame: resolvedFrame,
    borderColor: accentColor,
  };
  if (univ) {
    const slot = visualHints?.universalClone?.photoSlot;
    basePhoto = {
      ...baseDesign.photoSettings,
      enabled: Boolean(slot),
      frame: slot?.frame ?? 'circle',
      sizePx: 120,
      borderWidthPx: slot?.borderWidthPx ?? 3,
      borderColor: slot?.borderHex ?? '#FFFFFF',
      alignment: visualHints?.photoPosition === 'top-right' ? 'right' : 'left',
    };
  } else if (arch || banner) {
    basePhoto = {
      ...baseDesign.photoSettings,
      enabled: true,
      frame: banner ? (visualHints?.photoFrame === 'circle' ? 'circle' : 'square') : 'arch-bottom',
      sizePx: banner ? 124 : 148,
      borderWidthPx: 6,
      borderColor: '#FFFFFF',
      alignment: visualHints?.photoPosition === 'top-left' ? 'left' : 'right',
    };
  } else if (baxter) {
    basePhoto = { ...baseDesign.photoSettings, enabled: true, frame: 'circle', sizePx: 112, borderWidthPx: 4, borderColor: '#FFFFFF' };
  }

  if (!draft.promptOverrideFlags?.photo) return basePhoto;
  const enabled = draft.photoEnabled ?? basePhoto.enabled;
  const frame = draft.photoFrame ?? (enabled ? (basePhoto.frame === 'none' ? 'circle' : basePhoto.frame) : 'none');
  return { ...basePhoto, enabled, frame };
}

/** Merges and validates a draft into a complete, contrast-checked, font-sanitized `CVDesignConfig`. */
export function finalizeDesignFromDraft(
  draft: AiTemplateDraft,
  preferredBaseTemplateId?: string,
  visualHints?: ReferenceVisualHints,
  variationSeed = 0,
): { baseTemplateId: string; category: TemplateCategory; designConfig: CVDesignConfig } {
  const isUniversalClone = isUniversalCloneHints(visualHints);
  const isArchClone = isInterlockingArchCloneHints(visualHints);
  const isBannerClone = !isUniversalClone && isBannerSplitCloneHints(visualHints);
  const isBaxterClone = isBaxterRailCloneHints(visualHints);
  const isDiagonalClone = isDiagonalCloneHints(visualHints);
  const cloneMode = resolveVisualCloneMode(visualHints, variationSeed);
  const lockUniversalLayout = isUniversalClone && cloneMode !== 'same-colors-fresh-layout';
  const lockArchLayout = isArchClone && cloneMode !== 'same-colors-fresh-layout';
  const lockBannerLayout = isBannerClone && cloneMode !== 'same-colors-fresh-layout';
  const lockBaxterLayout = isBaxterClone && cloneMode !== 'same-colors-fresh-layout';
  const lockArchFonts = (lockUniversalLayout || lockArchLayout || lockBannerLayout) && cloneMode === 'exact-clone';
  const baseTemplateId = lockUniversalLayout || lockBaxterLayout
    ? 'premium-baxter-rail'
    : lockArchLayout
      ? 'premium-maritime-arch'
      : isDiagonalClone
        ? 'premium-aurelia-split'
        : sanitizeBaseTemplateId(draft.baseTemplateId, preferredBaseTemplateId);
  const baseTemplate = getTemplateById(baseTemplateId);
  const baseDesign = structuredClone(baseTemplate.defaultDesign);
  const baseVariant = getTemplateVariantStyle(baseTemplate.id);

  const colors = resolveFinalColors({ draft, baseDesign, isDiagonalClone, isArchClone, cloneMode, visualHints });
  const styles = resolveFinalStyles({ draft, baseDesign, baseVariant, isDiagonalClone, isArchClone, cloneMode, visualHints });
  const overrideFonts = Boolean(draft.promptOverrideFlags?.fonts);
  const headingFont = (lockArchFonts || isDiagonalClone) && !overrideFonts
    ? 'Montserrat'
    : sanitizeFont(draft.typography.headingFont, baseDesign.typography.headingFont);
  const bodyFont = (lockArchFonts || isDiagonalClone) && !overrideFonts
    ? 'Plus Jakarta Sans'
    : sanitizeFont(draft.typography.bodyFont, baseDesign.typography.bodyFont);
  const monoFont = sanitizeFont(draft.typography.monoFont, baseDesign.typography.monoFont);

  const resolvedColumns: 1 | 2 = lockUniversalLayout
    ? (visualHints?.universalClone?.columns ?? 2)
    : lockBannerLayout ? 2 : (draft.columns ?? baseDesign.layout.columns);
  const resolvedSidebarPosition: 'left' | 'right' | 'none' = lockUniversalLayout
    ? (visualHints?.sidebarPosition === 'right' ? 'right' : 'left')
    : lockBannerLayout
      ? (visualHints?.sidebarPosition === 'left' ? 'left' : 'right')
      : resolvedColumns === 1
        ? 'none'
        : draft.sidebarPosition && draft.sidebarPosition !== 'none'
          ? draft.sidebarPosition
          : baseDesign.layout.sidebarPosition !== 'none' ? baseDesign.layout.sidebarPosition : 'left';
  const resolvedColumnWidth = resolvedColumns === 1
    ? { mainPercent: 100, sidebarPercent: 0 }
    : styles.resolvedColumnWidth.sidebarPercent === 0 ? { mainPercent: 66, sidebarPercent: 34 } : styles.resolvedColumnWidth;

  const resolvedFrame = lockArchLayout
    ? 'arch-bottom'
    : isDiagonalClone
      ? (visualHints?.photoFrame === 'circle' ? 'circle' : 'rounded')
      : cloneMode === 'same-colors-fresh-layout'
        ? baseDesign.photoSettings.frame
        : (visualHints?.photoFrame === 'rounded-square' ? 'rounded' : visualHints?.photoFrame) ?? baseDesign.photoSettings.frame;

  const resolvedUniversalClone = lockUniversalLayout && visualHints?.universalClone
    ? {
        ...visualHints.universalClone,
        ...(draft.promptOverrideFlags?.skill && UNIV_SKILL_STYLES.has(styles.resolvedSkillStyle)
          ? { skillStyle: styles.resolvedSkillStyle as 'competence-bars' | 'knob-slider' | 'dot-meter' | 'subtle-pills' }
          : {}),
        ...(draft.promptOverrideFlags?.photo && draft.photoEnabled === false
          ? { photoSlot: undefined }
          : draft.promptOverrideFlags?.photo && draft.photoFrame && draft.photoFrame !== 'none' && visualHints.universalClone.photoSlot
            ? { photoSlot: { ...visualHints.universalClone.photoSlot, frame: draft.photoFrame } }
            : {}),
      }
    : undefined;

  let merged: CVDesignConfig = {
    ...baseDesign,
    templateId: baseTemplateId,
    layout: {
      ...baseDesign.layout,
      columns: resolvedColumns,
      sidebarPosition: resolvedSidebarPosition,
      columnWidth: resolvedColumnWidth,
      headerStyle: styles.resolvedHeaderStyle,
      sidebarStyle: styles.resolvedSidebarStyle,
      premiumVariant: styles.atsFriendlyMode ? 'none' : lockUniversalLayout ? 'universal-clone' : lockArchLayout ? 'maritime-arch' : lockBannerLayout ? 'composable-clone' : baseDesign.layout.premiumVariant,
    },
    typography: {
      ...baseDesign.typography,
      headingFont,
      bodyFont,
      monoFont,
      sectionHeadingTransform: (lockArchLayout || lockBannerLayout || isDiagonalClone) && !draft.promptOverrideFlags?.headingTransform
        ? 'uppercase'
        : draft.typography.sectionHeadingTransform ?? baseDesign.typography.sectionHeadingTransform,
      alignment: draft.typography.alignment ?? baseDesign.typography.alignment,
    },
    colors,
    icons: {
      ...baseDesign.icons,
      style: styles.atsFriendlyMode ? 'none' : styles.resolvedIconStyle,
      showContactIcons: styles.atsFriendlyMode ? false : styles.showContactIcons,
      showSectionIcons: styles.atsFriendlyMode ? false : styles.showSectionIcons,
      dividerStyle: styles.resolvedDividerStyle,
      skillStyle: styles.resolvedSkillStyle,
      languageStyle: styles.resolvedLanguageStyle,
      bulletStyle: styles.resolvedBulletStyle,
    },
    photoSettings: resolvePhotoSettings(
      draft, baseDesign, baseTemplate.supportsPhoto, resolvedFrame, colors.accent,
      { univ: lockUniversalLayout, arch: lockArchLayout, banner: lockBannerLayout, baxter: lockBaxterLayout, diag: isDiagonalClone },
      visualHints,
    ),
    sectionOrder: styles.sectionOrder,
    atsFriendlyMode: styles.atsFriendlyMode,
    cloneLayout: lockBannerLayout && visualHints
      ? {
          ...buildCloneLayoutFromHints(visualHints, colors.accent),
          ...(cloneMode === 'same-shape-fresh-palette' ? { contactStripHex: undefined, photoFrameBorderHex: undefined } : {}),
        }
      : undefined,
    universalClone: resolvedUniversalClone,
  };

  merged = applyDensityToDesign(merged, draft.density ?? 'balanced');
  if (isDiagonalClone || lockBannerLayout) {
    merged = { ...merged, layout: { ...merged.layout, marginsMm: lockBannerLayout ? { top: 10, right: 12, bottom: 12, left: 12 } : { top: 12, right: 12, bottom: 12, left: 12 } } };
  }

  return { baseTemplateId, category: draft.category, designConfig: CVDesignConfigSchema.parse(merged) };
}
