import type { HeaderStyleOption, SidebarStyleOption } from '@/types';
import type { AiTemplateDraft, PromptOverrideFlags, TemplateDensity } from './draft-schema';
import {
  ALIGNMENT_RULES, BULLET_STYLE_RULES, DIVIDER_STYLE_RULES, HEADER_STYLE_RULES,
  HEADING_TRANSFORM_RULES, PHOTO_FRAME_RULES, PROMPT_COLOR_SWATCHES, PROMPT_FONT_MOODS,
  PROMPT_FONT_RULES, SIDEBAR_POS_RULES, SIDEBAR_STYLE_RULES, SKILL_STYLE_RULES, type PromptColorSwatch,
} from './prompt-directive-catalog';
import { relativeLuminance } from './sanitize';

export interface PromptStyleDirectives {
  colors?: AiTemplateDraft['colors']; colorLabel?: string; darkCanvas?: boolean;
  headingFont?: string; bodyFont?: string; monoFont?: string;
  columns?: 1 | 2; sidebarPosition?: 'none' | 'left' | 'right';
  sidebarStyle?: SidebarStyleOption; headerStyle?: HeaderStyleOption;
  dividerStyle?: AiTemplateDraft['dividerStyle']; skillStyle?: AiTemplateDraft['skillStyle'];
  bulletStyle?: AiTemplateDraft['bulletStyle']; iconStyle?: AiTemplateDraft['iconStyle'];
  showContactIcons?: boolean; showSectionIcons?: boolean;
  photoEnabled?: boolean; photoFrame?: 'none' | 'circle' | 'rounded' | 'square';
  alignment?: 'left' | 'center' | 'justify'; sectionHeadingTransform?: 'none' | 'uppercase' | 'capitalize';
  density?: TemplateDensity; atsFriendlyMode?: boolean;
}

const SENTINEL_RE = /^\s*(?:match\s+local\s+visual\s+scanner\s+geometry|refined\s+modern\s+editorial\s+cv\s+template)\s*$/i;
const VISUAL_SENTINEL_RE = /^\s*(?:exact\s+visual\s+clone\b|match\s+(?:uploaded|attached|dark\s+cyber|banner\s+cv)\b|clone\s+(?:attached|uploaded|reference)?\s*(?:cv|template|layout)?\s*$)/i;
const DARK_PAL = { background: '#0F172A', surface: '#1E293B', headings: '#F8FAFC', body: '#E2E8F0', muted: '#94A3B8', borders: '#334155', dividers: '#334155' };

function scanOrdered<T>(text: string, items: readonly T[], getPattern: (item: T) => RegExp): T[] {
  const hits: Array<{ item: T; start: number; end: number }> = [];
  for (const item of items) {
    const rx = new RegExp(getPattern(item).source, getPattern(item).flags);
    for (const m of text.matchAll(rx)) if (m.index !== undefined) hits.push({ item, start: m.index, end: m.index + m[0].length });
  }
  hits.sort((a, b) => a.start - b.start || b.end - a.end);
  const picked: T[] = [];
  let cursor = -1;
  for (const h of hits) if (h.start >= cursor) { picked.push(h.item); cursor = h.end; }
  return picked;
}

function matchFirst<T>(text: string, rules: ReadonlyArray<readonly [RegExp, T]>): T | undefined {
  for (const [rx, val] of rules) if (rx.test(text)) return val;
  return undefined;
}

