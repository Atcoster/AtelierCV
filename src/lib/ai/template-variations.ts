import {
  CV_COLOR_PALETTES, getTemplateById, getTemplateVariantStyle,
  isDarkBackgroundColor, TEMPLATES, type BulletVariantStyle,
  type CVColorPalettePreset, type SkillVariantStyle, type TemplateCategory,
} from '@/lib/templates';
import type { HeaderStyleOption, SidebarStyleOption } from '@/types';
import { isBannerSplitCloneHints } from './template-clone-layout';
import {
  buildColorsWithVisualHints, CURATED_CLONE_FONTS, isBaxterRailCloneHints, isDiagonalCloneHints,
  isInterlockingArchCloneHints, isUniversalCloneHints, pickCloneLayoutTemplateId, pickVividAccentHex,
  ReferenceVisualHintsSchema, resolveVisualCloneMode, scoreTemplatesByVisualHints,
  type ReferenceVisualHints,
} from './template-visual-matcher';

export {
  buildColorsWithVisualHints, isDiagonalCloneHints, isInterlockingArchCloneHints,
  pickVividAccentHex, ReferenceVisualHintsSchema, type ReferenceVisualHints,
};

export interface MultilingualIntent {
  wantsCompact: boolean; wantsAiry: boolean; wantsDarkSidebar: boolean; wantsDarkCanvas: boolean;
  wantsMinimal: boolean; wantsExecutive: boolean; wantsAcademic: boolean; wantsTech: boolean;
  wantsCreative: boolean; wantsEditorial: boolean; wantsHealthcare: boolean;
  wantsNoIcons: boolean; wantsIcons: boolean;
}

export function detectMultilingualIntent(lower: string): MultilingualIntent {
  const wantsNoIcons = /\b(no icons|sin iconos|ats-only|text-only|plain|strict ats|ats estricto)\b/i.test(lower);
  return {
    wantsCompact: /\b(compact|compacto|1-page|1 página|1 pagina|one-page|one page|una página|dense|denso|tight|concise|conciso)\b/i.test(lower),
    wantsAiry: /\b(airy|spacious|espacioso|generous|generoso|editorial|breathing|open|amplio)\b/i.test(lower),
    wantsDarkSidebar: /\b(dark sidebar|dark rail|dark left|dark column|full-bleed|barra lateral oscura|columna oscura|zijbalk donker)\b/i.test(lower),
    wantsDarkCanvas: /\b(dark mode|dark theme|cyber|midnight|modo oscuro|tema oscuro|fondo oscuro|dunkel)\b/i.test(lower),
    wantsMinimal: /\b(minimal|minimalista|swiss|suizo|suiza|clean|limpio|letterpress|pure|simple|ats)\b/i.test(lower),
    wantsExecutive: /\b(executive|ejecutivo|ejecutiva|boardroom|directivo|director|vp|c-suite|cto|ceo|cfo|principal|leadership|liderazgo|finance|finanzas|consulting|consultoría|banking|directeur|vorstand)\b/i.test(lower),
    wantsAcademic: /\b(academic|académico|académica|academisch|akademisch|research|researcher|investigación|investigador|investigadora|formación|universitario|phd|doctorado|faculty|professor|profesor|scientist|científico|postdoc|publication|publicaciones|harvard|ivy)\b/i.test(lower),
    wantsTech: /\b(tech|engineer|engineering|ingeniero|ingeniera|ingeniería|developer|desarrollador|software|frontend|backend|fullstack|devops|architect|arquitecto|data|ml|ai|sre|lead|ontwikkelaar|entwickler)\b/i.test(lower),
    wantsCreative: /\b(creative|creativo|creativa|studio|estudio|brand|marca|marketing|art director|diseño|diseñador|visual|bold|ribbon|portfolio|agency|ontwerp|kreativ)\b/i.test(lower),
    wantsEditorial: /\b(editorial|product|producto|journal|magazine|revista|warm|cálido|serif|writer|comms|publishing)\b/i.test(lower),
    wantsHealthcare: /\b(healthcare|clinical|clínico|medical|médico|salud|nurse|enfermería|physician|doctor|care|biotech|pharma|medizin|klinisch)\b/i.test(lower),
    wantsNoIcons,
    wantsIcons: /\b(icons|iconos|badges|visual|accent bar|timeline|modern|moderno)\b/i.test(lower) && !wantsNoIcons,
  };
}

