import { getTemplateById } from '@/lib/templates';
import { detectMultilingualIntent, selectVariedSelection } from '../template-variations';
import { selectArchetypeConfig } from './archetypes';
import { COLOR_PRESETS } from './color-presets';
import type { AiTemplateDraft, TemplateDensity } from './draft-schema';
import { applyDirectivesToDraft, parsePromptDirectives } from './prompt-directives';
import { relativeLuminance } from './sanitize';
import { TEMPLATE_ID_SET, type GenerateAiCvTemplateInput } from './types';
import { buildVariedOrVisualDraft } from './varied-draft';

const SERIF_HEADINGS = ['Newsreader', 'Playfair Display', 'Merriweather', 'Lora', 'Libre Baskerville'];

/** Builds a deterministic CV template draft when external LLM generation is unavailable or bypassed. */
export function buildDeterministicTemplateDraft(input: GenerateAiCvTemplateInput): AiTemplateDraft {
  const combined = [input.prompt, input.targetRole ?? '', input.jobDescription ?? '']
    .join(' ')
    .trim();
  const lower = combined.toLowerCase();
  const variationSeed = input.variationSeed ?? 0;
  const excludeIds = input.excludeBaseTemplateIds ?? [];
  const intent = detectMultilingualIntent(lower);
  const directives = parsePromptDirectives(input.prompt, { hasVisualHints: Boolean(input.visualHints) });

  const shouldVaryOrMatchVisual = variationSeed > 0 || excludeIds.length > 0 || Boolean(input.visualHints);
  if (shouldVaryOrMatchVisual) {
    return buildVariedOrVisualDraft(input, intent, directives);
  }

  const archetype = selectArchetypeConfig(lower, intent, input.preferredBaseTemplateId);
  let { headingFont, bodyFont, name, baseTemplateId, atsFriendlyMode } = archetype;
  const {
    category, description, headerStyle, sidebarStyle,
    dividerStyle, skillStyle, bulletStyle, sectionOrder,
  } = archetype;

  if (
    !input.preferredBaseTemplateId &&
    (directives.columns !== undefined || directives.sidebarPosition !== undefined || directives.darkCanvas !== undefined)
  ) {
    const candidateTpl = getTemplateById(baseTemplateId);
    const colsMismatch = directives.columns !== undefined && candidateTpl.defaultDesign.layout.columns !== directives.columns;
    const sideMismatch = directives.sidebarPosition && directives.sidebarPosition !== 'none' && candidateTpl.defaultDesign.layout.sidebarPosition !== directives.sidebarPosition;
    const darkMismatch = directives.darkCanvas !== undefined && (relativeLuminance(candidateTpl.defaultDesign.colors.background) < 0.25) !== directives.darkCanvas;
    if (colsMismatch || sideMismatch || darkMismatch) {
      const varied = selectVariedSelection({
        intent,
        variationSeed: 0,
        templateIdSet: TEMPLATE_ID_SET,
        layoutFilter: {
          columns: directives.columns,
          sidebarPosition: directives.sidebarPosition,
          darkCanvas: directives.darkCanvas,
        },
      });
      baseTemplateId = varied.baseTemplateId;
      atsFriendlyMode = varied.atsFriendlyMode;
    }
  }

  if (/\b(playfair|editorial serif|luxury serif)\b/i.test(lower)) {
    headingFont = 'Playfair Display';
  } else if (/\b(serif)\b/i.test(lower) && !SERIF_HEADINGS.includes(headingFont)) {
    headingFont = 'Newsreader';
  } else if (/\b(geometric|grotesk|sans-serif|sans only|modern sans)\b/i.test(lower)) {
    headingFont = intent.wantsTech ? 'Space Grotesk' : 'Plus Jakarta Sans';
    bodyFont = 'Inter';
  }

  const baseTpl = getTemplateById(baseTemplateId);
  const matchedPalette = COLOR_PRESETS.find((entry) => entry.keywords.test(lower))?.palette;
  const isBaseDarkCanvas = relativeLuminance(baseTpl.defaultDesign.colors.background) < 0.25;

  const colors: AiTemplateDraft['colors'] =
    matchedPalette && !isBaseDarkCanvas
      ? {
          primary: matchedPalette.primary,
          accent: matchedPalette.accent,
          surface: matchedPalette.surface,
          background: '#FFFFFF',
          headings: matchedPalette.headings,
          body: matchedPalette.body,
          muted: matchedPalette.muted,
          borders: matchedPalette.borders,
          dividers: matchedPalette.dividers,
        }
      : { ...baseTpl.defaultDesign.colors };

  // Keep Navy + Bronze pairing for boardroom navy prompts
  if (/\bnavy\b/i.test(lower) && /\b(boardroom|executive|gold|bronze)\b/i.test(lower) && !isBaseDarkCanvas) {
    colors.primary = '#0F2744';
    colors.accent = '#926B2D';
    colors.surface = '#F4F6FA';
  }

  const cleanRole = input.targetRole?.trim().replace(/\s+/g, ' ');
  if (cleanRole && cleanRole.length <= 36 && !name.toLowerCase().includes(cleanRole.toLowerCase())) {
    name = `${matchedPalette?.label ? `${matchedPalette.label} ` : ''}${cleanRole}`.slice(0, 80);
  }

  const density: TemplateDensity = intent.wantsCompact
    ? 'compact'
    : intent.wantsAiry
      ? 'airy'
      : 'balanced';

  const draft: AiTemplateDraft = {
    name,
    description,
    category,
    baseTemplateId,
    density,
    colors,
    typography: {
      headingFont,
      bodyFont,
      monoFont: 'JetBrains Mono',
      sectionHeadingTransform: 'uppercase',
      alignment: 'left',
    },
    headerStyle,
    sidebarStyle,
    dividerStyle,
    skillStyle,
    bulletStyle,
    iconStyle: intent.wantsIcons ? 'minimal' : intent.wantsNoIcons ? 'none' : undefined,
    showContactIcons: intent.wantsIcons ? true : intent.wantsNoIcons ? false : undefined,
    showSectionIcons: intent.wantsIcons ? true : intent.wantsNoIcons ? false : undefined,
    atsFriendlyMode,
    sectionOrder,
  };

  return applyDirectivesToDraft(draft, directives, { targetRole: input.targetRole });
}
