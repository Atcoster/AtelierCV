import type * as React from 'react';
import type { CareerProfile, CVCustomSection, CVDesignConfig } from '@/types';
import {
  getLocalizedCvDocumentLabels,
  getLocalizedSectionTitle,
} from '@/lib/i18n/cv-labels';
import type { AppLocale } from '@/lib/i18n/locales';
import {
  MODULAR_SIDEBAR_DEFAULT_SECTIONS,
  normalizeSectionOrder,
  sectionHasContent,
} from '../renderer-utils';

const SAMPLE_PERSONA_SUFFIX_RE =
  /\((Sample Persona|Perfil de Muestra|Voorbeeldprofiel|Beispielprofil|Profil de Démonstration)\)$/i;

/** Splits a display name into leading names, final surname, and optional sample-persona note. */
export function splitDisplayName(
  fullName: string,
  locale: AppLocale = 'en',
): {
  firstPart: string;
  lastPart: string;
  suffixNote: string | null;
} {
  const trimmed = fullName.trim() || getLocalizedCvDocumentLabels(locale).yourName;
  const sampleMatch = SAMPLE_PERSONA_SUFFIX_RE.exec(trimmed);
  const cleanName = sampleMatch ? trimmed.slice(0, sampleMatch.index).trim() : trimmed;
  const parts = cleanName.split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
    return { firstPart: cleanName, lastPart: '', suffixNote: sampleMatch ? sampleMatch[1]! : null };
  }
  return {
    firstPart: parts.slice(0, -1).join(' '),
    lastPart: parts[parts.length - 1]!,
    suffixNote: sampleMatch ? sampleMatch[1]! : null,
  };
}

/** Partitions visible standard and custom CV sections into main and sidebar buckets. */
export function partitionPremiumSections(
  design: CVDesignConfig,
  profile: CareerProfile,
  sidebarSet: Set<string>,
): {
  mainKeys: string[];
  sidebarKeys: string[];
  customMain: CVCustomSection[];
  customSidebar: CVCustomSection[];
} {
  const hidden = new Set(design.hiddenSections);
  const overrides = design.sectionPlacementOverrides ?? {};
  const visibleStandard = normalizeSectionOrder(design.sectionOrder).filter(
    (key) => !hidden.has(key) && sectionHasContent(profile, key),
  );
  const mainKeys: string[] = [];
  const sidebarKeys: string[] = [];
  for (const key of visibleStandard) {
    const explicit = overrides[key];
    if (explicit === 'sidebar') {
      sidebarKeys.push(key);
    } else if (explicit === 'main') {
      mainKeys.push(key);
    } else if (sidebarSet.has(key) || MODULAR_SIDEBAR_DEFAULT_SECTIONS.has(key)) {
      sidebarKeys.push(key);
    } else {
      mainKeys.push(key);
    }
  }
  const isCustomHidden = (id: string) => hidden.has(`custom:${id}`) || hidden.has(id);
  const resolveCustomPlacement = (sec: CVCustomSection) =>
    overrides[`custom:${sec.id}`] ?? sec.placement;
  const customMain = design.customSections.filter(
    (sec) =>
      !isCustomHidden(sec.id) &&
      sec.items.length > 0 &&
      resolveCustomPlacement(sec) !== 'sidebar',
  );
  const customSidebar = design.customSections.filter(
    (sec) =>
      !isCustomHidden(sec.id) &&
      sec.items.length > 0 &&
      resolveCustomPlacement(sec) === 'sidebar',
  );
  return { mainKeys, sidebarKeys, customMain, customSidebar };
}

/** Returns accessible click/keyboard props for interactive studio section selection. */
export function getInteractiveProps(
  sectionKey: string,
  label: string,
  isPrint: boolean,
  onSelectSection?: (k: string) => void,
  locale: AppLocale = 'en',
) {
  if (isPrint || !onSelectSection) return {};
  const selectTemplate = getLocalizedCvDocumentLabels(locale).micro.selectSectionAria;
  return {
    role: 'button' as const,
    tabIndex: 0,
    onClick: () => onSelectSection(sectionKey),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelectSection(sectionKey);
      }
    },
    'aria-label': selectTemplate.replace('{section}', label),
  };
}

/** Resolves the localized heading title for a standard CV section key. */
export function renderTitleForSection(key: string, locale: AppLocale = 'en'): string {
  return getLocalizedSectionTitle(key, locale);
}

/** Builds the full-bleed linear-gradient background CSS for sidebar templates. */
export function buildSidebarGradient(
  side: 'left' | 'right',
  sidebarPercent: number,
  sidebarColor: string,
  mainColor: string,
): string {
  if (side === 'left') {
    return `linear-gradient(to right, ${sidebarColor} 0%, ${sidebarColor} ${sidebarPercent}%, ${mainColor} ${sidebarPercent}%, ${mainColor} 100%)`;
  }
  const mainPercent = 100 - sidebarPercent;
  return `linear-gradient(to right, ${mainColor} 0%, ${mainColor} ${mainPercent}%, ${sidebarColor} ${mainPercent}%, ${sidebarColor} 100%)`;
}
