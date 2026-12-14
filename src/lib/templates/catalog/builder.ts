import {
  CVDesignConfigSchema,
  type CVColorConfig,
  type CVIconConfig,
  type CVLayoutConfig,
  type CVPhotoSettings,
  type CVTypographyConfig,
  type CVVisibilityConfig,
  type LayoutBlueprint,
  type PhotoFrameStyle,
  type TemplateMetadata,
} from '@/types';

export type TemplateCategory = TemplateMetadata['category'];

export interface TemplateSpec {
  id: string;
  name: string;
  tagline: string;
  description: string;
  category: TemplateCategory;
  tier: 'premium' | 'classic';
  jobRoles: string[];
  industries: string[];
  seniorityLevels: string[];
  atsCompatibility: TemplateMetadata['atsCompatibility'];
  supportsPhoto: boolean;
  recommendedPhotoFrame: PhotoFrameStyle;
  blueprint: LayoutBlueprint;
  isFeatured?: boolean;
  layout: Partial<CVLayoutConfig>;
  typography: Partial<CVTypographyConfig>;
  colors: Partial<CVColorConfig>;
  photoSettings?: Partial<CVPhotoSettings>;
  icons?: Partial<CVIconConfig>;
  visibility?: Partial<CVVisibilityConfig>;
  sectionOrder?: string[];
  atsFriendlyMode?: boolean;
}

const DEFAULT_SECTION_ORDER = [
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
];

export function buildTemplate(spec: TemplateSpec): TemplateMetadata {
  const isSingleCol =
    spec.blueprint === 'single-column' ||
    spec.blueprint === 'minimal-letterpress' ||
    spec.blueprint === 'timeline-folio';

  const defaultDesign = CVDesignConfigSchema.parse({
    templateId: spec.id,
    layout: {
      blueprint: spec.blueprint,
      premiumVariant: spec.layout.premiumVariant ?? 'none',
      columns: spec.layout.columns ?? (isSingleCol ? 1 : 2),
      columnWidth:
        spec.layout.columnWidth ??
        (isSingleCol
          ? { mainPercent: 100, sidebarPercent: 0 }
          : { mainPercent: 66, sidebarPercent: 34 }),
      marginsMm: spec.layout.marginsMm ?? { top: 14, right: 14, bottom: 14, left: 14 },
      paddingPx: spec.layout.paddingPx ?? 0,
      sectionSpacingPx: spec.layout.sectionSpacingPx ?? 14,
      elementSpacingPx: spec.layout.elementSpacingPx ?? 7,
      pageBreaks: spec.layout.pageBreaks ?? 'avoid-inside',
      manualBreakBeforeSections: [],
      headerPosition: spec.layout.headerPosition ?? 'top-full',
      sidebarPosition: spec.layout.sidebarPosition ?? 'none',
      headerStyle: spec.layout.headerStyle ?? 'auto',
      sidebarStyle: spec.layout.sidebarStyle ?? 'auto',
    },
    typography: {
      headingFont: spec.typography.headingFont ?? 'Newsreader',
      bodyFont: spec.typography.bodyFont ?? 'Plus Jakarta Sans',
      monoFont: spec.typography.monoFont ?? 'JetBrains Mono',
      fontSizePt: spec.typography.fontSizePt ?? 9.8,
      headingScale: spec.typography.headingScale ?? 1.35,
      fontWeight: spec.typography.fontWeight ?? { heading: 600, body: 400 },
      lineHeight: spec.typography.lineHeight ?? 1.42,
      letterSpacingEm: spec.typography.letterSpacingEm ?? 0,
      headingLetterSpacingEm: spec.typography.headingLetterSpacingEm ?? -0.01,
      alignment: spec.typography.alignment ?? 'left',
      textTransform: spec.typography.textTransform ?? 'none',
      sectionHeadingTransform: spec.typography.sectionHeadingTransform ?? 'uppercase',
    },
    colors: {
      background: '#FFFFFF',
      surface: '#FAF9F6',
      primary: '#1B4332',
      secondary: '#4A463F',
      accent: '#1B4332',
      headings: '#181613',
      body: '#2B2823',
      muted: '#6E685F',
      borders: '#E5E1D8',
      dividers: '#D6D0C4',
      ...spec.colors,
    },
    visibility: {
      showHeadline: true,
      showEmail: true,
      showPhone: true,
      showLocation: true,
      showLinks: true,
      showDecorations: true,
      showSkillMeters: true,
      showLanguageMeters: true,
      ...spec.visibility,
    },
    sectionOrder: spec.sectionOrder ?? DEFAULT_SECTION_ORDER,
    hiddenSections: [],
    customSections: [],
    photoSettings: {
      enabled: false,
      frame: spec.recommendedPhotoFrame,
      sizePx: 84,
      zoom: 1,
      panX: 0,
      panY: 0,
      borderWidthPx: 2,
      borderColor: spec.colors.accent ?? spec.colors.borders ?? '#D6D0C4',
      alignment: 'left',
      grayscale: false,
      ...spec.photoSettings,
    },
    icons: {
      style: 'none',
      showContactIcons: false,
      showSectionIcons: false,
      bulletStyle: 'auto',
      skillStyle: 'auto',
      languageStyle: 'auto',
      dividerStyle: 'auto',
      ...spec.icons,
    },
    paperSize: { format: 'A4', widthMm: 210, heightMm: 297 },
    atsFriendlyMode: spec.atsFriendlyMode ?? false,
    showSourceBadges: false,
  });

  return {
    id: spec.id,
    name: spec.name,
    tagline: spec.tagline,
    description: spec.description,
    category: spec.category,
    tier: spec.tier,
    jobRoles: spec.jobRoles,
    industries: spec.industries,
    seniorityLevels: spec.seniorityLevels,
    atsCompatibility: spec.atsCompatibility,
    supportsPhoto: spec.supportsPhoto,
    recommendedPhotoFrame: spec.recommendedPhotoFrame,
    blueprint: spec.blueprint,
    defaultDesign,
    isFeatured: Boolean(spec.isFeatured),
  };
}
