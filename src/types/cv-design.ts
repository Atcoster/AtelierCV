import { z } from 'zod';
import { AppLocaleSchema, type AppLocale } from '@/lib/i18n/locales';
import { PaperFormatSchema } from './common';
import {
  CloneLayoutSpecSchema,
  UniversalCloneSpecSchema,
  type CloneLayoutSpec,
  type UniversalCloneSpec,
} from './cv-clone-blueprint';
import {
  CustomHtmlTemplateSchema,
  type CustomHtmlTemplate,
} from './cv-html-template';
import {
  CVIconConfigSchema,
  CVLayoutConfigSchema,
  CVVisibilityConfigSchema,
  PhotoFrameStyleSchema,
} from './cv-design-options';

export const CVTypographyConfigSchema = z.object({
  headingFont: z.string().default('Newsreader'),
  bodyFont: z.string().default('Plus Jakarta Sans'),
  monoFont: z.string().default('JetBrains Mono'),
  fontSizePt: z.number().min(8).max(13).default(10),
  headingScale: z.number().min(1.1).max(2.2).default(1.35),
  fontWeight: z
    .object({
      heading: z.union([z.literal(500), z.literal(600), z.literal(700)]).default(600),
      body: z.union([z.literal(400), z.literal(500)]).default(400),
    })
    .default({ heading: 600, body: 400 }),
  lineHeight: z.number().min(1.1).max(1.8).default(1.42),
  letterSpacingEm: z.number().min(-0.04).max(0.12).default(0),
  headingLetterSpacingEm: z.number().min(-0.04).max(0.16).default(-0.01),
  alignment: z.enum(['left', 'center', 'justify']).default('left'),
  textTransform: z.enum(['none', 'uppercase', 'capitalize']).default('none'),
  sectionHeadingTransform: z.enum(['none', 'uppercase', 'capitalize']).default('uppercase'),
});

export type CVTypographyConfig = z.infer<typeof CVTypographyConfigSchema>;

export const CVColorConfigSchema = z.object({
  background: z.string().default('#FFFFFF'),
  surface: z.string().default('#FAF9F6'),
  primary: z.string().default('#1B4332'),
  secondary: z.string().default('#4A463F'),
  accent: z.string().default('#1B4332'),
  headings: z.string().default('#181613'),
  body: z.string().default('#2B2823'),
  muted: z.string().default('#6E685F'),
  borders: z.string().default('#E5E1D8'),
  dividers: z.string().default('#D6D0C4'),
});

export type CVColorConfig = z.infer<typeof CVColorConfigSchema>;

export const CVCustomSectionItemSchema = z.object({
  id: z.string(),
  heading: z.string(),
  subheading: z.string().default(''),
  dateRange: z.string().default(''),
  description: z.string().default(''),
  bullets: z.array(z.string()).default([]),
});

export const CVCustomSectionSchema = z.object({
  id: z.string(),
  title: z.string(),
  placement: z.enum(['main', 'sidebar']).default('main'),
  items: z.array(CVCustomSectionItemSchema).default([]),
});

export type CVCustomSection = z.infer<typeof CVCustomSectionSchema>;

export const CVPhotoSettingsSchema = z.object({
  enabled: z.boolean().default(false),
  frame: PhotoFrameStyleSchema.default('none'),
  sizePx: z.number().min(40).max(160).default(84),
  zoom: z.number().min(1).max(3).default(1),
  panX: z.number().min(-100).max(100).default(0),
  panY: z.number().min(-100).max(100).default(0),
  borderWidthPx: z.number().min(0).max(6).default(1),
  borderColor: z.string().default('#D6D0C4'),
  alignment: z.enum(['left', 'center', 'right']).default('left'),
  grayscale: z.boolean().default(false),
});

export type CVPhotoSettings = z.infer<typeof CVPhotoSettingsSchema>;

export const CVPaperSizeSchema = z.object({
  format: PaperFormatSchema.default('A4'),
  widthMm: z.number().min(100).max(400).default(210),
  heightMm: z.number().min(140).max(500).default(297),
});

export const CVDesignConfigSchema = z.object({
  templateId: z.string().max(120).default('editorial-classic'),
  documentLocale: AppLocaleSchema.default('en'),
  layout: CVLayoutConfigSchema.prefault({}),
  typography: CVTypographyConfigSchema.prefault({}),
  colors: CVColorConfigSchema.prefault({}),
  visibility: CVVisibilityConfigSchema.prefault({}),
  sectionOrder: z
    .array(z.string().max(120))
    .max(50)
    .default([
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
    ]),
  hiddenSections: z.array(z.string().max(120)).max(50).default([]),
  sectionPlacementOverrides: z
    .record(z.string().max(120), z.enum(['main', 'sidebar']))
    .default({}),
  customSections: z.array(CVCustomSectionSchema).max(40).default([]),
  photoSettings: CVPhotoSettingsSchema.prefault({}),
  icons: CVIconConfigSchema.prefault({}),
  paperSize: CVPaperSizeSchema.prefault({}),
  atsFriendlyMode: z.boolean().default(false),
  showSourceBadges: z.boolean().default(false),
  cloneLayout: CloneLayoutSpecSchema.optional(),
  universalClone: UniversalCloneSpecSchema.optional(),
  customHtmlTemplate: CustomHtmlTemplateSchema.optional(),
});

export type CVDesignConfig = Omit<
  z.infer<typeof CVDesignConfigSchema>,
  'documentLocale' | 'sectionPlacementOverrides' | 'cloneLayout' | 'universalClone' | 'customHtmlTemplate'
> & {
  documentLocale?: AppLocale;
  sectionPlacementOverrides?: Record<string, 'main' | 'sidebar'>;
  cloneLayout?: CloneLayoutSpec;
  universalClone?: UniversalCloneSpec;
  customHtmlTemplate?: CustomHtmlTemplate;
};
