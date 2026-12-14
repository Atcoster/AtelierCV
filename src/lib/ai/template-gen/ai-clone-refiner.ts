import type { UniversalCloneSpec } from '@/types';
import { fuseReferenceVisualHints } from '@/lib/visual-clone/multi-image-fusion';
import { generateStructuredJson } from '../provider';
import type { ReferenceVisualHints } from '../template-variations';
import { type AiCloneRefinement, AiCloneRefinementSchema, buildCloneRefinementPrompts } from './ai-clone-schema';
import { buildMultiImageFusionPrompts, resolveFusionHintsForAiChoice } from './ai-fusion-prompt';
import { buildDeterministicTemplateDraft } from './deterministic';
import type { AiTemplateDraft, PromptOverrideFlags } from './draft-schema';
import { finalizeDesignFromDraft } from './finalize';
import { applyDirectivesToDraft, hasAnyStyleDirective, parsePromptDirectives } from './prompt-directives';
import { ALLOWED_FONT_NAMES, sanitizeHexColor } from './sanitize';
import type { GenerateAiCvTemplateInput, GenerateAiCvTemplateResult } from './types';

const FONT_LOOKUP = new Map<string, string>(ALLOWED_FONT_NAMES.map((f) => [f.toLowerCase(), f]));

export function pickAllowedFont(candidate?: string): string | undefined {
  const key = candidate?.trim().toLowerCase();
  return key ? FONT_LOOKUP.get(key) : undefined;
}

export function mergeUniversalCloneRefinement(
  univ: UniversalCloneSpec | undefined,
  refinement: AiCloneRefinement,
): UniversalCloneSpec | undefined {
  if (!univ) return undefined;
  const u = refinement.universal;
  const p = refinement.palette;
  const nextPalette = {
    background: p?.background ? sanitizeHexColor(p.background, univ.palette.background) : univ.palette.background,
    surface: p?.surface ? sanitizeHexColor(p.surface, univ.palette.surface) : univ.palette.surface,
    primary: p?.primary ? sanitizeHexColor(p.primary, univ.palette.primary) : univ.palette.primary,
    accent: p?.accent ? sanitizeHexColor(p.accent, univ.palette.accent) : univ.palette.accent,
  };
  let nextPhoto = univ.photoSlot;
  if (u?.hasPhoto === false) nextPhoto = undefined;
  else if (nextPhoto && (u?.photoFrame || u?.ringStyle)) {
    nextPhoto = {
      ...nextPhoto,
      frame: u?.photoFrame ?? nextPhoto.frame,
      ringStyle: u?.ringStyle ?? nextPhoto.ringStyle,
    };
  }

  return {
    ...univ,
    // Keep traced vector geometry shapes, bounds, columns, and column boxes 100% intact
    shapes: univ.shapes,
    photoSlot: nextPhoto,
    headerBox: {
      ...univ.headerBox,
      align: u?.headerAlign ?? univ.headerBox.align,
      placement: u?.headerPlacement ?? univ.headerBox.placement,
      twoToneName: u?.twoToneName ?? univ.headerBox.twoToneName,
      nameStyle: u?.nameStyle ?? univ.headerBox.nameStyle,
    },
    headingStyle: u?.headingStyle ?? univ.headingStyle,
    summaryHeadingStyle: u?.summaryHeadingStyle ?? univ.summaryHeadingStyle,
    mainHeadingStyle: u?.mainHeadingStyle ?? univ.mainHeadingStyle,
    sidebarHeadingStyle: u?.sidebarHeadingStyle ?? univ.sidebarHeadingStyle,
    sidebarHeadingAlign: u?.sidebarHeadingAlign ?? univ.sidebarHeadingAlign,
    headingColorRole: u?.headingColorRole ?? univ.headingColorRole,
    pillInk: u?.pillInk ?? univ.pillInk,
    contactLayout: u?.contactLayout ?? univ.contactLayout,
    sidebarDividerStyle: u?.sidebarDividerStyle ?? univ.sidebarDividerStyle,
    sidebarDividerColorRole: u?.sidebarDividerColorRole ?? univ.sidebarDividerColorRole,
    interlockingCards: u?.interlockingCards ?? univ.interlockingCards,
    languageStyle: u?.languageStyle ?? univ.languageStyle,
    timelineStyle: u?.timelineStyle ?? univ.timelineStyle,
    timelineBarWidthPx: u?.timelineBarWidthPx ?? univ.timelineBarWidthPx,
    entryBodyStyle: u?.entryBodyStyle ?? univ.entryBodyStyle,
    skillStyle: u?.skillStyle ?? univ.skillStyle,
    headerBandHex: p?.headerBandHex ? sanitizeHexColor(p.headerBandHex, univ.headerBandHex ?? nextPalette.primary) : univ.headerBandHex,
    contactStripHex: p?.contactStripHex ? sanitizeHexColor(p.contactStripHex, univ.contactStripHex ?? nextPalette.accent) : univ.contactStripHex,
    palette: nextPalette,
  };
}

