import { z } from 'zod';
import { TemplateCategorySchema } from '@/types';
import { UniversalZoneHeadingStyleSchema, type UniversalZoneHeadingStyle } from '@/types/universal-clone';
import type { ReferenceVisualHints } from '../template-variations';
import type { AiTemplateDraft } from './draft-schema';
import { ALLOWED_FONT_NAMES } from './sanitize';
import type { GenerateAiCvTemplateInput } from './types';

function optEnum<V extends string>(schema: z.ZodType<V>): z.ZodOptional<z.ZodType<V | undefined>> {
  return z
    .preprocess((v) => (v === null ? undefined : v), schema.optional().catch(undefined))
    .optional() as z.ZodOptional<z.ZodType<V | undefined>>;
}

function optStr(maxLen: number): z.ZodOptional<z.ZodType<string | undefined>> {
  return z
    .preprocess(
      (v) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, maxLen) : undefined),
      z.string().optional(),
    )
    .optional() as z.ZodOptional<z.ZodType<string | undefined>>;
}

function optBool(): z.ZodOptional<z.ZodType<boolean | undefined>> {
  return z
    .preprocess((v) => (typeof v === 'boolean' ? v : undefined), z.boolean().optional())
    .optional() as z.ZodOptional<z.ZodType<boolean | undefined>>;
}

function optInt(min: number, max: number): z.ZodOptional<z.ZodType<number | undefined>> {
  return z
    .preprocess(
      (v) => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : undefined),
      z.number().int().min(min).max(max).optional().catch(undefined),
    )
    .optional() as z.ZodOptional<z.ZodType<number | undefined>>;
}

const ZoneHeadingStyleField = optEnum<UniversalZoneHeadingStyle>(
  UniversalZoneHeadingStyleSchema as z.ZodType<UniversalZoneHeadingStyle>,
);

export const AiCloneRefinementSchema = z.object({
  layoutSourceIndex: optInt(0, 3),
  name: optStr(90),
  description: optStr(320),
  category: optEnum(TemplateCategorySchema),
  density: optEnum(z.enum(['compact', 'balanced', 'airy'])),
  typography: z
    .object({
      headingFont: optStr(64),
      bodyFont: optStr(64),
      monoFont: optStr(64),
      sectionHeadingTransform: optEnum(z.enum(['none', 'uppercase', 'capitalize'])),
      alignment: optEnum(z.enum(['left', 'center', 'justify'])),
    })
    .optional()
    .catch(undefined)
    .optional(),
  palette: z
    .object({
      background: optStr(16),
      surface: optStr(16),
      primary: optStr(16),
      accent: optStr(16),
      headerBandHex: optStr(16),
      contactStripHex: optStr(16),
    })
    .optional()
    .catch(undefined)
    .optional(),
  universal: z
    .object({
      headerAlign: optEnum(z.enum(['left', 'center', 'right'])),
      headerPlacement: optEnum(z.enum(['top-full', 'main-top', 'sidebar-top'])),
      twoToneName: optBool(),
      nameStyle: optEnum(z.enum(['weight-contrast', 'two-tone-accent', 'solid'])),
      headingStyle: optEnum(z.enum(['pill', 'solid-bar', 'underline', 'clean'])),
      summaryHeadingStyle: ZoneHeadingStyleField,
      mainHeadingStyle: ZoneHeadingStyleField,
      sidebarHeadingStyle: ZoneHeadingStyleField,
      sidebarHeadingAlign: optEnum(z.enum(['left', 'center'])),
      headingColorRole: optEnum(z.enum(['primary', 'accent'])),
      pillInk: optEnum(z.enum(['auto', 'white', 'dark'])),
      contactLayout: optEnum(z.enum(['standard', 'right-vertical-pill', 'banner-strip'])),
      sidebarDividerStyle: optEnum(z.enum(['none', 'solid', 'dashed'])),
      sidebarDividerColorRole: optEnum(z.enum(['primary', 'dividers'])),
      interlockingCards: optBool(),
      languageStyle: optEnum(z.enum(['rings', 'boxed-grid', 'bars'])),
      timelineStyle: optEnum(z.enum(['none', 'dots', 'capsule-bar'])),
      timelineBarWidthPx: optInt(8, 18),
      entryBodyStyle: optEnum(z.enum(['bullets', 'prose'])),
      skillStyle: optEnum(z.enum(['competence-bars', 'knob-slider', 'dot-meter', 'subtle-pills'])),
      hasPhoto: optBool(),
      photoFrame: optEnum(z.enum(['circle', 'arch-bottom', 'rounded', 'square'])),
      ringStyle: optEnum(z.enum(['none', 'halo', 'shadow'])),
    })
    .optional()
    .catch(undefined)
    .optional(),
});

