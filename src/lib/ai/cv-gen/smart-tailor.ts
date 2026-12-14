import { CareerProfileSchema } from '@/types';
import { buildVerifiedFactSheet, verifyFactualIntegrity } from '../factual-guard';
import { generateStructuredJson, resolveProviderConfig } from '../provider';
import { generateTailoredCV } from './baseline';
import {
  buildSmartTailorUserPrompt,
  mergeVerifiedSmartOutput,
  SMART_TAILOR_SYSTEM_PROMPT,
} from './smart-verify';
import {
  SmartTailoredLlmOutputSchema,
  type GenerateTailoredCVInput,
  type SmartGeneratedCVPayload,
} from './types';

/** Tailors a CV using the configured AI provider with strict factual-grounding verification and deterministic fallback. */
export async function generateSmartTailoredCV(
  input: GenerateTailoredCVInput & { userId?: string },
): Promise<SmartGeneratedCVPayload> {
  const baseline = generateTailoredCV(input);
  const resolved = resolveProviderConfig(input.userId);

  if (resolved.provider === 'deterministic' || (resolved.provider !== 'local' && !resolved.apiKey)) {
    return {
      ...baseline,
      mode: 'deterministic-fallback',
      providerUsed: 'deterministic',
    };
  }

  const factSheet = buildVerifiedFactSheet(input.profile);
  const userPrompt = buildSmartTailorUserPrompt(input, baseline, factSheet);

  const aiResult = await generateStructuredJson({
    userId: input.userId,
    systemPrompt: SMART_TAILOR_SYSTEM_PROMPT,
    userPrompt,
    schema: SmartTailoredLlmOutputSchema,
    piiContext: {
      fullName: input.profile.personalDetails.fullName,
      preferredName: input.profile.personalDetails.preferredName,
      email: input.profile.personalDetails.email,
      phone: input.profile.personalDetails.phone,
      location: input.profile.personalDetails.location,
    },
    deterministicBuilder: () => ({
      headline: baseline.profileSnapshot.headline || undefined,
      summary: baseline.profileSnapshot.summary || 'Experienced professional.',
      experienceHighlights: baseline.profileSnapshot.workExperience.map((exp) => ({
        id: exp.id,
        highlights: exp.highlights,
      })),
    }),
  });

  if (aiResult.mode !== 'llm') {
    return {
      ...baseline,
      mode: 'deterministic-fallback',
      providerUsed: aiResult.providerUsed,
    };
  }

  const extraAllowedTerms = [baseline.targetRole, baseline.targetCompany].filter(Boolean);
  const merged = mergeVerifiedSmartOutput({
    profile: input.profile,
    baseline,
    llmData: aiResult.data,
    extraAllowedTerms,
  });

  const finalSnapshot = CareerProfileSchema.parse({
    ...baseline.profileSnapshot,
    headline: merged.headline,
    summary: merged.summary,
    workExperience: merged.workExperience,
    updatedAt: new Date().toISOString(),
  });

  const finalIntegrity = verifyFactualIntegrity({
    generatedText: [
      finalSnapshot.headline,
      finalSnapshot.summary,
      ...finalSnapshot.workExperience.flatMap((w) => w.highlights),
    ].join(' '),
    profile: input.profile,
    extraAllowedTerms,
  });

  return {
    ...baseline,
    profileSnapshot: finalSnapshot,
    factualWarnings: Array.from(new Set([...merged.warnings, ...finalIntegrity.factualWarnings])),
    mode: 'llm',
    providerUsed: aiResult.providerUsed,
  };
}
