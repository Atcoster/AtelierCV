import type {
  CareerProfile,
  CVColorConfig,
  CVDesignConfig,
  CVVisibilityConfig,
} from '@/types';
import type { AppLocale } from '@/lib/i18n/locales';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';

export interface PremiumSectionRenderOptions {
  timelineMode?: 'none' | 'dots' | 'baxter-spine' | 'stacked-gutter';
  datePillBg?: string;
  datePillFg?: string;
  twoColumnRefs?: boolean;
  slashSkillCategories?: boolean;
  capsuleLanguageTrack?: boolean;
  dateBeforeRole?: boolean;
  cloneArrowBullets?: boolean;
}

export interface PremiumSectionContext {
  profile: CareerProfile;
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  colors: CVColorConfig;
  isSidebar: boolean;
  isPrint: boolean;
  isInteractive: boolean;
  options: PremiumSectionRenderOptions;
  docLocale: AppLocale;
  monoFamily: string;
  avoidBreak: boolean;
  dateSize: string;
  timelineMode: 'none' | 'dots' | 'baxter-spine' | 'stacked-gutter';
  cloneArrow: boolean;
  arrowColor: string;
}

export type PremiumHeadingStyleType =
  | 'aurelia-circle'
  | 'baxter-pill'
  | 'horizon-bar'
  | 'horizon-boxed'
  | 'bronze-tab'
  | 'noir-bar'
  | 'facet-ribbon'
  | 'ivory-rule'
  | 'teal-rule'
  | 'gilt-rule'
  | 'avant-editorial'
  | 'botanical-rule'
  | 'sapphire-tick'
  | 'clone-dashed'
  | 'clean-line';

export interface PremiumSectionHeadingProps {
  sectionKey: string;
  title: string;
  styleType: PremiumHeadingStyleType;
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  colors: CVColorConfig;
  visibility: CVVisibilityConfig;
  inverse?: boolean;
}

export interface PremiumHeadingVariantProps {
  sectionKey: string;
  title: string;
  design: CVDesignConfig;
  colors: CVColorConfig;
  visibility: CVVisibilityConfig;
  headingFamily: string;
  headingPt: number;
  showIcon: boolean;
  inverse: boolean;
}
