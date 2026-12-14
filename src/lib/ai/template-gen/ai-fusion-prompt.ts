import { relativeLuminance } from '@/lib/ai/template-gen/sanitize';
import {
  fuseReferenceVisualHints,
  scorePaletteRichness,
  scoreReferenceLayoutRichness,
  type FusionSourceMap,
} from '@/lib/visual-clone/multi-image-fusion';
import type { ReferenceVisualHints } from '../template-variations';
import type { AiCloneRefinement } from './ai-clone-schema';
import type { AiTemplateDraft } from './draft-schema';
import { ALLOWED_FONT_NAMES } from './sanitize';
import type { GenerateAiCvTemplateInput } from './types';

export function summarizeImageTelemetry(hints: ReferenceVisualHints, index: number) {
  const u = hints.universalClone;
  const curved = Boolean(u?.shapes.some((s) => /[CQ]/i.test(s.d)));
  return {
    imageIndex: index,
    layoutScore: scoreReferenceLayoutRichness(hints),
    paletteScore: scorePaletteRichness(hints),
    columns: u?.columns ?? (hints.sidebarPosition === 'none' ? 1 : 2),
    sidebarPosition: hints.sidebarPosition ?? 'left',
    hasDarkSidebar: Boolean(hints.hasDarkSidebar || u?.leftCol.isDark || u?.rightCol?.isDark),
    shapesCount: u?.shapes.length ?? 0,
    hasCurvedShapes: curved,
    photoFrame: u?.photoSlot?.frame ?? hints.photoFrame ?? 'none',
    ringStyle: u?.photoSlot?.ringStyle ?? 'none',
    palette: u?.palette ?? {
      primary: hints.primaryHex ?? hints.sidebarBgHex,
      accent: hints.accentHex ?? hints.topBannerHex ?? hints.accentCardHex,
    },
    widgets: u
      ? {
          nameStyle: u.headerBox.nameStyle,
          headingStyle: u.headingStyle,
          mainHeadingStyle: u.mainHeadingStyle,
          skillStyle: u.skillStyle,
          timelineStyle: u.timelineStyle,
          languageStyle: u.languageStyle,
          interlockingCards: u.interlockingCards,
        }
      : undefined,
  };
}

export function buildMultiImageFusionPrompts(
  input: GenerateAiCvTemplateInput,
  baseDraft: AiTemplateDraft,
  perImageHints: ReferenceVisualHints[],
  fusedHints: ReferenceVisualHints,
  sources: FusionSourceMap,
  variationSeed: number,
): { systemPrompt: string; userPrompt: string } {
  const count = perImageHints.length;
  const systemPrompt = [
    'You are a Principal Editorial CV Design & Fusion Architect for AtelierCV.',
    `The user uploaded ${count} CV reference images (Image 0 to Image ${count - 1}). Synthesize ONE cohesive, print-ready CV template combining the BEST traits across ALL uploaded images.`,
    `Choose layoutSourceIndex (0..${count - 1}) for the strongest base vector architecture & geometry (curves, rails, banners, columns). Combine the most harmonious high-contrast palette, cleanest photo frame/ring, sharpest heading/timeline/skill/language widgets, and intentional typography across all ${count} images.`,
    'Do NOT merely copy Image 0 and ignore the other images: create a refined synthesis that elevates the best qualities of every uploaded reference.',
    `Allowed Fonts (exact spelling ONLY): ${ALLOWED_FONT_NAMES.join(', ')}`,
    'Respond with ONE valid JSON object with keys: layoutSourceIndex, name, description, category, density, typography ({headingFont, bodyFont, monoFont, sectionHeadingTransform, alignment}), palette ({background, surface, primary, accent, headerBandHex, contactStripHex}), universal ({headerAlign, headerPlacement, twoToneName, nameStyle, headingStyle, summaryHeadingStyle, mainHeadingStyle, sidebarHeadingStyle, sidebarHeadingAlign, headingColorRole, pillInk, contactLayout, sidebarDividerStyle, sidebarDividerColorRole, interlockingCards, languageStyle, timelineStyle, timelineBarWidthPx, entryBodyStyle, skillStyle, hasPhoto, photoFrame, ringStyle}).',
  ].join('\n');

  const summaries = perImageHints.map((h, i) => summarizeImageTelemetry(h, i));
  const modeGoal = variationSeed > 0
    ? `Fusion Variation #${variationSeed}: craft a fresh, visibly distinct combination across the ${count} uploaded images (try pairing another image's layoutSourceIndex, complementary palette accents, or contrasting font pairing/widgets).`
    : `Multi-Image Fusion (v1): synthesize the best layout architecture, palette harmony, font pairing, and micro-widgets from all ${count} uploaded images.`;

  const userPrompt = [
    modeGoal,
    input.prompt.trim() ? `User Style Directive: ${input.prompt.trim()}` : '',
    input.targetRole?.trim() ? `Target Role: ${input.targetRole.trim()}` : '',
    `Suggested Deterministic Baseline Fusion: ${JSON.stringify({ sources, baselinePalette: fusedHints.universalClone?.palette ?? baseDraft.colors })}`,
    `Per-Image Scanner Telemetry (${count} images): ${JSON.stringify(summaries)}`,
  ]
    .filter(Boolean)
    .join('\n');

  return { systemPrompt, userPrompt };
}

/** Re-anchors traced vector geometry if the AI explicitly picked another uploaded image via `layoutSourceIndex`. */
export function resolveFusionHintsForAiChoice(
  perImageHints: ReferenceVisualHints[] | undefined,
  baseFusedHints: ReferenceVisualHints,
  ai: AiCloneRefinement,
  variationSeed: number,
): ReferenceVisualHints {
  if (!perImageHints || perImageHints.length < 2) return baseFusedHints;
  const idx = ai.layoutSourceIndex;
  if (idx === undefined || idx < 0 || idx >= perImageHints.length) return baseFusedHints;

  const chosen = perImageHints[idx]!;
  if (!chosen.universalClone && baseFusedHints.universalClone) return baseFusedHints;

  // Put chosen layout image first so its geometry wins if scores tie, while keeping fusion widgets/colors safe
  const defaultLayoutIdx = fuseReferenceVisualHints(perImageHints, variationSeed).sources.layoutIdx;
  if (idx === defaultLayoutIdx) return baseFusedHints;

  const chosenUniv = chosen.universalClone;
  const baseUniv = baseFusedHints.universalClone;
  const isChosenDark = Boolean(chosen.hasDarkSidebar || chosenUniv?.leftCol.isDark || chosenUniv?.rightCol?.isDark);
  const fusedSurface = baseUniv?.palette.surface ?? chosenUniv?.palette.surface ?? '#1B4332';
  const safeSurface = isChosenDark && relativeLuminance(fusedSurface) >= 0.35
    ? chosenUniv?.palette.surface ?? '#1B4332'
    : !isChosenDark && relativeLuminance(fusedSurface) < 0.35
      ? chosenUniv?.palette.surface ?? '#F8FAFC'
      : fusedSurface;

  return {
    ...structuredClone(chosen),
    primaryHex: baseFusedHints.primaryHex ?? chosen.primaryHex,
    accentHex: baseFusedHints.accentHex ?? chosen.accentHex,
    fusionSourceCount: perImageHints.length,
    universalClone: chosenUniv
      ? {
          ...chosenUniv,
          palette: {
            background: chosenUniv.palette.background,
            surface: safeSurface,
            primary: baseUniv?.palette.primary ?? chosenUniv.palette.primary,
            accent: baseUniv?.palette.accent ?? chosenUniv.palette.accent,
          },
        }
      : undefined,
  };
}
