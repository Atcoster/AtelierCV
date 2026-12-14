import { z } from 'zod';
import type { AppLocale } from '@/lib/i18n/locales';
import type { AIAssistResponse, AIAssistTask, CareerProfile, JobAnalysis } from '@/types';

export const EDITOR_AI_ACTIONS = [
  'improve_paragraph',
  'rewrite_professional',
  'make_shorter',
  'make_impactful',
  'make_technical',
  'make_executive',
  'improve_summary',
  'improve_experience',
  'identify_missing_achievements',
  'suggest_section_order',
  'find_relevant_skills',
  'optimize_for_job',
  'improve_ats',
  'explain_section',
  'generate_alternatives',
] as const;

export type EditorAIAction = (typeof EDITOR_AI_ACTIONS)[number];

export interface EditorAssistInput {
  action: EditorAIAction | AIAssistTask;
  profile: CareerProfile;
  userId?: string;
  jobAnalysis?: JobAnalysis | null;
  section?: string;
  itemId?: string;
  inputText?: string;
  targetRole?: string;
  targetCompany?: string;
  tone?: string;
  documentLocale?: AppLocale;
}

export interface EditorAssistResult extends AIAssistResponse {
  action: string;
  original: string;
  rationale: string;
  evidenceUsed: string[];
  factualWarnings: string[];
}

export const LlmAssistPayloadSchema = z.object({
  rationale: z.string(),
  suggestions: z
    .array(
      z.object({
        label: z.string(),
        text: z.string(),
        bullets: z.array(z.string()).optional(),
        rationale: z.string().optional(),
      }),
    )
    .min(1)
    .max(5),
});

export type LlmAssistPayload = z.infer<typeof LlmAssistPayloadSchema>;

export interface DeterministicAssistContext {
  original: string;
  input: EditorAssistInput;
  targetRole: string;
  targetCompany: string;
  topSkills: string[];
  topRole: CareerProfile['workExperience'][number] | undefined;
  jobKeywords: string[];
  matchedProfileSkills: string[];
}
