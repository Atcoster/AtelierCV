import { TEMPLATES } from '@/lib/templates';
import { generateStructuredJson } from '../provider';
import { detectMultilingualIntent, selectVariedSelection } from '../template-variations';
import { generateCloneWithActiveAiOrFallback } from './ai-clone-refiner';
import { buildDeterministicTemplateDraft } from './deterministic';
import { AiTemplateDraftSchema } from './draft-schema';
import { finalizeDesignFromDraft } from './finalize';
import { applyDirectivesToDraft, parsePromptDirectives } from './prompt-directives';
import { ALLOWED_FONT_NAMES } from './sanitize';
import {
  TEMPLATE_ID_SET,
  type GenerateAiCvTemplateInput,
  type GenerateAiCvTemplateResult,
} from './types';

function buildSystemPrompt(): string {
  const templateSummaryList = TEMPLATES.map(
    (tpl) =>
      `${tpl.id} (${tpl.category}, ${tpl.blueprint}, cols:${tpl.defaultDesign.layout.columns}, ats:${tpl.atsCompatibility})`,
  ).join('\n');

  return [
    'You are a Principal Typography & Editorial CV Template Architect for AtelierCV.',
    'Design a refined, print-ready CV template configuration matching the user prompt.',
    'STRICT CONSTRAINTS:',
    '1. Choose baseTemplateId ONLY from the provided list of existing template IDs.',
    '2. Choose headingFont, bodyFont, and monoFont ONLY from the allowed font list.',
    '3. Every color MUST be a 6-digit hex code (#RRGGBB) with strong WCAG contrast (dark legible text on light paper unless the chosen baseTemplateId is a dark canvas).',
    '4. Avoid garish neon colors or clutter; aim for timeless archival print & modern design studio quality.',
    '5. Respond with valid JSON matching the exact requested schema.',
    '',
    `Allowed Fonts: ${ALLOWED_FONT_NAMES.join(', ')}`,
    'Available Base Templates:',
    templateSummaryList,
  ].join('\n');
}

/** Generates a custom CV template design via local deterministic cloning or text LLM with strict sanitization. */
export async function generateAiCvTemplate(
  input: GenerateAiCvTemplateInput,
): Promise<GenerateAiCvTemplateResult> {
  const cleanPrompt = input.prompt.trim().slice(0, 1200);
  const cleanRole = input.targetRole?.trim().slice(0, 140) || '';
  const cleanJd = input.jobDescription?.trim().slice(0, 1500) || '';
  const variationSeed = input.variationSeed ?? 0;
  const excludeIds = input.excludeBaseTemplateIds ?? [];

  if (input.visualHints || input.referenceVisualHintsList?.length) {
    // Hybrid cloning: checks active AI (e.g. Ollama / local / cloud) first and falls back to No-AI engine
    return generateCloneWithActiveAiOrFallback(input);
  }

  const directives = parsePromptDirectives(cleanPrompt);
  const variationLine =
    variationSeed > 0
      ? `Variation Request #${variationSeed}: propose a fresh distinct template composition (different header, typography pairing, divider/skill styling, and cohesive palette).`
      : '';
  const excludeLine =
    excludeIds.length > 0 && !input.preferredBaseTemplateId
      ? `Avoid repeating these previously shown baseTemplateIds: ${excludeIds.slice(-12).join(', ')}.`
      : '';

  const userPrompt = [
    `Style Prompt: ${cleanPrompt || 'Refined modern editorial CV template'}`,
    cleanRole ? `Target Role: ${cleanRole}` : '',
    input.preferredBaseTemplateId && TEMPLATE_ID_SET.has(input.preferredBaseTemplateId)
      ? `Preferred Base Template: ${input.preferredBaseTemplateId}`
      : '',
    cleanJd ? `Job Context Excerpt: ${cleanJd}` : '',
    variationLine,
    excludeLine,
    '',
    'Return JSON with keys: name, description, category, baseTemplateId, density ("compact"|"balanced"|"airy"), colors ({primary, accent, surface, background, headings, body, muted, borders, dividers}), typography ({headingFont, bodyFont, monoFont, sectionHeadingTransform, alignment}), headerStyle, sidebarStyle, dividerStyle, skillStyle, bulletStyle, iconStyle, showContactIcons, showSectionIcons, atsFriendlyMode, sectionOrder.',
  ]
    .filter(Boolean)
    .join('\n');

  const temperature = variationSeed > 0 ? Math.min(0.92, 0.55 + variationSeed * 0.08) : 0.25;

  const aiResult = await generateStructuredJson({
    userId: input.userId,
    systemPrompt: buildSystemPrompt(),
    userPrompt,
    schema: AiTemplateDraftSchema,
    deterministicBuilder: () => buildDeterministicTemplateDraft(input),
    temperature,
  });

  // Never trust untrusted LLM output for promptOverrideFlags; compute only from cleanPrompt
  let draftData = aiResult.mode === 'llm'
    ? applyDirectivesToDraft({ ...aiResult.data, promptOverrideFlags: undefined }, directives, {
        targetRole: cleanRole || undefined,
        preserveName: true,
      })
    : aiResult.data;

  if (
    variationSeed > 0 &&
    excludeIds.includes(draftData.baseTemplateId) &&
    !input.preferredBaseTemplateId
  ) {
    const varied = selectVariedSelection({
      intent: detectMultilingualIntent(cleanPrompt.toLowerCase()),
      excludeIds,
      variationSeed,
      templateIdSet: TEMPLATE_ID_SET,
      layoutFilter: {
        columns: directives.columns,
        sidebarPosition: directives.sidebarPosition,
        darkCanvas: directives.darkCanvas,
      },
    });
    draftData = { ...draftData, baseTemplateId: varied.baseTemplateId };
  }

  const finalized = finalizeDesignFromDraft(draftData, input.preferredBaseTemplateId, undefined, variationSeed);

  return {
    name: draftData.name.trim().slice(0, 120) || 'Custom Studio Template',
    description: draftData.description.trim().slice(0, 500),
    category: finalized.category,
    baseTemplateId: finalized.baseTemplateId,
    designConfig: finalized.designConfig,
    mode: aiResult.mode,
    providerUsed: aiResult.providerUsed,
    modelUsed: aiResult.modelUsed,
    warnings: aiResult.warnings,
  };
}
