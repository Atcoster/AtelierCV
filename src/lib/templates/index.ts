import {
  CVDesignConfigSchema,
  type CVDesignConfig,
  type TemplateMetadata,
} from '@/types';
import { TEMPLATES, type TemplateCategory } from './catalog';
import { SAMPLE_DEMO_PROFILE, getLocalizedSampleProfile } from './sample-profile';
import {
  getTemplateVariantStyle,
  TEMPLATE_VARIANT_STYLES,
  type BulletVariantStyle,
  type DateVariantStyle,
  type DividerVariantStyle,
  type HeaderVariantStyle,
  type IconVariantStyle,
  type LanguageVariantStyle,
  type ResolvedTemplateVariantStyle,
  type SidebarVariantStyle,
  type SkillVariantStyle,
  type TemplateVariantStyle,
} from './variants';

export * from './color-palettes';

export {
  TEMPLATES,
  SAMPLE_DEMO_PROFILE,
  getLocalizedSampleProfile,
  TEMPLATE_VARIANT_STYLES,
  getTemplateVariantStyle,
  type TemplateCategory,
  type TemplateVariantStyle,
  type ResolvedTemplateVariantStyle,
  type HeaderVariantStyle,
  type SidebarVariantStyle,
  type IconVariantStyle,
  type DividerVariantStyle,
  type SkillVariantStyle,
  type LanguageVariantStyle,
  type DateVariantStyle,
  type BulletVariantStyle,
};

export interface TemplateCategoryMeta {
  id: 'all' | TemplateCategory;
  label: string;
  description: string;
}

export const TEMPLATE_CATEGORIES: TemplateCategoryMeta[] = [
  {
    id: 'all',
    label: 'All Templates',
    description: 'Complete 50-template collection across every blueprint and industry.',
  },
  {
    id: 'premium',
    label: 'Premium',
    description: 'Signature visual compositions with bespoke rails, ribbons, bento cards, and SVG meters.',
  },
  {
    id: 'editorial',
    label: 'Editorial',
    description: 'Literary serif hierarchy, masthead rules, and archival proportions.',
  },
  {
    id: 'executive',
    label: 'Executive',
    description: 'Boardroom authority, leadership splits, and institutional contrast.',
  },
  {
    id: 'technical',
    label: 'Technical',
    description: 'High-signal engineering grids, monospace metadata, and stack rails.',
  },
  {
    id: 'creative',
    label: 'Creative',
    description: 'Expressive studio compositions, sculpted arches, and bold accents.',
  },
  {
    id: 'business',
    label: 'Business',
    description: 'Structured corporate, consulting, and commercial leadership layouts.',
  },
  {
    id: 'healthcare',
    label: 'Healthcare',
    description: 'Clear, approachable clinical and care-leadership formats.',
  },
  {
    id: 'academic',
    label: 'Academic',
    description: 'Publication-first curricula vitae for research, faculty, and grants.',
  },
  {
    id: 'minimal',
    label: 'Minimal',
    description: 'Pure Swiss whitespace and zero-clutter letterpress legibility.',
  },
];

export const JOB_ROLE_FILTERS = [
  'Software Engineer',
  'Product Designer',
  'Marketing & Brand',
  'Executive & Leadership',
  'Finance & Consulting',
  'Healthcare & Care',
  'Data & Analytics',
  'Academic & Research',
  'Operations & HR',
] as const;

export function getTemplateById(id: string): TemplateMetadata {
  const found = TEMPLATES.find((tpl) => tpl.id === id);
  return found ?? TEMPLATES[0]!;
}

export function getTemplatesByCategory(category?: string): TemplateMetadata[] {
  if (!category || category === 'all') {
    return TEMPLATES;
  }
  if (category === 'premium') {
    return TEMPLATES.filter((tpl) => tpl.tier === 'premium' || tpl.category === 'premium');
  }
  return TEMPLATES.filter((tpl) => tpl.category === category);
}

/**
 * Applies a template's layout, premiumVariant, typography, colors, icons, and
 * framing defaults cleanly while preserving the user's custom sections, paper
 * size, visibility preferences, and uploaded photo configuration.
 */
export function applyTemplateToDesign(
  templateId: string,
  existingDesign?: CVDesignConfig,
): CVDesignConfig {
  const template = getTemplateById(templateId);
  const base = structuredClone(template.defaultDesign);

  if (!existingDesign) {
    return CVDesignConfigSchema.parse(base);
  }

  const nextFrame =
    existingDesign.photoSettings.frame && existingDesign.photoSettings.frame !== 'none'
      ? existingDesign.photoSettings.frame
      : template.recommendedPhotoFrame !== 'none'
        ? template.recommendedPhotoFrame
        : base.photoSettings.frame;

  const preservedPhoto = {
    ...base.photoSettings,
    ...existingDesign.photoSettings,
    frame: nextFrame,
  };

  return CVDesignConfigSchema.parse({
    ...base,
    templateId: template.id,
    documentLocale: existingDesign.documentLocale ?? base.documentLocale ?? 'en',
    layout: {
      ...base.layout,
      premiumVariant: base.layout.premiumVariant ?? 'none',
      headerStyle: base.layout.headerStyle ?? 'auto',
      sidebarStyle: base.layout.sidebarStyle ?? 'auto',
      manualBreakBeforeSections: [...existingDesign.layout.manualBreakBeforeSections],
    },
    typography: { ...base.typography },
    colors: { ...base.colors },
    icons: { ...base.icons },
    visibility: existingDesign.visibility
      ? { ...base.visibility, ...existingDesign.visibility }
      : { ...base.visibility },
    hiddenSections: [...existingDesign.hiddenSections],
    sectionPlacementOverrides: existingDesign.sectionPlacementOverrides
      ? { ...existingDesign.sectionPlacementOverrides }
      : {},
    customSections: structuredClone(existingDesign.customSections),
    photoSettings: preservedPhoto,
    paperSize: { ...existingDesign.paperSize },
    atsFriendlyMode: existingDesign.atsFriendlyMode,
    showSourceBadges: existingDesign.showSourceBadges,
    customHtmlTemplate: undefined,
  });
}