const SANS_PAIRINGS: Array<[string, string]> = [
  ['Sora', 'Figtree'], ['Syne', 'Outfit'], ['Bricolage Grotesque', 'Inter'],
];
const FONT_PAIRINGS: Array<[string, string]> = [
  ['Fraunces', 'Manrope'], ['Syne', 'Outfit'],
  ['Bricolage Grotesque', 'Inter'], ['Cormorant Garamond', 'Plus Jakarta Sans'],
  ['Bodoni Moda', 'Work Sans'], ['Sora', 'Figtree'],
  ['Newsreader', 'Plus Jakarta Sans'], ['Space Grotesk', 'IBM Plex Sans'],
];

const HEADER_VARIANTS: HeaderStyleOption[] = ['masthead-rule', 'split-contact-bar', 'full-width-band', 'left-stripe', 'monogram-badge'];
const DIVIDER_VARIANTS = ['hairline', 'accent-bar', 'double-rule', 'accent-pip', 'clean-space'] as const;
const SKILL_VARIANTS = ['subtle-pills', 'compact-grid', 'inline-comma', 'dot-meter', 'competence-bars'] as const;
const BULLET_VARIANTS = ['disc', 'chevron', 'dash', 'square'] as const;

export interface VariedSelection {
  baseTemplateId: string; category: TemplateCategory; headingFont: string; bodyFont: string;
  headerStyle?: HeaderStyleOption; sidebarStyle?: SidebarStyleOption;
  dividerStyle: (typeof DIVIDER_VARIANTS)[number];
  skillStyle: SkillVariantStyle;
  bulletStyle: BulletVariantStyle;
  palettePreset: CVColorPalettePreset; atsFriendlyMode: boolean;
}

function applyLayoutFilter(
  pool: string[],
  filter?: { columns?: 1 | 2; sidebarPosition?: 'none' | 'left' | 'right'; darkCanvas?: boolean },
): string[] {
  if (!filter) return pool;
  let next = pool;
  if (filter.darkCanvas !== undefined) {
    const f = next.filter((id) => isDarkBackgroundColor(getTemplateById(id).defaultDesign.colors.background) === filter.darkCanvas);
    if (f.length > 0) next = f;
  }
  if (filter.columns !== undefined) {
    const f = next.filter((id) => getTemplateById(id).defaultDesign.layout.columns === filter.columns);
    if (f.length > 0) next = f;
  }
  if (filter.sidebarPosition && filter.sidebarPosition !== 'none') {
    const f = next.filter((id) => getTemplateById(id).defaultDesign.layout.sidebarPosition === filter.sidebarPosition);
    if (f.length > 0) next = f;
  }
  return next;
}

