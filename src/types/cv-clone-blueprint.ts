import { z } from 'zod';

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

export const CloneLayoutSpecSchema = z.object({
  topZone: z.enum(['none', 'colored-banner', 'clean-header']).default('colored-banner'),
  topBannerIncludesSkills: z.boolean().default(true),
  contactStripBelowBanner: z.boolean().default(true),
  sidebarSide: z.enum(['left', 'right', 'none']).default('right'),
  sidebarStartsBelowBanner: z.boolean().default(true),
  sidebarDark: z.boolean().default(true),
  photoPosition: z.enum(['top-right', 'top-left', 'sidebar-top', 'none']).default('top-right'),
  photoCornerAccent: z.boolean().default(true),
  sectionHeaderStyle: z.enum(['solid-bar', 'underline', 'pill']).default('solid-bar'),
  numberedEntries: z.boolean().default(true),
  languageBoxGrid: z.boolean().default(true),
  hobbyGrid2x2: z.boolean().default(true),
  referenceCards: z.boolean().default(true),
  bottomCornerWatermark: z.boolean().default(true),
  topBannerHex: z.string().regex(HEX_COLOR_RE).optional(),
  contactStripHex: z.string().regex(HEX_COLOR_RE).optional(),
  photoFrameBorderHex: z.string().regex(HEX_COLOR_RE).optional(),
});

export type CloneLayoutSpec = z.infer<typeof CloneLayoutSpecSchema>;

export {
  ContentColumnBoxSchema,
  DetectedPhotoSlotSchema,
  SAFE_SVG_PATH_RE,
  TracedVectorShapeSchema,
  UniversalCloneSpecSchema,
  UniversalHeaderBoxSchema,
  type ContentColumnBox,
  type DetectedPhotoSlot,
  type TracedVectorShape,
  type UniversalCloneSpec,
  type UniversalHeaderBox,
} from './universal-clone';
