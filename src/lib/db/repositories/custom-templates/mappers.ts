import type { DatabaseSync } from 'node:sqlite';
import {
  CoverLetterToneSchema,
  CustomCoverLetterLayoutStyleSchema,
  CVDesignConfigSchema,
  TemplateCategorySchema,
  type CoverLetterTone,
  type CustomCoverLetterLayoutStyle,
  type CustomCoverLetterTemplate,
  type CustomCVTemplate,
  type CVDesignConfig,
  type TemplateCategoryOption,
} from '@/types';
import { type DbRow, num, parseJsonSafe, str } from '../helpers';

export const MAX_CUSTOM_TEMPLATES_PER_USER = 50;

export interface CreateCustomCVTemplateInput {
  id?: string;
  name: string;
  description?: string;
  category?: TemplateCategoryOption;
  baseTemplateId?: string;
  designConfig: CVDesignConfig;
  samplePrompt?: string;
}

export interface CreateCustomCoverLetterTemplateInput {
  id?: string;
  name: string;
  description?: string;
  tone?: CoverLetterTone;
  layoutStyle?: CustomCoverLetterLayoutStyle;
  accentColor?: string;
  fontPairing?: string;
  openingGuidance?: string;
  bodyGuidance?: string;
  closingGuidance?: string;
  samplePrompt?: string;
}

const COUNT_QUERIES = {
  cv: 'SELECT COUNT(*) AS cnt FROM custom_cv_templates WHERE user_id = ?',
  coverLetter: 'SELECT COUNT(*) AS cnt FROM custom_cover_letter_templates WHERE user_id = ?',
} as const;

export function assertCustomTemplateLimit(
  db: DatabaseSync,
  kind: keyof typeof COUNT_QUERIES,
  userId: string,
): void {
  const countRow = db.prepare(COUNT_QUERIES[kind]).get(userId) as DbRow | undefined;
  if (num(countRow?.cnt, 0) >= MAX_CUSTOM_TEMPLATES_PER_USER) {
    const label = kind === 'cv' ? 'CV' : 'cover letter';
    throw new Error(
      `Custom ${label} template limit reached (maximum ${MAX_CUSTOM_TEMPLATES_PER_USER} per user).`,
    );
  }
}

export function mapCustomCvTemplateRow(row: DbRow): CustomCVTemplate {
  const categoryParsed = TemplateCategorySchema.safeParse(str(row.category, 'editorial'));
  const designParsed = CVDesignConfigSchema.safeParse(
    parseJsonSafe(row.design_config_json, {}),
  );
  const id = str(row.id);

  return {
    id,
    userId: str(row.user_id),
    name: str(row.name),
    description: str(row.description),
    category: categoryParsed.success ? categoryParsed.data : 'editorial',
    baseTemplateId: str(row.base_template_id, 'editorial-classic'),
    designConfig: designParsed.success
      ? designParsed.data
      : CVDesignConfigSchema.parse({ templateId: id }),
    samplePrompt: str(row.sample_prompt),
    createdAt: str(row.created_at),
    updatedAt: str(row.updated_at),
  };
}

export function mapCustomCoverLetterTemplateRow(row: DbRow): CustomCoverLetterTemplate {
  const toneParsed = CoverLetterToneSchema.safeParse(str(row.tone, 'editorial'));
  const layoutParsed = CustomCoverLetterLayoutStyleSchema.safeParse(
    str(row.layout_style, 'editorial'),
  );

  return {
    id: str(row.id),
    userId: str(row.user_id),
    name: str(row.name),
    description: str(row.description),
    tone: toneParsed.success ? toneParsed.data : 'editorial',
    layoutStyle: layoutParsed.success ? layoutParsed.data : 'editorial',
    accentColor: str(row.accent_color, '#1B4332'),
    fontPairing: str(row.font_pairing, 'Newsreader + Plus Jakarta Sans'),
    openingGuidance: str(row.opening_guidance),
    bodyGuidance: str(row.body_guidance),
    closingGuidance: str(row.closing_guidance),
    samplePrompt: str(row.sample_prompt),
    createdAt: str(row.created_at),
    updatedAt: str(row.updated_at),
  };
}
