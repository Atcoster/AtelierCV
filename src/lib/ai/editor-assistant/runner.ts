import crypto from 'node:crypto';
import { AIAssistResponseSchema, type AIAssistSuggestion } from '@/types';
import { buildVerifiedFactSheet, verifyFactualIntegrity } from '../factual-guard';
import { generateStructuredJson } from '../provider';
import { buildDeterministicSuggestions } from './deterministic';
import { mapActionToCanonicalTask, resolveOriginalText } from './helpers';
import {
  LlmAssistPayloadSchema,
  type EditorAssistInput,
  type EditorAssistResult,
} from './types';

export async function runEditorAssistant(input: EditorAssistInput): Promise<EditorAssistResult> {
  const original = resolveOriginalText(input);
  const canonicalTask = mapActionToCanonicalTask(input.action);
  const factSheet = buildVerifiedFactSheet(input.profile);

  const systemPrompt = [
    'You are an editorial CV assistant for AtelierCV.',
    'STRICT FACTUAL INTEGRITY RULE: Never invent employers, job titles, dates, degrees, certifications, languages, metrics, numbers, or skills not explicitly present in the Verified Career Profile below.',
    'Return JSON matching: { "rationale": string, "suggestions": [{ "label": string, "text": string, "bullets"?: string[], "rationale"?: string }] }.',
    'Keep suggestions truthful, crisp, and directly usable.',
  ].join('\n');

  const userPrompt = [
    `Action requested: ${input.action}`,
    input.section ? `Section: ${input.section}` : '',
    input.targetRole ? `Target role: ${input.targetRole}` : '',
    input.targetCompany ? `Target company: ${input.targetCompany}` : '',
    input.documentLocale ? `Output language: ${input.documentLocale}` : '',
    input.jobAnalysis
      ? `Must-have requirements: ${input.jobAnalysis.analysis.mustHaveSkills.join(', ')}`
      : '',
    input.jobAnalysis?.analysis.niceToHaveSkills?.length
      ? `Nice-to-have skills: ${input.jobAnalysis.analysis.niceToHaveSkills.join(', ')}`
      : '',
    input.jobAnalysis?.analysis.keywords?.length
      ? `Role keywords: ${input.jobAnalysis.analysis.keywords.slice(0, 12).join(', ')}`
      : '',
    `Original text:\n${original}`,
    `\nVerified Career Profile:\n${factSheet}`,
  ]
    .filter(Boolean)
    .join('\n');

  const aiResult = await generateStructuredJson({
    userId: input.userId,
    systemPrompt,
    userPrompt,
    schema: LlmAssistPayloadSchema,
    maxTokens: 1200,
    piiContext: {
      fullName: input.profile.personalDetails.fullName,
      preferredName: input.profile.personalDetails.preferredName,
      email: input.profile.personalDetails.email,
      phone: input.profile.personalDetails.phone,
      location: input.profile.personalDetails.location,
    },
    deterministicBuilder: () => buildDeterministicSuggestions(input.action, original, input),
  });

  const combinedSuggestionText = aiResult.data.suggestions
    .map((s) => [s.text, ...(s.bullets ?? [])].join(' '))
    .join('\n');

  const integrity = verifyFactualIntegrity({
    generatedText: combinedSuggestionText,
    profile: input.profile,
    extraAllowedTerms: [
      input.targetRole ?? '',
      input.targetCompany ?? '',
      input.jobAnalysis?.jobTitle ?? '',
      input.jobAnalysis?.companyName ?? '',
      original,
    ],
  });

  const suggestions: AIAssistSuggestion[] = aiResult.data.suggestions.map((s, idx) => ({
    id: `sug-${idx + 1}-${crypto.randomUUID().slice(0, 6)}`,
    label: s.label,
    text: s.text,
    bullets: s.bullets,
    rationale: s.rationale ?? aiResult.data.rationale,
    evidenceUsed: integrity.evidenceUsed,
  }));

  const warnings = Array.from(new Set([...aiResult.warnings, ...integrity.factualWarnings]));

  const validatedBase = AIAssistResponseSchema.parse({
    task: canonicalTask,
    providerUsed: aiResult.providerUsed,
    modelUsed: aiResult.modelUsed,
    mode: aiResult.mode,
    suggestions,
    warnings,
    generatedAt: new Date().toISOString(),
  });

  return {
    ...validatedBase,
    action: input.action,
    original,
    rationale: aiResult.data.rationale,
    evidenceUsed: integrity.evidenceUsed,
    factualWarnings: integrity.factualWarnings,
  };
}