function mergeAiRefinement(
  baseDraft: AiTemplateDraft,
  hints: ReferenceVisualHints,
  ai: AiCloneRefinement,
): { draft: AiTemplateDraft; hints: ReferenceVisualHints } {
  const nextHints = structuredClone(hints);
  if (nextHints.universalClone) {
    nextHints.universalClone = mergeUniversalCloneRefinement(nextHints.universalClone, ai);
  }
  const headingFont = pickAllowedFont(ai.typography?.headingFont);
  const bodyFont = pickAllowedFont(ai.typography?.bodyFont);
  const monoFont = pickAllowedFont(ai.typography?.monoFont);
  const flags: PromptOverrideFlags = { ...baseDraft.promptOverrideFlags };
  if (headingFont || bodyFont || monoFont) flags.fonts = true;
  if (ai.typography?.sectionHeadingTransform) flags.headingTransform = true;
  if (ai.typography?.alignment) flags.alignment = true;
  if (ai.universal?.skillStyle) flags.skill = true;

  const p = ai.palette;
  const hasColors = Boolean(p?.primary || p?.accent || p?.surface || p?.background);
  if (hasColors) flags.colors = true;
  const nextColors = hasColors
    ? {
        ...baseDraft.colors,
        primary: p?.primary ? sanitizeHexColor(p.primary, baseDraft.colors.primary) : baseDraft.colors.primary,
        accent: p?.accent ? sanitizeHexColor(p.accent, baseDraft.colors.accent) : baseDraft.colors.accent,
        surface: p?.surface ? sanitizeHexColor(p.surface, baseDraft.colors.surface ?? baseDraft.colors.primary) : baseDraft.colors.surface,
        background: p?.background ? sanitizeHexColor(p.background, baseDraft.colors.background ?? '#FFFFFF') : baseDraft.colors.background,
      }
    : baseDraft.colors;

  const draft: AiTemplateDraft = {
    ...baseDraft,
    name: ai.name ?? baseDraft.name,
    description: ai.description ?? baseDraft.description,
    category: ai.category ?? baseDraft.category,
    density: ai.density ?? baseDraft.density,
    colors: nextColors,
    typography: {
      ...baseDraft.typography,
      headingFont: headingFont ?? baseDraft.typography.headingFont,
      bodyFont: bodyFont ?? baseDraft.typography.bodyFont,
      monoFont: monoFont ?? baseDraft.typography.monoFont,
      sectionHeadingTransform: ai.typography?.sectionHeadingTransform ?? baseDraft.typography.sectionHeadingTransform,
      alignment: ai.typography?.alignment ?? baseDraft.typography.alignment,
    },
    skillStyle: ai.universal?.skillStyle ?? baseDraft.skillStyle,
    photoEnabled: ai.universal?.hasPhoto !== undefined ? ai.universal.hasPhoto : baseDraft.photoEnabled,
    promptOverrideFlags: flags,
  };
  return { draft, hints: nextHints };
}

