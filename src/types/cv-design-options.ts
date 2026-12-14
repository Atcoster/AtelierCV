import { z } from 'zod';

export const LayoutBlueprintSchema = z.enum([
  'single-column',
  'two-column-left',
  'two-column-right',
  'executive-split',
  'editorial-grid',
  'compact-atlas',
  'timeline-folio',
  'minimal-letterpress',
]);

export type LayoutBlueprint = z.infer<typeof LayoutBlueprintSchema>;

export const PhotoFrameStyleSchema = z.enum([
  'none',
  'circle',
  'square',
  'rounded',
  'editorial-portrait',
  'compact-headshot',
  'arch-bottom',
]);

export type PhotoFrameStyle = z.infer<typeof PhotoFrameStyleSchema>;

export const CVSectionKeySchema = z.enum([
  'summary',
  'workExperience',
  'education',
  'skills',
  'projects',
  'certifications',
  'languages',
  'volunteer',
  'recommendations',
  'additionalSections',
  'keyAchievements',
  'strengths',
  'myTime',
  'lifePhilosophy',
  'interests',
]);

export const HeaderStyleOptionSchema = z.enum([
  'auto',
  'masthead-rule',
  'full-bleed-banner',
  'two-tone-banner',
  'full-width-band',
  'left-stripe',
  'monogram-badge',
  'boxed-border',
  'split-contact-bar',
  'ribbon-accent',
]);

export type HeaderStyleOption = z.infer<typeof HeaderStyleOptionSchema>;

export const SidebarStyleOptionSchema = z.enum([
  'auto',
  'clean',
  'tinted',
  'full-bleed-dark',
  'full-bleed-tinted',
]);

export type SidebarStyleOption = z.infer<typeof SidebarStyleOptionSchema>;

export const PremiumVariantSchema = z.enum([
  'none',
  'arch-obsidian',
  'bronze-cards',
  'noir-bento',
  'facet-rings',
  'champagne-band',
  'coral-capsule',
  'aurelia-split',
  'baxter-rail',
  'horizon-ribbon',
  'ivory-editorial',
  'vital-teal',
  'obsidian-gilt',
  'vermilion-avant',
  'botanical-atelier',
  'sapphire-executive',
  'maritime-arch',
  'composable-clone',
  'universal-clone',
]);

export type PremiumVariant = z.infer<typeof PremiumVariantSchema>;

export const CVVisibilityConfigSchema = z.object({
  showHeadline: z.boolean().default(true),
  showEmail: z.boolean().default(true),
  showPhone: z.boolean().default(true),
  showLocation: z.boolean().default(true),
  showLinks: z.boolean().default(true),
  showDecorations: z.boolean().default(true),
  showSkillMeters: z.boolean().default(true),
  showLanguageMeters: z.boolean().default(true),
});

export type CVVisibilityConfig = z.infer<typeof CVVisibilityConfigSchema>;

export const CVIconConfigSchema = z.object({
  style: z.enum(['none', 'minimal', 'filled-badge', 'solid-accent']).default('none'),
  showContactIcons: z.boolean().default(false),
  showSectionIcons: z.boolean().default(false),
  bulletStyle: z.enum(['auto', 'disc', 'dash', 'square', 'chevron', 'check']).default('auto'),
  skillStyle: z
    .enum([
      'auto',
      'inline-comma',
      'subtle-pills',
      'competence-bars',
      'dot-meter',
      'compact-grid',
      'knob-slider',
    ])
    .default('auto'),
  languageStyle: z
    .enum(['auto', 'inline', 'bars', 'dots', 'rings', 'pills'])
    .default('auto'),
  dividerStyle: z
    .enum(['auto', 'hairline', 'double-rule', 'accent-pip', 'accent-bar', 'clean-space'])
    .default('auto'),
});

export type CVIconConfig = z.infer<typeof CVIconConfigSchema>;

export const CVLayoutConfigSchema = z.object({
  blueprint: LayoutBlueprintSchema.default('single-column'),
  premiumVariant: PremiumVariantSchema.default('none'),
  columns: z.union([z.literal(1), z.literal(2)]).default(1),
  columnWidth: z
    .object({
      mainPercent: z.number().min(45).max(100).default(100),
      sidebarPercent: z.number().min(0).max(55).default(0),
    })
    .default({ mainPercent: 100, sidebarPercent: 0 }),
  marginsMm: z
    .object({
      top: z.number().min(6).max(32).default(14),
      right: z.number().min(6).max(32).default(14),
      bottom: z.number().min(6).max(32).default(14),
      left: z.number().min(6).max(32).default(14),
    })
    .default({ top: 14, right: 14, bottom: 14, left: 14 }),
  paddingPx: z.number().min(0).max(48).default(0),
  sectionSpacingPx: z.number().min(6).max(36).default(16),
  elementSpacingPx: z.number().min(2).max(20).default(8),
  pageBreaks: z.enum(['auto', 'avoid-inside', 'manual']).default('avoid-inside'),
  manualBreakBeforeSections: z.array(z.string().max(120)).max(50).default([]),
  headerPosition: z
    .enum(['top-full', 'top-split', 'sidebar-top', 'centered-editorial'])
    .default('top-full'),
  sidebarPosition: z.enum(['left', 'right', 'none']).default('none'),
  headerStyle: HeaderStyleOptionSchema.default('auto'),
  sidebarStyle: SidebarStyleOptionSchema.default('auto'),
});

export type CVLayoutConfig = z.infer<typeof CVLayoutConfigSchema>;
