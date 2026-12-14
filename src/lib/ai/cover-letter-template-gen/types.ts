import { z } from 'zod';
import {
  CoverLetterToneSchema,
  CustomCoverLetterLayoutStyleSchema,
  type CoverLetterTone,
  type CustomCoverLetterLayoutStyle,
} from '@/types';
import { SAFE_HEX_COLOR_REGEX } from '@/lib/templates/cover-letter-templates';

export interface GenerateAiCoverLetterTemplateInput {
  userId: string;
  prompt: string;
  targetRole?: string;
  tone?: CoverLetterTone;
}

export interface GeneratedAiCoverLetterTemplateResult {
  name: string;
  description: string;
  tone: CoverLetterTone;
  layoutStyle: CustomCoverLetterLayoutStyle;
  accentColor: string;
  fontPairing: string;
  openingGuidance: string;
  bodyGuidance: string;
  closingGuidance: string;
  mode: 'llm' | 'deterministic-fallback';
  providerUsed: string;
  warnings: string[];
}

export const LlmCoverLetterTemplateSchema = z.object({
  name: z.string().trim().min(2).max(90),
  description: z.string().trim().min(8).max(320),
  tone: CoverLetterToneSchema,
  layoutStyle: CustomCoverLetterLayoutStyleSchema,
  accentColor: z.string().trim().regex(SAFE_HEX_COLOR_REGEX),
  fontPairing: z.string().trim().min(3).max(64),
  openingGuidance: z.string().trim().min(10).max(550),
  bodyGuidance: z.string().trim().min(10).max(750),
  closingGuidance: z.string().trim().min(10).max(550),
});

export type LlmCoverLetterTemplateDraft = z.infer<typeof LlmCoverLetterTemplateSchema>;
