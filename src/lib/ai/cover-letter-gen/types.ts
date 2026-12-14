import { z } from 'zod';
import type {
  CareerProfile,
  CoverLetterContent,
  CoverLetterTone,
  CustomCoverLetterLayoutStyle,
  JobAnalysis,
} from '@/types';
import type { AppLocale } from '@/lib/i18n';

export type CoverLetterLength = 'short' | 'standard' | 'detailed';

export type CoverLetterToneInput =
  | CoverLetterTone
  | 'professional'
  | 'warm';

export interface CustomCoverLetterTemplateInput {
  name: string;
  layoutStyle?: CustomCoverLetterLayoutStyle;
  accentColor?: string;
  openingGuidance: string;
  bodyGuidance: string;
  closingGuidance: string;
  tone?: CoverLetterTone;
}

export interface GenerateCoverLetterInput {
  profile: CareerProfile;
  userId?: string;
  jobAnalysis?: JobAnalysis | null;
  companyName?: string;
  roleTitle?: string;
  recipientName?: string;
  tone?: CoverLetterToneInput;
  length?: CoverLetterLength;
  templateId?: string;
  customTemplate?: CustomCoverLetterTemplateInput | null;
  jobDescription?: string;
  documentLocale?: AppLocale;
}

export interface GeneratedCoverLetterResult {
  title: string;
  companyName: string;
  roleTitle: string;
  recipientName: string;
  tone: CoverLetterTone;
  content: CoverLetterContent;
  factualWarnings: string[];
  evidenceUsed: string[];
  mode: 'llm' | 'deterministic-fallback';
  providerUsed: string;
}

export interface InferredTargetResult {
  companyName: string;
  roleTitle: string;
  inferredCompany: boolean;
  inferredRole: boolean;
}

export const LlmCoverLetterSchema = z.object({
  salutation: z.string(),
  openingParagraph: z.string(),
  bodyParagraphs: z.array(z.string()).min(1).max(4),
  closingParagraph: z.string(),
  signOff: z.string(),
});

export type LlmCoverLetterDraft = z.infer<typeof LlmCoverLetterSchema>;

/** Normalizes legacy tone aliases (`professional`, `warm`) onto canonical `CoverLetterTone` values. */
export function normalizeCoverLetterTone(tone?: CoverLetterToneInput): CoverLetterTone {
  if (!tone || tone === 'professional') return 'editorial';
  if (tone === 'warm') return 'warm-collaborative';
  return tone;
}