export type AiCloneRefinement = z.infer<typeof AiCloneRefinementSchema>;

export function buildCloneRefinementPrompts(
  input: GenerateAiCvTemplateInput,
  baseDraft: AiTemplateDraft,
  hints: ReferenceVisualHints,
  variationSeed: number,
): { systemPrompt: string; userPrompt: string } {
  const systemPrompt = [
    'You are a Principal Editorial CV Design & Typography Architect for AtelierCV.',
    'Analyze the attached CV reference image (if provided) and the local scanner telemetry.',
    'Traced vector background geometry stays locked for pixel accuracy; maximize visual fidelity by choosing the exact matching fonts, palette hexes, and micro-tokens.',
    'Inspect carefully: (1) name bold+light weight-contrast vs two-tone-accent vs solid, (2) portrait soft shadow vs colored halo vs none (ringStyle), (3) crisp white vs dark ink inside colored pills (pillInk), (4) text-width underline (accent-text-underline) vs full-column underline, (5) centered (centered-clean + sidebarHeadingAlign="center") vs left sidebar headings, (6) light sidebar dividers (dividers) vs primary, (7) capsule rail width (timelineBarWidthPx 8..18), (8) clean prose vs bullets (entryBodyStyle).',
    `Allowed Fonts (pick EXACT spelling ONLY): ${ALLOWED_FONT_NAMES.join(', ')}`,
    'Respond with ONE valid JSON object matching keys: name, description, category, density, typography ({headingFont, bodyFont, monoFont, sectionHeadingTransform, alignment}), palette ({background, surface, primary, accent, headerBandHex, contactStripHex}), universal ({headerAlign, headerPlacement, twoToneName, nameStyle, headingStyle, summaryHeadingStyle, mainHeadingStyle, sidebarHeadingStyle, sidebarHeadingAlign, headingColorRole, pillInk, contactLayout, sidebarDividerStyle, sidebarDividerColorRole, interlockingCards, languageStyle, timelineStyle, timelineBarWidthPx, entryBodyStyle, skillStyle, hasPhoto, photoFrame, ringStyle}).',
  ].join('\n');

  const univ = hints.universalClone;
  const telemetry = {
    columns: univ?.columns ?? (hints.sidebarPosition === 'none' ? 1 : 2),
    sidebarPosition: hints.sidebarPosition ?? 'left',
    dividerX: univ?.dividerX,
    shapesCount: univ?.shapes.length ?? 0,
    hasPhoto: Boolean(univ?.photoSlot ?? hints.hasPhoto),
    photoFrame: univ?.photoSlot?.frame ?? hints.photoFrame,
    ringStyle: univ?.photoSlot?.ringStyle,
    headerBox: univ?.headerBox,
    palette: univ?.palette ?? baseDraft.colors,
    detectedStyles: univ
      ? {
          nameStyle: univ.headerBox.nameStyle,
          headingStyle: univ.headingStyle,
          summaryHeadingStyle: univ.summaryHeadingStyle,
          mainHeadingStyle: univ.mainHeadingStyle,
          sidebarHeadingStyle: univ.sidebarHeadingStyle,
          sidebarHeadingAlign: univ.sidebarHeadingAlign,
          pillInk: univ.pillInk,
          contactLayout: univ.contactLayout,
          sidebarDividerStyle: univ.sidebarDividerStyle,
          sidebarDividerColorRole: univ.sidebarDividerColorRole,
          languageStyle: univ.languageStyle,
          timelineStyle: univ.timelineStyle,
          timelineBarWidthPx: univ.timelineBarWidthPx,
          entryBodyStyle: univ.entryBodyStyle,
          skillStyle: univ.skillStyle,
          interlockingCards: univ.interlockingCards,
        }
      : undefined,
  };

  const modeGoal =
    variationSeed > 0
      ? `Variation #${variationSeed}: keep exact page structure and vector shapes, while creating a fresh, harmonious high-contrast color palette and distinct font pairing.`
      : 'Exact Clone (v1): match the uploaded CV typography character, section heading treatments, skill/timeline/language meters, photo frame, and exact ink/surface palette as faithfully as possible.';

  const userPrompt = [
    modeGoal,
    input.prompt.trim() ? `User Style Directive: ${input.prompt.trim()}` : '',
    input.targetRole?.trim() ? `Target Role: ${input.targetRole.trim()}` : '',
    `Local Visual Scanner Telemetry: ${JSON.stringify(telemetry)}`,
  ]
    .filter(Boolean)
    .join('\n');

  return { systemPrompt, userPrompt };
}