/** Runs hybrid visual cloning via active AI first (Ollama / local / cloud), falling back cleanly to No-AI deterministic cloning. */
export async function generateCloneWithActiveAiOrFallback(
  input: GenerateAiCvTemplateInput,
): Promise<GenerateAiCvTemplateResult> {
  const perImageHints = input.referenceVisualHintsList && input.referenceVisualHintsList.length >= 2 ? input.referenceVisualHintsList : undefined;
  const variationSeed = input.variationSeed ?? 0;
  const fusion = perImageHints ? fuseReferenceVisualHints(perImageHints, variationSeed) : undefined;
  const hints = fusion ? fusion.hints : input.visualHints!;
  const resolvedInput = fusion ? { ...input, visualHints: hints } : input;
  const cleanPrompt = input.prompt.trim().slice(0, 1200);
  const baseDraft = buildDeterministicTemplateDraft(resolvedInput);
  const directives = parsePromptDirectives(cleanPrompt, { hasVisualHints: true });
  const { systemPrompt, userPrompt } = fusion && perImageHints
    ? buildMultiImageFusionPrompts(resolvedInput, baseDraft, perImageHints, hints, fusion.sources, variationSeed)
    : buildCloneRefinementPrompts(resolvedInput, baseDraft, hints, variationSeed);
  const temperature = perImageHints
    ? (variationSeed > 0 ? Math.min(0.85, 0.55 + variationSeed * 0.08) : 0.35)
    : (variationSeed > 0 ? Math.min(0.85, 0.45 + variationSeed * 0.1) : 0.15);

  const aiResult = await generateStructuredJson({
    userId: input.userId,
    systemPrompt,
    userPrompt,
    images: input.referenceImages,
    schema: AiCloneRefinementSchema,
    deterministicBuilder: () => ({}),
    temperature,
  });

  if (aiResult.mode !== 'llm') {
    const finalized = finalizeDesignFromDraft(baseDraft, input.preferredBaseTemplateId, hints, variationSeed);
    return {
      name: baseDraft.name.trim().slice(0, 120) || 'Custom Studio Template',
      description: baseDraft.description.trim().slice(0, 500),
      category: finalized.category,
      baseTemplateId: finalized.baseTemplateId,
      designConfig: finalized.designConfig,
      mode: 'deterministic-fallback',
      providerUsed: 'deterministic',
      modelUsed: aiResult.modelUsed,
      warnings: aiResult.warnings,
    };
  }

  const chosenHints = resolveFusionHintsForAiChoice(perImageHints, hints, aiResult.data, variationSeed);
  let { draft: mergedDraft, hints: mergedHints } = mergeAiRefinement(baseDraft, chosenHints, aiResult.data);
  if (hasAnyStyleDirective(directives)) {
    // Explicit user style prompt always overrides AI suggestions
    mergedDraft = applyDirectivesToDraft(mergedDraft, directives, {
      isVisualClone: true,
      cloneHasDarkSidebar: Boolean(mergedHints.hasDarkSidebar || mergedHints.isDarkCanvas),
      targetRole: input.targetRole,
      preserveName: false,
    });
  }

  const finalized = finalizeDesignFromDraft(mergedDraft, input.preferredBaseTemplateId, mergedHints, variationSeed);
  return {
    name: mergedDraft.name.trim().slice(0, 120) || 'Custom Studio Template',
    description: mergedDraft.description.trim().slice(0, 500),
    category: finalized.category,
    baseTemplateId: finalized.baseTemplateId,
    designConfig: finalized.designConfig,
    mode: 'llm',
    providerUsed: aiResult.providerUsed,
    modelUsed: aiResult.modelUsed,
    warnings: aiResult.warnings,
  };
}