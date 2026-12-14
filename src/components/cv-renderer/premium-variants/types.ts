import type * as React from 'react';
import type {
  CareerProfile,
  CVColorConfig,
  CVCustomSection,
  CVDesignConfig,
  PremiumVariant,
} from '@/types';
import type { AppLocale } from '@/lib/i18n';
import type { getLocalizedCvDocumentLabels } from '@/lib/i18n/cv-labels';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import type { PremiumSectionHeading } from '../premium-parts';
import type { ContactEntry, resolveVisibility } from '../renderer-utils';

export type PremiumHeadingStyleType = Parameters<typeof PremiumSectionHeading>[0]['styleType'];

export interface PremiumVariantContext {
  profile: CareerProfile;
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  isPrint: boolean;
  isInteractive: boolean;
  isContinuationPage: boolean;
  selectedSection: string | null;
  onSelectSection?: (sectionKey: string) => void;
  docLocale: AppLocale;
  docLabels: ReturnType<typeof getLocalizedCvDocumentLabels>;
  contactTitle: string;
  visibility: ReturnType<typeof resolveVisibility>;
  headingFamily: string;
  bodyFamily: string;
  contacts: ContactEntry[];
  fullName: string;
  firstPart: string;
  lastPart: string;
  headline: string;
  showPhoto: boolean;
  NameTag: 'div' | 'h1';
  sidebarPercent: number;
  mainPercent: number;
  marginTopPx: number;
  marginRightPx: number;
  marginBottomPx: number;
  marginLeftPx: number;
  mainKeys: string[];
  sidebarKeys: string[];
  customMain: CVCustomSection[];
  customSidebar: CVCustomSection[];
  darkRailColors: CVColorConfig;
}

export interface PremiumVariantProps {
  ctx: PremiumVariantContext;
}

export type PremiumVariantComponent = React.FC<PremiumVariantProps>;

const SIDEBAR_SECTION_MAP: Partial<Record<PremiumVariant, readonly string[]>> = {
  'aurelia-split': ['skills', 'languages', 'certifications', 'keyAchievements'],
  'baxter-rail': ['recommendations', 'education', 'languages', 'certifications'],
  'horizon-ribbon': ['skills', 'languages', 'certifications'],
  'arch-obsidian': ['skills', 'languages', 'certifications'],
  'bronze-cards': ['education', 'certifications', 'languages'],
  'noir-bento': ['skills', 'languages', 'certifications', 'recommendations'],
  'facet-rings': ['skills', 'certifications'],
  'ivory-editorial': ['education', 'skills', 'languages', 'certifications'],
  'champagne-band': ['skills', 'education', 'languages', 'certifications'],
  'vital-teal': ['summary', 'skills', 'certifications'],
  'coral-capsule': ['education', 'certifications', 'skills', 'languages'],
  'obsidian-gilt': ['skills', 'education', 'languages', 'certifications'],
  'vermilion-avant': ['skills', 'languages', 'certifications', 'keyAchievements'],
  'botanical-atelier': ['skills', 'education', 'languages', 'certifications', 'interests'],
  'sapphire-executive': ['skills', 'education', 'certifications', 'languages'],
  'maritime-arch': ['education', 'recommendations', 'languages', 'certifications'],
  'composable-clone': ['education', 'languages', 'interests', 'certifications', 'volunteer', 'additionalSections'],
  'universal-clone': ['skills', 'certifications', 'languages', 'recommendations'],
};

const DEFAULT_SIDEBAR_SECTIONS = ['skills', 'languages', 'certifications', 'education'] as const;

export function getSidebarSectionSet(premiumVariant: PremiumVariant): Set<string> {
  return new Set(SIDEBAR_SECTION_MAP[premiumVariant] ?? DEFAULT_SIDEBAR_SECTIONS);
}