function buildColors(prompt: string, darkCanvas?: boolean): { colors?: AiTemplateDraft['colors']; colorLabel?: string } {
  const hexes = prompt.match(/#[0-9A-Fa-f]{6}\b/g)?.map((h) => h.toUpperCase()) ?? [];
  if (hexes.length > 0) {
    const primary = hexes[0]!, accent = hexes[1] ?? primary;
    return { colors: darkCanvas ? { primary, accent, ...DARK_PAL } : { primary, accent, background: '#FFFFFF', surface: '#F8FAFC', headings: primary, body: '#27272A', muted: '#64748B', borders: '#E2E8F0', dividers: '#CBD5E1' } };
  }
  const seen = new Set<string>();
  const swatches = scanOrdered<PromptColorSwatch>(prompt, PROMPT_COLOR_SWATCHES, (s) => s.keywords)
    .filter((s) => (seen.has(s.id) ? false : (seen.add(s.id), true)));
  if (swatches.length === 0) return darkCanvas ? { colorLabel: 'Midnight', colors: { primary: '#38BDF8', accent: '#22D3EE', ...DARK_PAL } } : {};
  const s1 = swatches[0]!, s2 = swatches[1], accent = s2 ? s2.accent : s1.accent;
  const colorLabel = s2 ? `${s1.label} & ${s2.label}` : s1.label;
  if (darkCanvas) return { colorLabel, colors: { primary: s1.id === 'charcoal' ? '#E2E8F0' : s1.accent, accent, ...DARK_PAL, background: s1.id === 'charcoal' ? '#111318' : '#0F172A' } };
  return { colorLabel, colors: { primary: s1.primary, accent, surface: s1.surface, background: '#FFFFFF', headings: s1.headings, body: s1.body, muted: s1.muted, borders: s1.borders, dividers: s1.dividers } };
}

function parseFonts(clean: string): Pick<PromptStyleDirectives, 'headingFont' | 'bodyFont' | 'monoFont'> {
  const matches = scanOrdered(clean, PROMPT_FONT_RULES, (r) => r.pattern);
  const nonMono = matches.filter((f) => f.role !== 'mono'), mono = matches.find((f) => f.role === 'mono');
  if (nonMono.length >= 2) return { headingFont: nonMono[0]!.font, bodyFont: nonMono[1]!.font, monoFont: mono?.font };
  if (nonMono.length === 1) {
    const f = nonMono[0]!;
    return { headingFont: f.role === 'body' ? f.pairedWith : f.font, bodyFont: f.role === 'body' ? f.font : f.pairedWith, monoFont: mono?.font };
  }
  if (mono) return { headingFont: 'Space Grotesk', bodyFont: mono.pairedWith, monoFont: mono.font };
  const mood = PROMPT_FONT_MOODS.find((m) => m.pattern.test(clean));
  return mood ? { headingFont: mood.headingFont, bodyFont: mood.bodyFont, monoFont: mood.monoFont } : {};
}

/** Extracts explicit colors, fonts, layout, photo, and style directives from a user prompt. */
export function parsePromptDirectives(prompt: string, opts?: { hasVisualHints?: boolean }): PromptStyleDirectives {
  const clean = prompt.trim();
  if (!clean || SENTINEL_RE.test(clean) || (opts?.hasVisualHints && VISUAL_SENTINEL_RE.test(clean))) return {};

  const darkCanvas = /\b(dark mode|dark background|black background|dark canvas|dark theme|modo oscuro|fondo oscuro|fondo negro|tema oscuro|donkere achtergrond|dunkler hintergrund|fond sombre|fond noir|mode sombre|midnight|cyber)\b/i.test(clean)
    ? true : /\b(light mode|light background|white background|fondo blanco|modo claro|heller hintergrund|fond blanc)\b/i.test(clean) ? false : undefined;
  const { colors, colorLabel } = buildColors(clean, darkCanvas);
  const { headingFont, bodyFont, monoFont } = parseFonts(clean);
  const sidebarPosition = matchFirst<'none' | 'left' | 'right'>(clean, SIDEBAR_POS_RULES);
  const columns: 1 | 2 | undefined = sidebarPosition === 'left' || sidebarPosition === 'right' ? 2
    : sidebarPosition === 'none' || /\b(1[\s-]?col(?:umn)?|single[\s-]?col(?:umn)?|one[\s-]?col(?:umn)?|una columna|1 columna|enkelkolom|eenspalter|une colonne)\b/i.test(clean) ? 1
      : /\b(2[\s-]?col(?:umn)?s?|two[\s-]?col(?:umn)?s?|double[\s-]?col(?:umn)?|with sidebar|sidebar|split layout|barra lateral|dos columnas|2 columnas|zijbalk|twee kolommen|zweispaltig|deux colonnes|barre lat[ée]rale)\b/i.test(clean) ? 2 : undefined;
  const photoFrame = matchFirst<'none' | 'circle' | 'rounded' | 'square'>(clean, PHOTO_FRAME_RULES);
  const photoEnabled = photoFrame === 'none' ? false
    : photoFrame || /\b(with photo|include photo|profile photo|headshot|portrait|con foto|met foto|mit foto|avec photo)\b/i.test(clean) ? true : undefined;
  const noIcons = /\b(no icons|without icons|sin iconos|zonder iconen|keine symbole|sans ic[ôo]nes|text-only|ats-only|strict ats)\b/i.test(clean);
  const yesIcons = !noIcons && /\b(with icons|show icons|contact icons|section icons|con iconos|met iconen|mit symbolen|avec ic[ôo]nes)\b/i.test(clean);
  const sidebarStyle = matchFirst<SidebarStyleOption>(clean, SIDEBAR_STYLE_RULES);
  const skillStyle = matchFirst<AiTemplateDraft['skillStyle']>(clean, SKILL_STYLE_RULES);
  const explicitAts = /\b(ats[\s-]?friendly|strict ats|ats[\s-]?safe|ats[\s-]?ready|ats[\s-]?only|ats)\b/i.test(clean);
  const visualNonAts = columns === 2 || sidebarPosition === 'left' || sidebarPosition === 'right' || Boolean(sidebarStyle)
    || darkCanvas === true || photoEnabled === true || (skillStyle !== undefined && skillStyle !== 'inline-comma' && skillStyle !== 'compact-grid');

  return {
    colors, colorLabel, darkCanvas, headingFont, bodyFont, monoFont, columns, sidebarPosition, sidebarStyle,
    headerStyle: matchFirst<HeaderStyleOption>(clean, HEADER_STYLE_RULES),
    dividerStyle: matchFirst<AiTemplateDraft['dividerStyle']>(clean, DIVIDER_STYLE_RULES),
    skillStyle,
    bulletStyle: matchFirst<AiTemplateDraft['bulletStyle']>(clean, BULLET_STYLE_RULES),
    iconStyle: noIcons ? 'none' : yesIcons ? (/\b(solid|filled)\b/i.test(clean) ? 'solid-accent' : 'minimal') : undefined,
    showContactIcons: noIcons ? false : yesIcons ? true : undefined, showSectionIcons: noIcons ? false : yesIcons ? true : undefined,
    photoEnabled, photoFrame,
    alignment: matchFirst<'left' | 'center' | 'justify'>(clean, ALIGNMENT_RULES),
    sectionHeadingTransform: matchFirst<'none' | 'uppercase' | 'capitalize'>(clean, HEADING_TRANSFORM_RULES),
    density: matchFirst<TemplateDensity>(clean, [
      [/\b(compact|compacto|1-page|1 p[áa]gina|1 pagina|one-page|one page|una p[áa]gina|dense|denso|tight)\b/i, 'compact'],
      [/\b(airy|spacious|espacioso|generous|generoso|breathing|amplio|luchtig)\b/i, 'airy'],
    ]),
    atsFriendlyMode: explicitAts ? true : visualNonAts ? false : undefined,
  };
}

export const hasExplicitColorDirective = (d: PromptStyleDirectives): boolean => Boolean(d.colors || d.darkCanvas !== undefined);
export const hasExplicitFontDirective = (d: PromptStyleDirectives): boolean => Boolean(d.headingFont || d.bodyFont || d.monoFont);
export const hasExplicitLayoutDirective = (d: PromptStyleDirectives): boolean =>
  Boolean(d.columns !== undefined || d.sidebarPosition !== undefined || d.sidebarStyle || d.headerStyle || d.photoEnabled !== undefined || d.photoFrame);
export const hasAnyStyleDirective = (d: PromptStyleDirectives): boolean =>
  Boolean(hasExplicitColorDirective(d) || hasExplicitFontDirective(d) || hasExplicitLayoutDirective(d) || d.dividerStyle || d.skillStyle || d.bulletStyle || d.alignment || d.sectionHeadingTransform || d.density || d.showContactIcons !== undefined || d.atsFriendlyMode !== undefined);

export function buildSmartTemplateName(baseName: string, d: PromptStyleDirectives, targetRole?: string): string {
  const role = targetRole?.trim().replace(/\s+/g, ' ');
  const parts = [d.colorLabel, role && role.length <= 32 ? role : undefined, !role && d.headingFont ? d.headingFont : undefined].filter(Boolean);
  return (parts.length > 0 ? parts.join(' · ') : baseName).slice(0, 80);
}

/** Merges explicit prompt directives onto an `AiTemplateDraft` and sets `promptOverrideFlags`. */
export function applyDirectivesToDraft(
  draft: AiTemplateDraft,
  d: PromptStyleDirectives,
  opts?: { isVisualClone?: boolean; cloneHasDarkSidebar?: boolean; targetRole?: string; preserveName?: boolean },
): AiTemplateDraft {
  if (!hasAnyStyleDirective(d)) return draft;
  const flags: PromptOverrideFlags = { ...draft.promptOverrideFlags };
  let colors = draft.colors;
  if (d.colors) {
    colors = { ...d.colors };
    if (opts?.isVisualClone && opts.cloneHasDarkSidebar && d.darkCanvas !== true) {
      colors.surface = relativeLuminance(colors.primary) < 0.35 ? colors.primary : '#1E242B';
    }
    flags.colors = true;
    if (d.darkCanvas !== undefined) flags.darkCanvas = d.darkCanvas;
  } else if (d.darkCanvas === true) {
    flags.colors = true; flags.darkCanvas = true;
  } else if (d.darkCanvas === false && relativeLuminance(draft.colors.background ?? '#FFFFFF') < 0.25) {
    colors = { ...draft.colors, background: '#FFFFFF', surface: '#F8FAFC', headings: '#181613', body: '#2B2823', muted: '#64748B', borders: '#E2E8F0', dividers: '#CBD5E1' };
    flags.colors = true; flags.darkCanvas = false;
  }
  Object.assign(flags, {
    ...(hasExplicitFontDirective(d) && { fonts: true }), ...(d.headerStyle && { header: true }), ...(d.sidebarStyle && { sidebar: true }),
    ...(d.dividerStyle && { divider: true }), ...(d.skillStyle && { skill: true }), ...(d.bulletStyle && { bullet: true }),
    ...((d.photoEnabled !== undefined || d.photoFrame) && { photo: true }), ...(d.density && { density: true }),
    ...(!opts?.isVisualClone && (d.columns !== undefined || d.sidebarPosition !== undefined) && { columns: true }),
    ...(d.alignment && { alignment: true }), ...(d.sectionHeadingTransform && { headingTransform: true }),
    ...((d.showContactIcons !== undefined || d.showSectionIcons !== undefined || d.iconStyle) && { icons: true }),
  });

  return {
    ...draft,
    name: opts?.preserveName ? draft.name : buildSmartTemplateName(draft.name, d, opts?.targetRole),
    density: d.density ?? draft.density,
    columns: opts?.isVisualClone ? draft.columns : (d.columns ?? draft.columns),
    sidebarPosition: opts?.isVisualClone ? draft.sidebarPosition : (d.sidebarPosition ?? draft.sidebarPosition),
    photoEnabled: d.photoEnabled ?? draft.photoEnabled,
    photoFrame: d.photoFrame ?? draft.photoFrame,
    colors,
    typography: {
      ...draft.typography,
      headingFont: d.headingFont ?? draft.typography.headingFont, bodyFont: d.bodyFont ?? draft.typography.bodyFont,
      monoFont: d.monoFont ?? draft.typography.monoFont, alignment: d.alignment ?? draft.typography.alignment,
      sectionHeadingTransform: d.sectionHeadingTransform ?? draft.typography.sectionHeadingTransform,
    },
    headerStyle: d.headerStyle ?? draft.headerStyle, sidebarStyle: d.sidebarStyle ?? draft.sidebarStyle,
    dividerStyle: d.dividerStyle ?? draft.dividerStyle, skillStyle: d.skillStyle ?? draft.skillStyle,
    bulletStyle: d.bulletStyle ?? draft.bulletStyle, iconStyle: d.iconStyle ?? draft.iconStyle,
    showContactIcons: d.showContactIcons ?? draft.showContactIcons, showSectionIcons: d.showSectionIcons ?? draft.showSectionIcons,
    atsFriendlyMode: d.atsFriendlyMode !== undefined ? d.atsFriendlyMode : (!opts?.isVisualClone && d.columns === 2 ? false : draft.atsFriendlyMode),
    promptOverrideFlags: flags,
  };
}
