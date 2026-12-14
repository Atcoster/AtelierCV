import { z } from 'zod';

export const AIProviderSchema = z.enum([
  'auto',
  'openai',
  'anthropic',
  'gemini',
  'local',
  'deterministic',
]);
export type AIProvider = z.infer<typeof AIProviderSchema>;

export const LocalLlmPresetSchema = z.enum(['ollama', 'lmstudio', 'llamacpp', 'custom']);
export type LocalLlmPreset = z.infer<typeof LocalLlmPresetSchema>;

export const ProviderModelMapSchema = z
  .object({
    openai: z.string().max(120).optional(),
    anthropic: z.string().max(120).optional(),
    gemini: z.string().max(120).optional(),
    local: z.string().max(120).optional(),
  })
  .default({});
export type ProviderModelMap = z.infer<typeof ProviderModelMapSchema>;

export const AIAssistTaskSchema = z.enum([
  'rewrite-summary',
  'strengthen-bullets',
  'tailor-cv-to-job',
  'generate-cover-letter',
  'analyze-job',
  'research-company',
  'diagnose-profile',
  'suggest-skills',
]);

export type AIAssistTask = z.infer<typeof AIAssistTaskSchema>;

export const AIAssistSuggestionSchema = z.object({
  id: z.string(),
  label: z.string(),
  text: z.string(),
  bullets: z.array(z.string()).optional(),
  rationale: z.string().default(''),
  evidenceUsed: z.array(z.string()).default([]),
});

export type AIAssistSuggestion = z.infer<typeof AIAssistSuggestionSchema>;

export const AIAssistResponseSchema = z.object({
  task: AIAssistTaskSchema,
  providerUsed: z.string(),
  modelUsed: z.string(),
  mode: z.enum(['llm', 'deterministic-fallback']),
  suggestions: z.array(AIAssistSuggestionSchema).default([]),
  warnings: z.array(z.string()).default([]),
  generatedAt: z.string(),
});

export type AIAssistResponse = z.infer<typeof AIAssistResponseSchema>;
