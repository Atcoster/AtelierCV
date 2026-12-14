import type * as React from 'react';
import type {
  CareerProfile,
  CoverLetter,
  CustomCoverLetterLayoutStyle,
  CVColorConfig,
  CVDesignConfig,
  CVTypographyConfig,
} from '@/types';
import type { LocalizedCoverLetterDefaults } from '@/lib/i18n/cv-labels';
import type { AppLocale } from '@/lib/i18n/locales';

export interface SenderMetaItem {
  key: string;
  label: string;
}

export interface CoverLetterRendererProps {
  coverLetter: CoverLetter;
  design?: CVDesignConfig;
  profile?: CareerProfile;
  layoutStyle?: CustomCoverLetterLayoutStyle;
  scale?: number;
  showMarginGuides?: boolean;
  isPrint?: boolean;
  asPreview?: boolean;
  clipToSinglePage?: boolean;
  className?: string;
  id?: string;
}

export interface CoverLetterRenderContext {
  coverLetter: CoverLetter;
  effectiveDesign: CVDesignConfig;
  activeLayout: CustomCoverLetterLayoutStyle;
  asPreview: boolean;
  sheetWidthPx: number;
  sheetHeightPx: number;
  headingFamily: string;
  monoFamily: string;
  marginTopPx: number;
  marginRightPx: number;
  marginBottomPx: number;
  marginLeftPx: number;
  letterLocale: AppLocale;
  letterDefaults: LocalizedCoverLetterDefaults;
  resolvedRecipientTitle: string;
  resolvedSalutation: string;
  resolvedSignOff: string;
  sheetAriaLabel: string;
  senderName: string;
  senderMeta: SenderMetaItem[];
  formattedDate: string;
  senderInitials: string;
  signatureDisplayName: string;
  isDarkPrimary: boolean;
  inverseHeadingInk: string;
  inverseMutedInk: string;
  inverseRuleColor: string;
  iconTint: string;
  softAccentSurface: string;
  mediumAccentBorder: string;
  baseFontPt: number;
  nameSizePt: number;
  metaSizePt: number;
  dateSizePt: number;
  typography: CVTypographyConfig;
  colors: CVColorConfig;
  sheetStyle: React.CSSProperties;
}
