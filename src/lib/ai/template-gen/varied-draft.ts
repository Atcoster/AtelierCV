import { getTemplateById } from '@/lib/templates';
import { isBannerSplitCloneHints } from '../template-clone-layout';
import {
  buildColorsWithVisualHints,
  isDiagonalCloneHints,
  selectVariedSelection,
  type MultilingualIntent,
} from '../template-variations';
import {
  CURATED_CLONE_FONTS,
  isBaxterRailCloneHints,
  isInterlockingArchCloneHints,
  isUniversalCloneHints,
  resolveVisualCloneMode,
  type VisualCloneMode,
} from '../template-visual-matcher';
import type { AiTemplateDraft, TemplateDensity } from './draft-schema';
import { applyDirectivesToDraft, parsePromptDirectives, type PromptStyleDirectives } from './prompt-directives';
import { relativeLuminance } from './sanitize';
import { TEMPLATE_ID_SET, type GenerateAiCvTemplateInput } from './types';

const SHORT_CLONE_LABELS: Record<string, string> = {
  'premium-baxter-rail': 'Baxter Rail',
  'premium-bronze-cards': 'Bronze Cards',
  'premium-facet-rings': 'Facet Rings',
};

function formatCloneName(
  tplId: string,
  tplName: string,
  isUniversalClone: boolean,
  isArchClone: boolean,
  isBannerClone: boolean,
  isBaxterClone: boolean,
  cloneMode: VisualCloneMode,
  variationSeed: number,
): string {
  const vNum = variationSeed + 1;
  if (cloneMode === 'same-shape-fresh-palette') {
    const baseLabel = isUniversalClone ? 'Visual Shape' : isArchClone ? 'Maritime Arch' : isBannerClone ? 'Banner Split' : isBaxterClone ? 'Baxter Rail' : tplName.replace(/\s+Studio$/i, '');
    return `${baseLabel} · Palette v${vNum}`;
  }
  if (cloneMode === 'same-colors-fresh-layout') {
    const label = SHORT_CLONE_LABELS[tplId] ?? tplName.replace(/\s+Studio$/i, '');
    return `${label} · Image Colors v${vNum}`;
  }
  if (isUniversalClone) return 'Visual Shape Clone';
  if (isArchClone) return 'Maritime Arch Clone';
  if (isBannerClone) return 'Editorial Banner Clone';
  if (isBaxterClone) return 'Baxter Rail Clone';
  return /\bStudio$/i.test(tplName) ? tplName : `${tplName} Studio`;
}

