import type * as React from 'react';
import type {
  CustomCoverLetterLayoutStyle,
  CVColorConfig,
  CVDesignConfig,
  CVTypographyConfig,
} from '@/types';
import { getLocalizedCoverLetterDefaults } from '@/lib/i18n/cv-labels';
import { LOCALE_META, SUPPORTED_LOCALES, type AppLocale } from '@/lib/i18n/locales';
import { getCachedMessages, translateClientMessage } from '@/lib/i18n/messages/loader';

/** Checks whether a cover-letter field matches any localized default value or is blank. */
export function matchesAnyLocaleDefault(
  value: string,
  field: 'recipientTitle' | 'salutation' | 'signOff',
): boolean {
  const normalized = value.trim().toLowerCase();
  if (!normalized) return true;
  return SUPPORTED_LOCALES.some((loc) => {
    const defaults = getLocalizedCoverLetterDefaults(loc);
    return defaults[field].trim().toLowerCase() === normalized;
  });
}

/** Resolves a localized document string with a static English fallback. */
export function resolveDocString(
  locale: AppLocale,
  key: string,
  fallback: string,
): string {
  const translated = translateClientMessage(getCachedMessages(locale), key);
  return translated === key ? fallback : translated;
}

/** Formats an ISO YYYY-MM-DD cover-letter date into the active document locale. */
export function formatCoverLetterDate(raw: string, locale: AppLocale): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (!match) return trimmed;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return trimmed;
  const bcp47 = LOCALE_META[locale]?.bcp47 ?? LOCALE_META.en.bcp47;
  return new Intl.DateTimeFormat(bcp47, {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(year, month - 1, day)));
}

/** Maps explicit overrides or CV design metadata to one of the 8 cover-letter layouts. */
export function resolveCoverLetterLayoutStyle(
  explicit: CustomCoverLetterLayoutStyle | undefined,
  design: CVDesignConfig,
  resolvedHeaderStyle: string,
): CustomCoverLetterLayoutStyle {
  if (explicit) return explicit;
  if (
    design.layout.blueprint === 'two-column-left' ||
    design.layout.sidebarPosition === 'left' ||
    design.layout.headerPosition === 'sidebar-top'
  ) {
    return 'left-sidebar';
  }
  if (resolvedHeaderStyle === 'monogram-badge') {
    return 'monogram-frame';
  }
  if (resolvedHeaderStyle === 'two-tone-banner') {
    return 'ribbon-accent';
  }
  if (
    resolvedHeaderStyle === 'full-bleed-banner' ||
    resolvedHeaderStyle === 'full-width-band'
  ) {
    return 'bold-header';
  }
  if (resolvedHeaderStyle === 'left-stripe') {
    return 'modern-split';
  }
  if (resolvedHeaderStyle === 'ribbon-accent') {
    return 'executive';
  }
  if (design.layout.headerPosition === 'centered-editorial') {
    return 'editorial';
  }
  if (
    design.layout.blueprint === 'minimal-letterpress' ||
    design.icons.dividerStyle === 'clean-space'
  ) {
    return 'minimal';
  }
  return 'minimal';
}

/** Builds the top-level sheet CSS style object for print and screen preview modes. */
export function buildCoverLetterSheetStyle(params: {
  isPrint: boolean;
  clipToSinglePage: boolean;
  widthMm: number;
  heightMm: number;
  sheetWidthPx: number;
  sheetHeightPx: number;
  colors: CVColorConfig;
  bodyFamily: string;
  baseFontPt: number;
  typography: CVTypographyConfig;
  activeLayout: CustomCoverLetterLayoutStyle;
  marginTopPx: number;
  marginRightPx: number;
  marginBottomPx: number;
  marginLeftPx: number;
  scale: number;
}): React.CSSProperties {
  const {
    isPrint,
    clipToSinglePage,
    widthMm,
    heightMm,
    sheetWidthPx,
    sheetHeightPx,
    colors,
    bodyFamily,
    baseFontPt,
    typography,
    activeLayout,
    marginTopPx,
    marginRightPx,
    marginBottomPx,
    marginLeftPx,
    scale,
  } = params;
  const isEdgeToEdgeSheet =
    activeLayout === 'bold-header' ||
    activeLayout === 'left-sidebar' ||
    activeLayout === 'executive' ||
    activeLayout === 'ribbon-accent';

  return {
    width: isPrint ? `${widthMm}mm` : `${sheetWidthPx}px`,
    minHeight: isPrint ? `${heightMm}mm` : `${sheetHeightPx}px`,
    height: !isPrint && clipToSinglePage ? `${sheetHeightPx}px` : undefined,
    overflow: !isPrint && clipToSinglePage ? 'hidden' : undefined,
    backgroundColor: colors.background,
    color: colors.body,
    fontFamily: bodyFamily,
    fontSize: `${baseFontPt}pt`,
    fontWeight: typography.fontWeight.body,
    lineHeight: Math.max(1.48, typography.lineHeight),
    letterSpacing: `${typography.letterSpacingEm}em`,
    paddingTop: isEdgeToEdgeSheet ? '0px' : `${marginTopPx}px`,
    paddingRight: isEdgeToEdgeSheet ? '0px' : `${marginRightPx}px`,
    paddingBottom: isEdgeToEdgeSheet ? '0px' : `${marginBottomPx}px`,
    paddingLeft: isEdgeToEdgeSheet ? '0px' : `${marginLeftPx}px`,
    position: 'relative',
    boxSizing: 'border-box',
    transform: !isPrint && scale !== 1 ? `scale(${scale})` : undefined,
    transformOrigin: !isPrint && scale !== 1 ? 'top left' : undefined,
    userSelect: 'text',
    display: activeLayout === 'left-sidebar' ? 'flex' : 'block',
  };
}
