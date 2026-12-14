import { z } from 'zod';
import {
  CVSectionKeySchema,
  HeaderStyleOptionSchema,
  SidebarStyleOptionSchema,
  TemplateCategorySchema,
} from '@/types';
import type { TemplateCategory } from '@/lib/templates';
import { VALID_SECTION_SET } from './types';

function optEnum<T extends z.ZodType>(schema: T): z.ZodOptional<z.ZodType<z.output<T> | undefined>> {
  return z
    .preprocess((v) => (v === null ? undefined : v), schema.optional().catch(undefined))
    .optional() as z.ZodOptional<z.ZodType<z.output<T> | undefined>>;
}

function optBool(): z.ZodOptional<z.ZodType<boolean | undefined>> {
  return z
    .preprocess((v) => (typeof v === 'boolean' ? v : undefined), z.boolean().optional())
    .optional() as z.ZodOptional<z.ZodType<boolean | undefined>>;
}

function optStrField(maxLen: number): z.ZodOptional<z.ZodType<string | undefined>> {
  return z
    .preprocess((v) => (typeof v === 'string' ? v.trim().slice(0, maxLen) : undefined), z.string().optional())
    .optional() as z.ZodOptional<z.ZodType<string | undefined>>;
}

export const PromptOverrideFlagsSchema = z.object({
  colors: optBool(),
  fonts: optBool(),
  header: optBool(),
  sidebar: optBool(),
  divider: optBool(),
  skill: optBool(),
  bullet: optBool(),
  photo: optBool(),
  columns: optBool(),
  density: optBool(),
  alignment: optBool(),
  headingTransform: optBool(),
  icons: optBool(),
  darkCanvas: optBool(),
});

export type PromptOverrideFlags = z.infer<typeof PromptOverrideFlagsSchema>;

export const DensitySchema = z.enum(['compact', 'balanced', 'airy']);
export type TemplateDensity = z.infer<typeof DensitySchema>;

export const AiTemplateDraftSchema = z.object({
  name: z.string().trim().min(2).max(90),
  description: z.string().trim().min(8).max(320),
  category: z.preprocess(
    (v) => (typeof v === 'string' ? v : 'editorial'),
    TemplateCategorySchema.catch('editorial'),
  ) as z.ZodType<TemplateCategory>,
  baseTemplateId: z.string().trim().min(1).max(120),
  density: optEnum(DensitySchema),
  columns: z
    .preprocess(
      (v) => (v === 1 || v === 2 ? v : undefined),
      z.union([z.literal(1), z.literal(2)]).optional(),
    )
    .optional() as z.ZodOptional<z.ZodType<1 | 2 | undefined>>,
  sidebarPosition: optEnum(z.enum(['none', 'left', 'right'])),
  photoEnabled: optBool(),
  photoFrame: optEnum(z.enum(['none', 'circle', 'rounded', 'square'])),
  colors: z.object({
    primary: z.string().trim().max(16),
    accent: z.string().trim().max(16),
    surface: optStrField(16),
    background: optStrField(16),
    headings: optStrField(16),
    body: optStrField(16),
    muted: optStrField(16),
    borders: optStrField(16),
    dividers: optStrField(16),
  }),
  typography: z.object({
    headingFont: z.string().trim().max(64),
    bodyFont: z.string().trim().max(64),
    monoFont: optStrField(64),
    sectionHeadingTransform: optEnum(z.enum(['none', 'uppercase', 'capitalize'])),
    alignment: optEnum(z.enum(['left', 'center', 'justify'])),
  }),
  headerStyle: optEnum(HeaderStyleOptionSchema),
  sidebarStyle: optEnum(SidebarStyleOptionSchema),
  dividerStyle: optEnum(
    z.enum(['auto', 'hairline', 'double-rule', 'accent-pip', 'accent-bar', 'clean-space']),
  ),
  skillStyle: optEnum(
    z.enum([
      'auto',
      'inline-comma',
      'subtle-pills',
      'competence-bars',
      'dot-meter',
      'compact-grid',
      'knob-slider',
    ]),
  ),
  bulletStyle: optEnum(z.enum(['auto', 'disc', 'dash', 'square', 'chevron', 'check'])),
  iconStyle: optEnum(z.enum(['none', 'minimal', 'filled-badge', 'solid-accent'])),
  showContactIcons: optBool(),
  showSectionIcons: optBool(),
  atsFriendlyMode: optBool(),
  sectionOrder: z
    .preprocess(
      (v) =>
        Array.isArray(v)
          ? v.filter((item): item is string => typeof item === 'string' && VALID_SECTION_SET.has(item))
          : undefined,
      z.array(CVSectionKeySchema).max(15).optional(),
    )
    .optional() as z.ZodOptional<z.ZodType<Array<z.infer<typeof CVSectionKeySchema>> | undefined>>,
  promptOverrideFlags: z
    .preprocess(
      (v) => (v && typeof v === 'object' ? v : undefined),
      PromptOverrideFlagsSchema.optional().catch(undefined),
    )
    .optional() as z.ZodOptional<z.ZodType<PromptOverrideFlags | undefined>>,
});

export type AiTemplateDraft = z.infer<typeof AiTemplateDraftSchema>;