export function selectVariedSelection(params: {
  intent: MultilingualIntent; visualHints?: ReferenceVisualHints; preferredBaseTemplateId?: string;
  excludeIds?: string[]; variationSeed: number; templateIdSet: ReadonlySet<string>;
  layoutFilter?: { columns?: 1 | 2; sidebarPosition?: 'none' | 'left' | 'right'; darkCanvas?: boolean };
}): VariedSelection {
  const { intent, visualHints, preferredBaseTemplateId, excludeIds = [], variationSeed, templateIdSet, layoutFilter } = params;
  const excludeSet = new Set(excludeIds);
  const isUniversalClone = isUniversalCloneHints(visualHints);
  const isArchClone = isInterlockingArchCloneHints(visualHints);
  const isBannerClone = !isUniversalClone && isBannerSplitCloneHints(visualHints);
  const isBaxterClone = isBaxterRailCloneHints(visualHints);
  const isDiagonalClone = isDiagonalCloneHints(visualHints);
  const cloneMode = resolveVisualCloneMode(visualHints, variationSeed);
  const lockUniversalLayout = isUniversalClone && cloneMode !== 'same-colors-fresh-layout';
  const lockArchLayout = isArchClone && cloneMode !== 'same-colors-fresh-layout';
  const lockBannerLayout = isBannerClone && cloneMode !== 'same-colors-fresh-layout';
  const lockBaxterLayout = isBaxterClone && cloneMode !== 'same-colors-fresh-layout';
  const hasCrown = Boolean((visualHints?.hasSidebarAccentCrown || isDiagonalClone) && !lockUniversalLayout && !lockBannerLayout && !lockBaxterLayout && cloneMode !== 'same-colors-fresh-layout');
  let pool: string[] = [];

  if (visualHints) {
    pool = scoreTemplatesByVisualHints(visualHints);
  } else {
    if (intent.wantsDarkCanvas) pool.push('premium-midnight-cyber', 'premium-noir-bento', 'technical-noir');
    if (intent.wantsAcademic) pool.push('academic-ledger', 'classic-harvard-ats', 'academic-monograph', 'editorial-classic');
    if (intent.wantsDarkSidebar) pool.push('premium-aurelia-split', 'premium-nordic-slate', 'premium-baxter-rail', 'creative-sidebar');
    if (intent.wantsExecutive) pool.push('executive-boardroom', 'executive-slate', 'executive-crest', 'minimal-swiss');
    if (intent.wantsTech) pool.push('technical-folio', 'minimal-swiss', 'minimal-precision', 'premium-nordic-slate', 'technical-monolith');
    if (intent.wantsCreative) pool.push('premium-baxter-rail', 'premium-horizon-ribbon', 'creative-studio', 'creative-sidebar');
    if (intent.wantsHealthcare) pool.push('premium-vital-teal', 'editorial-clean', 'minimal-letterpress');
    if (intent.wantsEditorial) pool.push('editorial-classic', 'premium-ivory-editorial', 'editorial-broadsheet');
    if (intent.wantsMinimal || intent.wantsCompact) pool.push('minimal-precision', 'minimal-swiss', 'minimal-letterpress', 'minimal-ats');
    for (const tpl of TEMPLATES) if (!pool.includes(tpl.id)) pool.push(tpl.id);
  }

  const validPool = applyLayoutFilter(pool.filter((id) => templateIdSet.has(id)), visualHints ? undefined : layoutFilter);
  const unseenPool = validPool.filter((id) => !excludeSet.has(id));
  const activePool = unseenPool.length > 0 ? unseenPool : validPool;
  const baseTemplateId = cloneMode === 'same-colors-fresh-layout' && visualHints
    ? pickCloneLayoutTemplateId(visualHints, variationSeed, excludeSet, templateIdSet)
    : lockArchLayout && templateIdSet.has('premium-maritime-arch')
      ? 'premium-maritime-arch'
      : lockBaxterLayout && templateIdSet.has('premium-baxter-rail')
        ? 'premium-baxter-rail'
        : isDiagonalClone
        ? 'premium-aurelia-split'
        : preferredBaseTemplateId && templateIdSet.has(preferredBaseTemplateId)
          ? preferredBaseTemplateId
          : visualHints || variationSeed === 0 ? validPool[0]! : activePool[Math.abs(variationSeed) % activePool.length]!;

  const tpl = getTemplateById(baseTemplateId);
  const variant = getTemplateVariantStyle(baseTemplateId);
  const isSingleCol = tpl.defaultDesign.layout.columns === 1;
  const pairing = FONT_PAIRINGS[Math.abs(variationSeed + (intent.wantsTech ? 1 : 0)) % FONT_PAIRINGS.length]!;
  const sansPair = SANS_PAIRINGS[Math.abs(variationSeed) % SANS_PAIRINGS.length]!;
  const palettePreset = CV_COLOR_PALETTES[Math.abs(variationSeed * 5) % CV_COLOR_PALETTES.length]!;
  const cloneStep = cloneMode === 'same-shape-fresh-palette'
    ? Math.max(0, variationSeed - 1)
    : Math.max(0, Math.floor((variationSeed - 2) / 2));
  const cloneFonts = cloneMode === 'same-shape-fresh-palette'
    ? CURATED_CLONE_FONTS[cloneStep % CURATED_CLONE_FONTS.length]!
    : cloneMode === 'same-colors-fresh-layout'
      ? FONT_PAIRINGS[(cloneStep + 1) % FONT_PAIRINGS.length]!
      : undefined;

  return {
    baseTemplateId,
    category: tpl.category,
    headingFont: cloneFonts ? cloneFonts[0] : lockUniversalLayout || lockArchLayout || isDiagonalClone ? 'Montserrat' : visualHints ? sansPair[0] : variationSeed > 0 ? pairing[0] : tpl.defaultDesign.typography.headingFont,
    bodyFont: cloneFonts ? cloneFonts[1] : lockUniversalLayout || lockArchLayout || isDiagonalClone ? 'Plus Jakarta Sans' : visualHints ? sansPair[1] : variationSeed > 0 ? pairing[1] : tpl.defaultDesign.typography.bodyFont,
    headerStyle: lockUniversalLayout || lockArchLayout || lockBannerLayout ? 'auto' : lockBaxterLayout ? 'two-tone-banner' : isDiagonalClone ? 'ribbon-accent' : cloneMode === 'same-colors-fresh-layout' ? undefined : hasCrown ? 'masthead-rule' : visualHints?.hasTopBanner ? 'full-bleed-banner' : visualHints ? undefined : HEADER_VARIANTS[Math.abs(variationSeed) % HEADER_VARIANTS.length],
    sidebarStyle: lockUniversalLayout ? (visualHints?.hasDarkSidebar ? 'full-bleed-dark' : 'clean') : lockArchLayout || lockBannerLayout || lockBaxterLayout || hasCrown || (!isSingleCol && (intent.wantsDarkSidebar || (visualHints?.hasDarkSidebar && cloneMode !== 'same-colors-fresh-layout'))) ? 'full-bleed-dark' : undefined,
    dividerStyle: lockUniversalLayout || lockArchLayout || lockBannerLayout || lockBaxterLayout || hasCrown ? 'hairline' : cloneMode === 'same-colors-fresh-layout' ? DIVIDER_VARIANTS[(cloneStep + 1) % DIVIDER_VARIANTS.length]! : DIVIDER_VARIANTS[Math.abs(variationSeed) % DIVIDER_VARIANTS.length]!,
    skillStyle: lockUniversalLayout ? (visualHints?.universalClone?.skillStyle ?? 'competence-bars') : lockArchLayout || lockBannerLayout ? 'knob-slider' : lockBaxterLayout ? 'competence-bars' : cloneMode === 'same-colors-fresh-layout' ? variant.skillStyle : hasCrown || (isSingleCol && intent.wantsMinimal) ? 'compact-grid' : SKILL_VARIANTS[Math.abs(variationSeed) % SKILL_VARIANTS.length]!,
    bulletStyle: lockUniversalLayout || lockArchLayout || lockBannerLayout || lockBaxterLayout ? 'disc' : hasCrown ? 'chevron' : cloneMode === 'same-colors-fresh-layout' ? variant.bulletStyle : BULLET_VARIANTS[Math.abs(variationSeed) % BULLET_VARIANTS.length]!,
    palettePreset,
    atsFriendlyMode: !lockUniversalLayout && !lockArchLayout && !lockBannerLayout && !lockBaxterLayout && !isDiagonalClone && isSingleCol && !isDarkBackgroundColor(tpl.defaultDesign.colors.background) && variant.skillStyle !== 'dot-meter',
  };
}