/** Builds a varied or visual-reference-locked draft when variationSeed, exclusions, or visualHints are present. */
export function buildVariedOrVisualDraft(
  input: GenerateAiCvTemplateInput,
  intent: MultilingualIntent,
  directives?: PromptStyleDirectives,
): AiTemplateDraft {
  const resolvedDirectives = directives ?? parsePromptDirectives(input.prompt, { hasVisualHints: Boolean(input.visualHints) });
  const variationSeed = input.variationSeed ?? 0;
  const excludeIds = input.excludeBaseTemplateIds ?? [];
  const visualHints = input.visualHints;
  const { wantsCompact, wantsAiry, wantsIcons, wantsNoIcons } = intent;

  const varied = selectVariedSelection({
    intent,
    visualHints,
    preferredBaseTemplateId: input.preferredBaseTemplateId,
    excludeIds,
    variationSeed,
    templateIdSet: TEMPLATE_ID_SET,
    layoutFilter: visualHints
      ? undefined
      : {
          columns: resolvedDirectives.columns,
          sidebarPosition: resolvedDirectives.sidebarPosition,
          darkCanvas: resolvedDirectives.darkCanvas,
        },
  });
  const variedTpl = getTemplateById(varied.baseTemplateId);
  const isUniversalClone = isUniversalCloneHints(visualHints);
  const isArchClone = isInterlockingArchCloneHints(visualHints);
  const isBannerClone = !isUniversalClone && isBannerSplitCloneHints(visualHints);
  const isBaxterClone = isBaxterRailCloneHints(visualHints);
  const cloneMode = resolveVisualCloneMode(visualHints, variationSeed);
  const lockUniversalLayout = isUniversalClone && cloneMode !== 'same-colors-fresh-layout';
  const lockArchLayout = isArchClone && cloneMode !== 'same-colors-fresh-layout';
  const lockBannerLayout = isBannerClone && cloneMode !== 'same-colors-fresh-layout';
  const lockBaxterLayout = isBaxterClone && cloneMode !== 'same-colors-fresh-layout';

  const fusionCount = visualHints?.fusionSourceCount ?? 0;
  const isFusion = fusionCount >= 2;
  let name = isFusion
    ? (variationSeed === 0 ? 'Multi-Image Fusion' : `Fusion Blend v${variationSeed + 1}`)
    : formatCloneName(varied.baseTemplateId, variedTpl.name, isUniversalClone, isArchClone, isBannerClone, isBaxterClone, cloneMode, variationSeed);
  const description = isFusion
    ? `Combined CV template fusing the best layout, palette, and detail styles from ${fusionCount} reference images.`
    : visualHints
      ? `Visual-reference CV composition adapted from ${variedTpl.name} with extracted palette harmony.`
      : variedTpl.description;

  const colors = buildColorsWithVisualHints(
    variedTpl.defaultDesign.colors,
    varied.palettePreset,
    visualHints,
    variationSeed,
  );
  const cleanRole = input.targetRole?.trim().replace(/\s+/g, ' ');
  if (!visualHints && cleanRole && cleanRole.length <= 36 && !name.toLowerCase().includes(cleanRole.toLowerCase())) {
    name = `${varied.palettePreset.label} ${cleanRole}`.slice(0, 80);
  }

  const density: TemplateDensity = wantsCompact
    ? 'compact'
    : wantsAiry
      ? 'airy'
      : visualHints?.density ?? 'balanced';

  const isCrownClone = Boolean((visualHints?.hasSidebarAccentCrown || isDiagonalCloneHints(visualHints)) && !lockUniversalLayout && !lockBannerLayout && !lockBaxterLayout && cloneMode !== 'same-colors-fresh-layout');
  const crownOrder: AiTemplateDraft['sectionOrder'] = isCrownClone
    ? ['summary', 'education', 'workExperience', 'projects', 'skills', 'languages', 'keyAchievements', 'certifications']
    : undefined;
  const lockCloneIcons = lockUniversalLayout || lockArchLayout || lockBannerLayout || lockBaxterLayout || isCrownClone;
  const iconStyle = lockCloneIcons ? 'solid-accent' : wantsIcons ? 'minimal' : wantsNoIcons ? 'none' : undefined;
  const showContactIcons = lockCloneIcons ? true : wantsIcons ? true : wantsNoIcons ? false : undefined;
  const showSectionIcons = lockUniversalLayout || lockBaxterLayout ? true : lockCloneIcons ? false : wantsIcons ? true : wantsNoIcons ? false : undefined;

  const fusionFontPair = isFusion && variationSeed > 0
    ? CURATED_CLONE_FONTS[(variationSeed - 1) % CURATED_CLONE_FONTS.length]!
    : undefined;

  const draft: AiTemplateDraft = {
    name,
    description,
    category: varied.category,
    baseTemplateId: varied.baseTemplateId,
    density,
    colors,
    typography: {
      headingFont: fusionFontPair ? fusionFontPair[0] : varied.headingFont,
      bodyFont: fusionFontPair ? fusionFontPair[1] : varied.bodyFont,
      monoFont: 'JetBrains Mono',
      sectionHeadingTransform: 'uppercase',
      alignment: 'left',
    },
    headerStyle: varied.headerStyle,
    sidebarStyle: varied.sidebarStyle,
    dividerStyle: varied.dividerStyle,
    skillStyle: lockUniversalLayout ? (visualHints?.universalClone?.skillStyle ?? 'competence-bars') : lockArchLayout || lockBannerLayout ? 'knob-slider' : varied.skillStyle,
    bulletStyle: varied.bulletStyle,
    iconStyle,
    showContactIcons,
    showSectionIcons,
    atsFriendlyMode: varied.atsFriendlyMode,
    sectionOrder: crownOrder,
    promptOverrideFlags: fusionFontPair ? { fonts: true } : undefined,
  };

  const univ = cloneMode !== 'same-colors-fresh-layout' ? visualHints?.universalClone : undefined;
  const cloneHasDarkSidebar = Boolean(
    visualHints &&
      (univ
        ? relativeLuminance(univ.palette.surface) < 0.35
        : visualHints.hasDarkSidebar || lockArchLayout || lockBannerLayout || lockBaxterLayout || isCrownClone),
  );

  return applyDirectivesToDraft(draft, resolvedDirectives, {
    isVisualClone: Boolean(visualHints),
    cloneHasDarkSidebar,
    targetRole: input.targetRole,
  });
}
