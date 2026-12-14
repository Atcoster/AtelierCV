import { describe, expect, it } from 'vite-plus/test';
import {
  applyPaletteToDesignColors,
  applyTemplateToDesign,
  CV_COLOR_PALETTE_GROUPS,
  CV_COLOR_PALETTES,
  getColorPaletteById,
  getTemplateById,
  getTemplatesByCategory,
  getTemplateVariantStyle,
  isDarkBackgroundColor,
  JOB_ROLE_FILTERS,
  SAMPLE_DEMO_PROFILE,
  TEMPLATE_VARIANT_STYLES,
  TEMPLATES,
} from '@/lib/templates';
import {
  CVDesignConfigSchema,
  CVVisibilityConfigSchema,
  PremiumVariantSchema,
  TemplateMetadataSchema,
} from '@/types';
import {
  collectContacts,
  resolveEffectiveVariant,
  resolveVisibility,
} from '@/components/cv-renderer/renderer-utils';

const SHOWCASE_PREMIUM_VARIANTS = [
  'aurelia-split',
  'baxter-rail',
  'horizon-ribbon',
  'arch-obsidian',
  'bronze-cards',
  'noir-bento',
  'facet-rings',
  'ivory-editorial',
  'champagne-band',
  'vital-teal',
  'coral-capsule',
  'obsidian-gilt',
  'vermilion-avant',
  'botanical-atelier',
  'sapphire-executive',
  'maritime-arch',
] as const;

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

function relativeLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const rgb = [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ].map((channel) => {
    const s = channel / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * rgb[0]! + 0.7152 * rgb[1]! + 0.0722 * rgb[2]!;
}

function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('Curated 51-Template Library, 30 Palettes, Visibility & Visual Customization', () => {
  it('registers exactly 51 valid distinct templates (41 premium including all 16 variants + 10 classic)', () => {
    expect(TEMPLATES.length).toBe(51);

    const ids = new Set<string>();
    const colorKeys = [
      'primary',
      'secondary',
      'accent',
      'background',
      'surface',
      'headings',
      'body',
      'muted',
      'borders',
      'dividers',
    ] as const;

    for (const tpl of TEMPLATES) {
      const parsed = TemplateMetadataSchema.safeParse(tpl);
      expect(parsed.success, `Template ${tpl.id} failed schema validation`).toBe(true);
      expect(ids.has(tpl.id), `Duplicate template ID: ${tpl.id}`).toBe(false);
      ids.add(tpl.id);

      // Every template must have an explicit entry in TEMPLATE_VARIANT_STYLES
      expect(
        Object.prototype.hasOwnProperty.call(TEMPLATE_VARIANT_STYLES, tpl.id),
        `Template ${tpl.id} missing from TEMPLATE_VARIANT_STYLES`,
      ).toBe(true);

      // Uniform balanced margins on all 4 sides (14mm), except intentional compact arch (10/12mm)
      const { marginsMm } = tpl.defaultDesign.layout;
      if (tpl.id === 'premium-maritime-arch') {
        expect(marginsMm).toEqual({ top: 10, right: 12, bottom: 12, left: 12 });
      } else {
        expect(marginsMm.top, `${tpl.id} top margin`).toBe(14);
        expect(marginsMm.right, `${tpl.id} right margin`).toBe(marginsMm.top);
        expect(marginsMm.bottom, `${tpl.id} bottom margin`).toBe(marginsMm.top);
        expect(marginsMm.left, `${tpl.id} left margin`).toBe(marginsMm.top);
      }

      // Every color token must be a strict #RRGGBB hex string
      for (const key of colorKeys) {
        const value = tpl.defaultDesign.colors[key];
        expect(value, `${tpl.id}.colors.${key}`).toMatch(HEX_COLOR_RE);
      }
    }

    const premiumTemplates = TEMPLATES.filter((tpl) => tpl.tier === 'premium');
    const classicTemplates = TEMPLATES.filter((tpl) => tpl.tier === 'classic');
    expect(premiumTemplates).toHaveLength(41);
    expect(classicTemplates).toHaveLength(10);
    expect(getTemplatesByCategory('premium')).toHaveLength(41);
    expect(getTemplatesByCategory('all')).toHaveLength(51);

    const presentVariants = new Set(
      TEMPLATES.map((tpl) => tpl.defaultDesign.layout.premiumVariant).filter(
        (variant) => variant && variant !== 'none',
      ),
    );
    expect(presentVariants.size).toBe(16);
    for (const variant of SHOWCASE_PREMIUM_VARIANTS) {
      expect(PremiumVariantSchema.safeParse(variant).success).toBe(true);
      expect(presentVariants.has(variant)).toBe(true);
      expect(ids.has(`premium-${variant}`)).toBe(true);
    }

    expect(ids.has('editorial-classic')).toBe(true);
    expect(ids.has('classic-harvard-ats')).toBe(true);
  });

  it('has no duplicate (primary, accent, background, premiumVariant, layout.blueprint) clones across all 51 templates', () => {
    const seen = new Map<string, string>();
    for (const tpl of TEMPLATES) {
      const { colors, layout } = tpl.defaultDesign;
      const signature = [
        colors.primary.toUpperCase(),
        colors.accent.toUpperCase(),
        colors.background.toUpperCase(),
        layout.premiumVariant ?? 'none',
        layout.blueprint,
      ].join('|');
      expect(
        seen.has(signature),
        `Duplicate template signature between ${seen.get(signature)} and ${tpl.id}: ${signature}`,
      ).toBe(false);
      seen.set(signature, tpl.id);
    }
    expect(seen.size).toBe(51);
  });

  it('provides 30 distinct WCAG AA color palettes across 6 groups and safely adapts light and dark templates', () => {
    expect(CV_COLOR_PALETTE_GROUPS).toHaveLength(6);
    expect(CV_COLOR_PALETTES).toHaveLength(30);

    const validGroups = new Set(CV_COLOR_PALETTE_GROUPS.map((g) => g.id));
    const groupCounts = new Map<string, number>();
    const paletteIds = new Set<string>();
    const paletteColorFields = [
      'primary',
      'accent',
      'headings',
      'body',
      'secondary',
      'muted',
      'background',
      'surface',
      'borders',
      'dividers',
    ] as const;

    for (const palette of CV_COLOR_PALETTES) {
      expect(paletteIds.has(palette.id), `Duplicate palette ID: ${palette.id}`).toBe(false);
      paletteIds.add(palette.id);
      expect(validGroups.has(palette.group), `Unknown group for ${palette.id}`).toBe(true);
      groupCounts.set(palette.group, (groupCounts.get(palette.group) ?? 0) + 1);
      expect(getColorPaletteById(palette.id)?.id).toBe(palette.id);

      for (const field of paletteColorFields) {
        expect(palette[field], `${palette.id}.${field}`).toMatch(HEX_COLOR_RE);
      }

      // WCAG AA >= 4.5:1 contrast for primary, headings, and body on background
      expect(
        contrastRatio(palette.primary, palette.background),
        `${palette.id} primary on background`,
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(palette.headings, palette.background),
        `${palette.id} headings on background`,
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(palette.body, palette.background),
        `${palette.id} body on background`,
      ).toBeGreaterThanOrEqual(4.5);
    }

    for (const group of CV_COLOR_PALETTE_GROUPS) {
      expect(groupCounts.get(group.id), `Group ${group.id} palette count`).toBe(5);
    }

    // Light template application maps all 10 semantic color tokens
    const lightTemplate = getTemplateById('editorial-classic');
    expect(isDarkBackgroundColor(lightTemplate.defaultDesign.colors.background)).toBe(false);
    const samplePalette = getColorPaletteById('emerald-champagne')!;
    const appliedLight = applyPaletteToDesignColors(
      lightTemplate.defaultDesign.colors,
      samplePalette,
    );
    expect(appliedLight.primary).toBe(samplePalette.primary);
    expect(appliedLight.accent).toBe(samplePalette.accent);
    expect(appliedLight.headings).toBe(samplePalette.headings);
    expect(appliedLight.body).toBe(samplePalette.body);
    expect(appliedLight.background).toBe(samplePalette.background);
    expect(appliedLight.surface).toBe(samplePalette.surface);
    expect(appliedLight.borders).toBe(samplePalette.borders);
    expect(appliedLight.dividers).toBe(samplePalette.dividers);

    // Dark template application preserves dark canvas while keeping primary/accent high-contrast
    const darkTemplate = getTemplateById('premium-noir-bento');
    expect(isDarkBackgroundColor(darkTemplate.defaultDesign.colors.background)).toBe(true);
    for (const palette of CV_COLOR_PALETTES) {
      const appliedDark = applyPaletteToDesignColors(
        darkTemplate.defaultDesign.colors,
        palette,
      );
      expect(appliedDark.background).toBe(darkTemplate.defaultDesign.colors.background);
      expect(appliedDark.surface).toBe(darkTemplate.defaultDesign.colors.surface);
      expect(appliedDark.body).toBe(darkTemplate.defaultDesign.colors.body);
      expect(appliedDark.primary).toMatch(HEX_COLOR_RE);
      expect(appliedDark.accent).toMatch(HEX_COLOR_RE);
      expect(
        contrastRatio(appliedDark.primary, appliedDark.background),
        `dark adapted primary for ${palette.id}`,
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(appliedDark.accent, appliedDark.background),
        `dark adapted accent for ${palette.id}`,
      ).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('covers every JOB_ROLE_FILTERS option across the curated catalog', () => {
    expect(JOB_ROLE_FILTERS.length).toBe(9);
    for (const role of JOB_ROLE_FILTERS) {
      const matching = TEMPLATES.filter((tpl) => (tpl.jobRoles ?? []).includes(role));
      expect(matching.length).toBeGreaterThanOrEqual(1);
    }
  });

  it('keeps legacy CVDesignConfig payloads backward compatible with defaults including visibility', () => {
    const legacy = CVDesignConfigSchema.parse({
      templateId: 'editorial-classic',
      layout: { blueprint: 'single-column', columns: 1 },
      typography: { headingFont: 'Newsreader', bodyFont: 'Plus Jakarta Sans' },
      colors: { primary: '#1B4332' },
    });

    expect(legacy.layout.headerStyle).toBe('auto');
    expect(legacy.layout.sidebarStyle).toBe('auto');
    expect(legacy.layout.premiumVariant).toBe('none');
    expect(legacy.icons.style).toBe('none');
    expect(legacy.icons.showContactIcons).toBe(false);
    expect(legacy.icons.skillStyle).toBe('auto');
    expect(legacy.visibility).toEqual({
      showHeadline: true,
      showEmail: true,
      showPhone: true,
      showLocation: true,
      showLinks: true,
      showDecorations: true,
      showSkillMeters: true,
      showLanguageMeters: true,
    });
  });

  it('respects all CVVisibilityConfig toggles in resolveVisibility and collectContacts', () => {
    const baseDesign = getTemplateById('premium-aurelia-split').defaultDesign;
    const allVisible = resolveVisibility(baseDesign);
    expect(allVisible.showHeadline).toBe(true);
    expect(allVisible.showSkillMeters).toBe(true);
    expect(allVisible.showLanguageMeters).toBe(true);

    const allContacts = collectContacts(SAMPLE_DEMO_PROFILE, allVisible);
    expect(allContacts.some((c) => c.key === 'email')).toBe(true);
    expect(allContacts.some((c) => c.key === 'phone')).toBe(true);
    expect(allContacts.some((c) => c.key === 'location')).toBe(true);
    expect(allContacts.some((c) => c.key.startsWith('url-'))).toBe(true);

    const restricted = CVVisibilityConfigSchema.parse({
      showHeadline: false,
      showEmail: false,
      showPhone: false,
      showLocation: true,
      showLinks: false,
      showDecorations: false,
      showSkillMeters: false,
      showLanguageMeters: false,
    });
    const restrictedContacts = collectContacts(SAMPLE_DEMO_PROFILE, restricted);
    expect(restrictedContacts.map((c) => c.key)).toEqual(['location']);

    const resolved = resolveVisibility({
      ...baseDesign,
      visibility: restricted,
    });
    expect(resolved).toEqual(restricted);
  });

  it('resolves user overrides for icons, banners, and sidebars while enforcing ATS safety', () => {
    const base = getTemplateById('premium-aurelia-split').defaultDesign;
    const baseVariant = resolveEffectiveVariant(base);
    expect(baseVariant.sidebarStyle).toBe('full-bleed-dark');
    expect(baseVariant.showContactIcons).toBe(true);
    expect(baseVariant.skillStyle).toBe('competence-bars');
    expect(baseVariant.languageStyle).toBe('dots');

    const customized = CVDesignConfigSchema.parse({
      ...base,
      layout: {
        ...base.layout,
        headerStyle: 'full-bleed-banner',
        sidebarStyle: 'full-bleed-tinted',
      },
      icons: {
        style: 'solid-accent',
        showContactIcons: true,
        showSectionIcons: true,
        skillStyle: 'competence-bars',
        bulletStyle: 'check',
        dividerStyle: 'accent-bar',
      },
    });

    const resolvedCustom = resolveEffectiveVariant(customized);
    expect(resolvedCustom.headerStyle).toBe('full-bleed-banner');
    expect(resolvedCustom.sidebarStyle).toBe('full-bleed-tinted');
    expect(resolvedCustom.iconStyle).toBe('solid-accent');
    expect(resolvedCustom.bulletStyle).toBe('check');

    const atsSafe = resolveEffectiveVariant({
      ...customized,
      atsFriendlyMode: true,
    });
    expect(atsSafe.iconStyle).toBe('none');
    expect(atsSafe.showContactIcons).toBe(false);
    expect(atsSafe.showSectionIcons).toBe(false);
    expect(atsSafe.sidebarStyle).toBe('clean');
    expect(atsSafe.skillStyle).toBe('inline-comma');
    expect(atsSafe.languageStyle).toBe('inline');
  });

  it('preserves user custom sections, paper size, visibility, breaks, and photo settings when switching templates', () => {
    const existing = CVDesignConfigSchema.parse({
      templateId: 'editorial-classic',
      paperSize: { format: 'Letter', widthMm: 215.9, heightMm: 279.4 },
      visibility: {
        showHeadline: true,
        showEmail: true,
        showPhone: false,
        showLocation: true,
        showLinks: false,
        showDecorations: false,
        showSkillMeters: false,
        showLanguageMeters: true,
      },
      layout: {
        manualBreakBeforeSections: ['projects'],
      },
      hiddenSections: ['volunteer'],
      photoSettings: {
        enabled: true,
        frame: 'circle',
        sizePx: 96,
        zoom: 1.4,
        panX: 10,
        panY: -5,
        borderWidthPx: 2,
        borderColor: '#1B4332',
        alignment: 'right',
        grayscale: true,
      },
      customSections: [
        {
          id: 'custom-awards',
          title: 'Awards',
          placement: 'main',
          items: [],
        },
      ],
      atsFriendlyMode: false,
      showSourceBadges: true,
    });

    const switched = applyTemplateToDesign('premium-baxter-rail', existing);
    expect(switched.templateId).toBe('premium-baxter-rail');
    expect(switched.layout.premiumVariant).toBe('baxter-rail');
    expect(switched.paperSize.format).toBe('Letter');
    expect(switched.customSections).toHaveLength(1);
    expect(switched.hiddenSections).toEqual(['volunteer']);
    expect(switched.layout.manualBreakBeforeSections).toEqual(['projects']);
    expect(switched.visibility.showPhone).toBe(false);
    expect(switched.visibility.showLinks).toBe(false);
    expect(switched.visibility.showDecorations).toBe(false);
    expect(switched.visibility.showSkillMeters).toBe(false);
    expect(switched.photoSettings.enabled).toBe(true);
    expect(switched.photoSettings.frame).toBe('circle');
    expect(switched.photoSettings.grayscale).toBe(true);
    expect(switched.showSourceBadges).toBe(true);
    expect(switched.icons.showContactIcons).toBe(true);
    expect(getTemplateVariantStyle('premium-baxter-rail').headerStyle).toBe(
      'two-tone-banner',
    );
  });
});
