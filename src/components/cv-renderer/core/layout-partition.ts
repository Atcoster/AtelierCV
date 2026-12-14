import type { CVCustomSection, CVDesignConfig } from '@/types';
import { getTemplateVariantStyle, type ResolvedTemplateVariantStyle } from '@/lib/templates';

export const SIDEBAR_PREFERRED_SECTIONS = new Set([
  'skills',
  'languages',
  'certifications',
  'education',
  'volunteer',
  'recommendations',
  'strengths',
  'myTime',
  'lifePhilosophy',
  'interests',
]);

export const MODULAR_PERSONALITY_SECTIONS = [
  'keyAchievements',
  'strengths',
  'myTime',
  'lifePhilosophy',
  'interests',
] as const;

export const MODULAR_SIDEBAR_DEFAULT_SECTIONS = new Set([
  'strengths',
  'myTime',
  'lifePhilosophy',
  'interests',
]);

export function normalizeSectionOrder(sectionOrder: string[]): string[] {
  const existing = new Set(sectionOrder);
  const missing = MODULAR_PERSONALITY_SECTIONS.filter((k) => !existing.has(k));
  return missing.length > 0 ? [...sectionOrder, ...missing] : sectionOrder;
}

export function resolveEffectiveVariant(
  design: CVDesignConfig,
): ResolvedTemplateVariantStyle {
  const base = getTemplateVariantStyle(design.templateId);
  if (design.atsFriendlyMode) {
    return {
      ...base,
      headerStyle: 'masthead-rule',
      dividerStyle: 'hairline',
      skillStyle: 'inline-comma',
      languageStyle: 'inline',
      dateStyle: 'right-aligned-mono',
      bulletStyle: 'disc',
      sidebarTinted: false,
      timelineRail: false,
      sidebarStyle: 'clean',
      iconStyle: 'none',
      showContactIcons: false,
      showSectionIcons: false,
    };
  }

  const iconsCfg = design.icons;
  const layoutHeader = design.layout.headerStyle;
  const layoutSidebar = design.layout.sidebarStyle;

  const resolvedSidebarStyle =
    layoutSidebar && layoutSidebar !== 'auto' ? layoutSidebar : base.sidebarStyle;
  const resolvedIconStyle =
    iconsCfg?.style && iconsCfg.style !== 'none'
      ? iconsCfg.style
      : iconsCfg?.showContactIcons || iconsCfg?.showSectionIcons
        ? 'minimal'
        : 'none';

  return {
    ...base,
    headerStyle:
      layoutHeader && layoutHeader !== 'auto' ? layoutHeader : base.headerStyle,
    sidebarStyle: resolvedSidebarStyle,
    sidebarTinted:
      resolvedSidebarStyle === 'tinted' ||
      resolvedSidebarStyle === 'full-bleed-tinted' ||
      resolvedSidebarStyle === 'full-bleed-dark',
    dividerStyle:
      iconsCfg?.dividerStyle && iconsCfg.dividerStyle !== 'auto'
        ? iconsCfg.dividerStyle
        : base.dividerStyle,
    skillStyle:
      iconsCfg?.skillStyle && iconsCfg.skillStyle !== 'auto'
        ? iconsCfg.skillStyle
        : base.skillStyle,
    languageStyle:
      iconsCfg?.languageStyle && iconsCfg.languageStyle !== 'auto'
        ? iconsCfg.languageStyle
        : base.languageStyle,
    bulletStyle:
      iconsCfg?.bulletStyle && iconsCfg.bulletStyle !== 'auto'
        ? iconsCfg.bulletStyle
        : base.bulletStyle,
    iconStyle: resolvedIconStyle,
    showContactIcons: Boolean(iconsCfg?.showContactIcons),
    showSectionIcons: Boolean(iconsCfg?.showSectionIcons),
  };
}

export function partitionSectionsForLayout(
  design: CVDesignConfig,
  isTwoColumn: boolean,
): {
  mainKeys: string[];
  sidebarKeys: string[];
  customMain: CVCustomSection[];
  customSidebar: CVCustomSection[];
} {
  const hidden = new Set(design.hiddenSections);
  const overrides = design.sectionPlacementOverrides ?? {};
  const visibleStandard = normalizeSectionOrder(design.sectionOrder).filter(
    (key) => !hidden.has(key),
  );
  const isCustomHidden = (id: string) => hidden.has(`custom:${id}`) || hidden.has(id);
  const resolveCustomPlacement = (sec: CVCustomSection) =>
    overrides[`custom:${sec.id}`] ?? sec.placement;

  const customMain = design.customSections.filter(
    (sec) => !isCustomHidden(sec.id) && resolveCustomPlacement(sec) !== 'sidebar',
  );
  const customSidebar = design.customSections.filter(
    (sec) => !isCustomHidden(sec.id) && resolveCustomPlacement(sec) === 'sidebar',
  );

  if (!isTwoColumn) {
    return {
      mainKeys: visibleStandard,
      sidebarKeys: [],
      customMain: design.customSections.filter((sec) => !isCustomHidden(sec.id)),
      customSidebar: [],
    };
  }

  const sidebarKeys: string[] = [];
  const mainKeys: string[] = [];

  for (const key of visibleStandard) {
    const explicit = overrides[key];
    if (explicit === 'sidebar') {
      sidebarKeys.push(key);
    } else if (explicit === 'main') {
      mainKeys.push(key);
    } else if (
      key === 'education' &&
      visibleStandard.indexOf('education') < visibleStandard.indexOf('workExperience')
    ) {
      mainKeys.push(key);
    } else if (SIDEBAR_PREFERRED_SECTIONS.has(key)) {
      sidebarKeys.push(key);
    } else {
      mainKeys.push(key);
    }
  }

  return { mainKeys, sidebarKeys, customMain, customSidebar };
}
