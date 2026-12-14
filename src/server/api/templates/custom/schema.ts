import { z } from 'zod';
import { CVDesignConfigSchema, TemplateCategorySchema } from '@/types';
import {
  ALLOWED_CV_FONT_NAMES,
  ReferenceVisualHintsSchema,
} from '@/lib/ai/template-generator';
import { parseAndSanitizeHtml, serializeSafeAstToHtml } from '@/lib/templates/html-template/sanitizer';
import { scopeCustomTemplateCss } from '@/lib/templates/html-template/css-scoper';

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;
const BASE64_REGEX = /^[A-Za-z0-9+/]+=*$/;
const ALLOWED_FONTS = new Set<string>(ALLOWED_CV_FONT_NAMES);

const ReferenceImageAttachmentSchema = z.object({
  mimeType: z.enum(['image/png', 'image/jpeg', 'image/webp']),
  base64Data: z.string().min(16).max(1_500_000).regex(BASE64_REGEX),
});

export const CustomTemplatePostSchema = z.object({
  action: z.enum(['generate', 'save']).default('generate'),
  prompt: z.string().trim().max(1200).optional(),
  targetRole: z.string().trim().max(140).optional(),
  jobDescription: z.string().trim().max(1500).optional(),
  preferredBaseTemplateId: z.string().trim().max(120).optional(),
  variationSeed: z.number().int().min(0).max(500).optional(),
  excludeBaseTemplateIds: z.array(z.string().trim().max(120)).max(30).optional(),
  visualHints: ReferenceVisualHintsSchema.optional(),
  referenceVisualHintsList: z.array(ReferenceVisualHintsSchema).max(4).optional(),
  referenceImages: z.array(ReferenceImageAttachmentSchema).max(4).optional(),
  save: z.boolean().optional(),
  name: z.string().trim().max(120).optional(),
  description: z.string().trim().max(500).optional(),
  category: TemplateCategorySchema.optional(),
  baseTemplateId: z.string().trim().max(120).optional(),
  designConfig: CVDesignConfigSchema.optional(),
  samplePrompt: z.string().trim().max(400).optional(),
});

function sanitizeColorField(value: string, fallback: string): string {
  return HEX_COLOR_REGEX.test(value) ? value.toUpperCase() : fallback;
}

export function sanitizeDesignConfigInput(raw: z.infer<typeof CVDesignConfigSchema>) {
  return CVDesignConfigSchema.parse({
    ...raw,
    typography: {
      ...raw.typography,
      headingFont: ALLOWED_FONTS.has(raw.typography.headingFont)
        ? raw.typography.headingFont
        : 'Newsreader',
      bodyFont: ALLOWED_FONTS.has(raw.typography.bodyFont)
        ? raw.typography.bodyFont
        : 'Plus Jakarta Sans',
      monoFont: ALLOWED_FONTS.has(raw.typography.monoFont)
        ? raw.typography.monoFont
        : 'JetBrains Mono',
    },
    colors: {
      background: sanitizeColorField(raw.colors.background, '#FFFFFF'),
      surface: sanitizeColorField(raw.colors.surface, '#FAF9F6'),
      primary: sanitizeColorField(raw.colors.primary, '#1B4332'),
      secondary: sanitizeColorField(raw.colors.secondary, '#4A463F'),
      accent: sanitizeColorField(raw.colors.accent, '#1B4332'),
      headings: sanitizeColorField(raw.colors.headings, '#181613'),
      body: sanitizeColorField(raw.colors.body, '#2B2823'),
      muted: sanitizeColorField(raw.colors.muted, '#6E685F'),
      borders: sanitizeColorField(raw.colors.borders, '#E5E1D8'),
      dividers: sanitizeColorField(raw.colors.dividers, '#D6D0C4'),
    },
    photoSettings: {
      ...raw.photoSettings,
      borderColor: sanitizeColorField(raw.photoSettings.borderColor, '#D6D0C4'),
    },
    ...(raw.customHtmlTemplate
      ? {
          customHtmlTemplate: {
            ...raw.customHtmlTemplate,
            html: serializeSafeAstToHtml(parseAndSanitizeHtml(raw.customHtmlTemplate.html)),
            css: scopeCustomTemplateCss(raw.customHtmlTemplate.css, 'cv-custom'),
          },
        }
      : {}),
  });
}
