import type { LayoutBlueprint, PhotoFrameStyle } from '@/types';
import { getCachedMessages, type AppLocale } from '@/lib/i18n';
import type { CVColorPaletteGroup, TemplateCategory } from '@/lib/templates';

export const CATEGORY_MESSAGE_KEY: Record<'all' | TemplateCategory, string> = {
  all: 'templates.categoryAll',
  premium: 'templates.categoryPremium',
  editorial: 'templates.categoryEditorial',
  executive: 'templates.categoryExecutive',
  technical: 'templates.categoryTechnical',
  creative: 'templates.categoryCreative',
  business: 'templates.categoryBusiness',
  healthcare: 'templates.categoryHealthcare',
  academic: 'templates.categoryAcademic',
  minimal: 'templates.categoryMinimal',
};

const ROLE_KEY_MAP = {
  'Software Engineer': 'softwareEngineer',
  'Product Designer': 'productDesigner',
  'Marketing & Brand': 'marketingBrand',
  'Executive & Leadership': 'executiveLeadership',
  'Finance & Consulting': 'financeConsulting',
  'Healthcare & Care': 'healthcareCare',
  'Data & Analytics': 'dataAnalytics',
  'Academic & Research': 'academicResearch',
  'Operations & HR': 'operationsHr',
} as const;

const BLUEPRINT_KEY_MAP: Record<LayoutBlueprint, keyof ReturnType<typeof getCachedMessages>['templates']['blueprints']> = {
  'single-column': 'singleColumn',
  'two-column-left': 'twoColumnLeft',
  'two-column-right': 'twoColumnRight',
  'executive-split': 'executiveSplit',
  'editorial-grid': 'editorialGrid',
  'compact-atlas': 'compactAtlas',
  'timeline-folio': 'timelineFolio',
  'minimal-letterpress': 'minimalLetterpress',
};

const PHOTO_FRAME_KEY_MAP: Record<PhotoFrameStyle, keyof ReturnType<typeof getCachedMessages>['templates']['photoFrames']> = {
  none: 'none',
  circle: 'circle',
  square: 'square',
  rounded: 'rounded',
  'editorial-portrait': 'editorialPortrait',
  'compact-headshot': 'compactHeadshot',
  'arch-bottom': 'archBottom',
};

const PALETTE_GROUP_FULL_KEY_MAP: Record<
  CVColorPaletteGroup,
  keyof ReturnType<typeof getCachedMessages>['templates']['paletteGroups']
> = {
  archival: 'archivalFull',
  botanical: 'botanicalFull',
  ocean: 'oceanFull',
  editorial: 'editorialFull',
  luxe: 'luxeFull',
  bold: 'boldFull',
};

export type TemplateGalleryCopy = ReturnType<typeof getCachedMessages>['templates'];

export function getTemplateGalleryCopy(locale: AppLocale): TemplateGalleryCopy {
  return getCachedMessages(locale).templates;
}

export function getLocalizedJobRole(role: string, locale: AppLocale): string {
  const key = ROLE_KEY_MAP[role as keyof typeof ROLE_KEY_MAP];
  if (!key) return role;
  return getCachedMessages(locale).templates.roles[key] ?? role;
}

export function getLocalizedBlueprint(blueprint: LayoutBlueprint, locale: AppLocale): string {
  const key = BLUEPRINT_KEY_MAP[blueprint];
  if (!key) return blueprint;
  return getCachedMessages(locale).templates.blueprints[key] ?? blueprint;
}

export function getLocalizedPhotoFrame(frame: PhotoFrameStyle, locale: AppLocale): string {
  const key = PHOTO_FRAME_KEY_MAP[frame];
  if (!key) return frame;
  return getCachedMessages(locale).templates.photoFrames[key] ?? frame;
}

export function getLocalizedPaletteGroupShort(
  group: CVColorPaletteGroup,
  locale: AppLocale,
): string {
  return getCachedMessages(locale).templates.paletteGroups[group] ?? group;
}

export function getLocalizedPaletteGroupFull(
  group: CVColorPaletteGroup,
  locale: AppLocale,
): string {
  const key = PALETTE_GROUP_FULL_KEY_MAP[group];
  return getCachedMessages(locale).templates.paletteGroups[key] ?? group;
}

export function getLocalizedTemplateTagline(
  template: { id: string; tagline: string },
  locale: AppLocale,
): string {
  const taglines = getCachedMessages(locale).templates.taglines as
    | Record<string, string>
    | undefined;
  return taglines?.[template.id] ?? template.tagline;
}

export function getLocalizedPaletteName(
  paletteId: string,
  fallbackLabel: string,
  locale: AppLocale,
): string {
  const names = getCachedMessages(locale).templates.paletteNames as
    | Record<string, string>
    | undefined;
  return names?.[paletteId] ?? fallbackLabel;
}
