import { resolveCvFontFamily } from '@/lib/fonts';
import { getLocalizedCoverLetterDefaults } from '@/lib/i18n/cv-labels';
import { getTemplateById } from '@/lib/templates';
import {
  contrastInkForBg,
  getInitials,
  hexToRgba,
  isDarkHexColor,
  mmToPx,
  resolveEffectiveVariant,
} from '../renderer-utils';
import {
  buildCoverLetterSheetStyle,
  formatCoverLetterDate,
  matchesAnyLocaleDefault,
  resolveCoverLetterLayoutStyle,
  resolveDocString,
} from './formatters';
import type {
  CoverLetterRenderContext,
  CoverLetterRendererProps,
  SenderMetaItem,
} from './types';

/** Computes normalized metrics, localized copy, inks, and sheet CSS for a cover letter. */
export function buildCoverLetterContext({
  coverLetter,
  design,
  profile,
  layoutStyle,
  scale = 1,
  isPrint = false,
  asPreview = false,
  clipToSinglePage = false,
}: CoverLetterRendererProps): CoverLetterRenderContext {
  const effectiveDesign = design ?? getTemplateById('editorial-classic').defaultDesign;
  const variant = resolveEffectiveVariant(effectiveDesign);
  const { paperSize, layout, typography, colors } = effectiveDesign;
  const activeLayout = resolveCoverLetterLayoutStyle(
    layoutStyle,
    effectiveDesign,
    variant.headerStyle,
  );

  const widthMm = paperSize.widthMm || 210;
  const heightMm = paperSize.heightMm || 297;
  const sheetWidthPx = mmToPx(widthMm);
  const sheetHeightPx = mmToPx(heightMm);
  const headingFamily = resolveCvFontFamily(typography.headingFont);
  const bodyFamily = resolveCvFontFamily(typography.bodyFont);
  const monoFamily = resolveCvFontFamily(typography.monoFont);

  const marginTopPx = mmToPx(Math.max(16, layout.marginsMm.top)) + layout.paddingPx;
  const marginRightPx = mmToPx(Math.max(16, layout.marginsMm.right)) + layout.paddingPx;
  const marginBottomPx = mmToPx(Math.max(16, layout.marginsMm.bottom)) + layout.paddingPx;
  const marginLeftPx = mmToPx(Math.max(16, layout.marginsMm.left)) + layout.paddingPx;

  const content = coverLetter.content;
  const letterLocale = content.documentLocale ?? 'en';
  const letterDefaults = getLocalizedCoverLetterDefaults(letterLocale);
  const resolvedRecipientTitle = matchesAnyLocaleDefault(content.recipientTitle, 'recipientTitle')
    ? letterDefaults.recipientTitle
    : content.recipientTitle.trim();
  const resolvedSalutation = matchesAnyLocaleDefault(content.salutation, 'salutation')
    ? letterDefaults.salutation
    : content.salutation.trim();
  const resolvedSignOff = matchesAnyLocaleDefault(content.signOff, 'signOff')
    ? letterDefaults.signOff
    : content.signOff.trim();

  const applicantFallback = resolveDocString(
    letterLocale,
    'coverLetters.rendererApplicantFallback',
    'Applicant Name',
  );
  const sheetAriaLabel = resolveDocString(
    letterLocale,
    'coverLetters.rendererSheetAria',
    'Cover letter document',
  );
  const senderName =
    content.senderName.trim() ||
    profile?.personalDetails.fullName.trim() ||
    applicantFallback;
  const senderEmail = content.senderEmail.trim() || profile?.personalDetails.email.trim() || '';
  const senderPhone = content.senderPhone.trim() || profile?.personalDetails.phone.trim() || '';
  const senderLocation =
    content.senderLocation.trim() || profile?.personalDetails.location.trim() || '';

  const senderMeta: SenderMetaItem[] = [
    senderEmail ? { key: 'email', label: senderEmail } : null,
    senderPhone ? { key: 'phone', label: senderPhone } : null,
    senderLocation ? { key: 'location', label: senderLocation } : null,
  ].filter((x): x is SenderMetaItem => Boolean(x));

  const formattedDate = content.dateLine
    ? formatCoverLetterDate(content.dateLine, letterLocale)
    : '';
  const senderInitials = getInitials(senderName);
  const signatureDisplayName = content.signatureName.trim() || senderName;

  const isDarkPrimary = isDarkHexColor(colors.primary);
  const inverseHeadingInk = contrastInkForBg(colors.primary, '#FFFFFF', '#181613');
  const inverseMutedInk = isDarkPrimary ? 'rgba(255,255,255,0.82)' : 'rgba(24,22,19,0.74)';
  const inverseRuleColor = isDarkPrimary ? 'rgba(255,255,255,0.22)' : 'rgba(24,22,19,0.18)';
  const iconTint = hexToRgba(colors.accent, 0.12);
  const softAccentSurface = hexToRgba(colors.primary, 0.065);
  const mediumAccentBorder = hexToRgba(colors.primary, 0.24);

  const baseFontPt = Math.max(9.8, typography.fontSizePt);
  const nameSizePt = Math.round(baseFontPt * typography.headingScale * 1.48 * 10) / 10;
  const metaSizePt = Math.max(8.2, baseFontPt * 0.85);
  const dateSizePt = Math.max(8.2, baseFontPt * 0.85);

  const sheetStyle = buildCoverLetterSheetStyle({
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
  });

  return {
    coverLetter,
    effectiveDesign,
    activeLayout,
    asPreview,
    sheetWidthPx,
    sheetHeightPx,
    headingFamily,
    monoFamily,
    marginTopPx,
    marginRightPx,
    marginBottomPx,
    marginLeftPx,
    letterLocale,
    letterDefaults,
    resolvedRecipientTitle,
    resolvedSalutation,
    resolvedSignOff,
    sheetAriaLabel,
    senderName,
    senderMeta,
    formattedDate,
    senderInitials,
    signatureDisplayName,
    isDarkPrimary,
    inverseHeadingInk,
    inverseMutedInk,
    inverseRuleColor,
    iconTint,
    softAccentSurface,
    mediumAccentBorder,
    baseFontPt,
    nameSizePt,
    metaSizePt,
    dateSizePt,
    typography,
    colors,
    sheetStyle,
  };
}
