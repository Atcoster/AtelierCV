import { z } from 'zod';
import { CVDesignConfigSchema, type CVDesignConfig } from './cv-design';
import { LayoutBlueprintSchema, PhotoFrameStyleSchema } from './cv-design-options';

export * from './cv-design-options';
export * from './cv-design';
export * from './cv-document';

export const TemplateCategorySchema = z.enum([
  'premium',
  'editorial',
  'executive',
  'technical',
  'creative',
  'business',
  'healthcare',
  'academic',
  'minimal',
]);

export type TemplateCategoryOption = z.infer<typeof TemplateCategorySchema>;

export const TemplateMetadataSchema = z.object({
  id: z.string().max(120),
  name: z.string().max(160),
  tagline: z.string().max(300),
  description: z.string().max(1000),
  category: TemplateCategorySchema,
  tier: z.enum(['premium', 'classic']).default('classic'),
  jobRoles: z.array(z.string().max(120)).max(50).default([]),
  industries: z.array(z.string().max(120)).max(50).default([]),
  seniorityLevels: z.array(z.string().max(120)).max(20).default([]),
  atsCompatibility: z.enum(['highest', 'high', 'balanced']),
  supportsPhoto: z.boolean().default(true),
  recommendedPhotoFrame: PhotoFrameStyleSchema.default('none'),
  blueprint: LayoutBlueprintSchema,
  defaultDesign: CVDesignConfigSchema,
  isFeatured: z.boolean().default(false),
});

export type TemplateMetadata = Omit<
  z.infer<typeof TemplateMetadataSchema>,
  'tier' | 'jobRoles' | 'defaultDesign'
> & {
  tier?: 'premium' | 'classic';
  jobRoles?: string[];
  defaultDesign: CVDesignConfig;
};

export const CustomCVTemplateSchema = z.object({
  id: z.string().max(120),
  userId: z.string(),
  name: z.string().min(1).max(120),
  description: z.string().max(500).default(''),
  category: TemplateCategorySchema.default('editorial'),
  baseTemplateId: z.string().max(120).default('editorial-classic'),
  designConfig: CVDesignConfigSchema,
  samplePrompt: z.string().max(400).default(''),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type CustomCVTemplate = Omit<
  z.infer<typeof CustomCVTemplateSchema>,
  'designConfig'
> & {
  designConfig: CVDesignConfig;
};
