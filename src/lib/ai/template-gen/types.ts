import type { CVDesignConfig } from '@/types';
import type { TemplateCategory } from '@/lib/templates';
import type { LlmImageAttachment } from '../provider/types';
import type { ReferenceVisualHints } from '../template-variations';

/**
 * Pure runtime-safe allowlist matching the exact 32 keys of `CV_FONT_MAP` in `@/lib/fonts`
 * without pulling CSS `@fontsource` imports into server/API/test modules.
 */
export const ALLOWED_CV_FONT_NAMES = [
  'Newsreader',
  'Plus Jakarta Sans',
  'JetBrains Mono',
  'Inter',
  'DM Sans',
  'Source Sans 3',
  'IBM Plex Sans',
  'Playfair Display',
  'Merriweather',
  'Lora',
  'Libre Baskerville',
  'Space Grotesk',
  'Montserrat',
  'Lato',
  'Raleway',
  'Roboto',
  'Fraunces',
  'Cormorant Garamond',
  'Instrument Serif',
  'Bodoni Moda',
  'Cinzel',
  'Syne',
  'Bricolage Grotesque',
  'Sora',
  'Outfit',
  'Urbanist',
  'Archivo',
  'Manrope',
  'Figtree',
  'Work Sans',
  'Poppins',
  'Fira Code',
] as const;

import { TEMPLATES as ALL_TEMPLATES } from '@/lib/templates';

export interface GenerateAiCvTemplateInput {
  userId: string;
  prompt: string;
  targetRole?: string;
  jobDescription?: string;
  preferredBaseTemplateId?: string;
  variationSeed?: number;
  excludeBaseTemplateIds?: string[];
  visualHints?: ReferenceVisualHints;
  referenceVisualHintsList?: ReferenceVisualHints[];
  referenceImages?: LlmImageAttachment[];
}

export interface GenerateAiCvTemplateResult {
  name: string;
  description: string;
  category: TemplateCategory;
  baseTemplateId: string;
  designConfig: CVDesignConfig;
  mode: 'llm' | 'deterministic-fallback';
  providerUsed: string;
  modelUsed?: string;
  warnings: string[];
}

export const TEMPLATE_ID_SET = new Set(ALL_TEMPLATES.map((tpl) => tpl.id));

export const STANDARD_SECTION_ORDER = [
  'summary',
  'workExperience',
  'projects',
  'skills',
  'education',
  'certifications',
  'languages',
  'volunteer',
  'recommendations',
  'additionalSections',
] as const;

export const VALID_SECTION_SET = new Set<string>(STANDARD_SECTION_ORDER);
