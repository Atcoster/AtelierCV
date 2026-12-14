import { z } from 'zod';

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
export const SAFE_SVG_PATH_RE = /^[MLQCAZmlqcaz0-9.,\s-]+$/;

export const TracedVectorShapeSchema = z.object({
  d: z.string().trim().min(4).max(6000).regex(SAFE_SVG_PATH_RE),
  role: z.enum(['primary', 'accent', 'surface', 'background']),
  extractedHex: z.string().regex(HEX_COLOR_RE),
  repeatOnContinuation: z.boolean().default(false),
  bounds: z.object({
    x0: z.number().min(0).max(1000),
    y0: z.number().min(0).max(1414),
    x1: z.number().min(0).max(1000),
    y1: z.number().min(0).max(1414),
  }),
});

export type TracedVectorShape = z.infer<typeof TracedVectorShapeSchema>;

export const UniversalZoneHeadingStyleSchema = z.enum([
  'pill',
  'solid-bar',
  'accent-underline',
  'accent-text-underline',
  'underline',
  'dashed-dark',
  'interlocking-card',
  'centered-clean',
  'clean',
]);
export type UniversalZoneHeadingStyle = z.infer<typeof UniversalZoneHeadingStyleSchema>;

export const DetectedPhotoSlotSchema = z.object({
  x: z.number().min(0).max(1000),
  y: z.number().min(0).max(1414),
  w: z.number().min(40).max(480),
  h: z.number().min(40).max(480),
  frame: z.enum(['circle', 'arch-bottom', 'rounded', 'square']),
  borderHex: z.string().regex(HEX_COLOR_RE).optional(),
  borderWidthPx: z.number().min(0).max(12).default(3),
  haloHex: z.string().regex(HEX_COLOR_RE).optional(),
  haloWidthPx: z.number().min(0).max(24).default(0),
  ringStyle: z.enum(['none', 'halo', 'shadow']).optional(),
});

export type DetectedPhotoSlot = z.infer<typeof DetectedPhotoSlotSchema>;

export const ContentColumnBoxSchema = z.object({
  x0: z.number().min(0).max(1000),
  x1: z.number().min(0).max(1000),
  yStart: z.number().min(0).max(1414),
  isDark: z.boolean(),
  bgRole: z.enum(['background', 'primary', 'accent', 'surface']),
});

export type ContentColumnBox = z.infer<typeof ContentColumnBoxSchema>;

export const UniversalHeaderBoxSchema = z.object({
  x0: z.number().min(0).max(1000),
  x1: z.number().min(0).max(1000),
  y0: z.number().min(0).max(1414),
  y1: z.number().min(0).max(1414),
  align: z.enum(['left', 'center', 'right']),
  isDark: z.boolean(),
  placement: z.enum(['top-full', 'main-top', 'sidebar-top']),
  twoToneName: z.boolean().default(true),
  nameStyle: z.enum(['weight-contrast', 'two-tone-accent', 'solid']).optional(),
});

export type UniversalHeaderBox = z.infer<typeof UniversalHeaderBoxSchema>;

export const UniversalCloneSpecSchema = z.object({
  version: z.literal(1).default(1),
  viewBoxW: z.number().min(200).max(2000).default(1000),
  viewBoxH: z.number().min(200).max(3000).default(1414),
  shapes: z.array(TracedVectorShapeSchema).max(64).default([]),
  photoSlot: DetectedPhotoSlotSchema.optional(),
  headerBox: UniversalHeaderBoxSchema,
  columns: z.union([z.literal(1), z.literal(2)]).default(2),
  leftCol: ContentColumnBoxSchema,
  rightCol: ContentColumnBoxSchema.optional(),
  dividerX: z.number().min(50).max(950).optional(),
  headingStyle: z.enum(['pill', 'solid-bar', 'underline', 'clean']).default('underline'),
  headerBandHex: z.string().regex(HEX_COLOR_RE).optional(),
  summaryHeadingStyle: UniversalZoneHeadingStyleSchema.optional(),
  mainHeadingStyle: UniversalZoneHeadingStyleSchema.optional(),
  sidebarHeadingStyle: UniversalZoneHeadingStyleSchema.optional(),
  sidebarHeadingAlign: z.enum(['left', 'center']).optional(),
  headingColorRole: z.enum(['primary', 'accent']).default('primary'),
  pillInk: z.enum(['auto', 'white', 'dark']).optional(),
  contactLayout: z.enum(['standard', 'right-vertical-pill', 'banner-strip']).default('standard'),
  contactStripHex: z.string().regex(HEX_COLOR_RE).optional(),
  sidebarDividerStyle: z.enum(['none', 'solid', 'dashed']).default('solid'),
  sidebarDividerColorRole: z.enum(['primary', 'dividers']).optional(),
  interlockingCards: z.boolean().default(false),
  languageStyle: z.enum(['rings', 'boxed-grid', 'bars']).default('rings'),
  timelineStyle: z.enum(['none', 'dots', 'capsule-bar']).default('dots'),
  timelineBarWidthPx: z.number().min(8).max(18).optional(),
  entryBodyStyle: z.enum(['bullets', 'prose']).optional(),
  skillStyle: z.enum(['competence-bars', 'knob-slider', 'dot-meter', 'subtle-pills']).default('competence-bars'),
  palette: z.object({
    background: z.string().regex(HEX_COLOR_RE),
    surface: z.string().regex(HEX_COLOR_RE),
    primary: z.string().regex(HEX_COLOR_RE),
    accent: z.string().regex(HEX_COLOR_RE),
  }),
});

export type UniversalCloneSpec = z.infer<typeof UniversalCloneSpecSchema>;
