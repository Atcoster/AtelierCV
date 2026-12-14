import type { CoverLetter } from '@/types';
import {
  DEFAULT_LOCALE,
  getLocalizedCoverLetterDefaults,
  type AppLocale,
} from '@/lib/i18n';
import { getLocalizedSampleProfile } from '../sample-profile';
import { translateOrFallback } from './localization';
import { sanitizeHexColor, type CoverLetterTemplate } from './types';

/**
 * Builds a realistic, fully localized sample CoverLetter for live A4 previews
 * across template gallery cards, preview modals, and the AI template studio.
 */
export function buildSampleCoverLetterForTemplate(
  template: Pick<CoverLetterTemplate, 'id' | 'name' | 'tone' | 'layoutStyle' | 'accentColor'>,
  locale: AppLocale = DEFAULT_LOCALE,
  accentOverride?: string,
): CoverLetter {
  const sampleProfile = getLocalizedSampleProfile(locale);
  const defaults = getLocalizedCoverLetterDefaults(locale);
  const toneKey = template.tone;
  const sampleBase = `coverLetterTemplates.sampleLetters.${toneKey}`;

  const rawName =
    sampleProfile.personalDetails.preferredName?.trim() ||
    sampleProfile.personalDetails.fullName.replace(/\s*\(.*?\)\s*/g, '').trim() ||
    'Elena Vance';

  const recipientName = translateOrFallback(
    locale,
    `${sampleBase}.recipientName`,
    'Claire Beaumont',
  );
  const companyName = translateOrFallback(
    locale,
    `${sampleBase}.companyName`,
    'Meridian Design Group',
  );
  const roleTitle = translateOrFallback(
    locale,
    `${sampleBase}.roleTitle`,
    'Staff Product Systems Designer',
  );
  const openingParagraph = translateOrFallback(
    locale,
    `${sampleBase}.opening`,
    defaults.placeholderOpening,
  );
  const body1 = translateOrFallback(
    locale,
    `${sampleBase}.body1`,
    defaults.placeholderBody,
  );
  const body2 = translateOrFallback(locale, `${sampleBase}.body2`, '');
  const closingParagraph = translateOrFallback(
    locale,
    `${sampleBase}.closing`,
    defaults.signOff,
  );

  const safeAccent = sanitizeHexColor(accentOverride || template.accentColor, '#1B4332');
  const nowIso = '2026-12-07T09:00:00.000Z';

  return {
    id: `sample-preview-${template.id}`,
    userId: 'sample-preview',
    cvId: null,
    jobAnalysisId: null,
    title: `${companyName} — ${roleTitle}`,
    recipientName,
    companyName,
    roleTitle,
    tone: template.tone,
    isDemo: true,
    createdAt: nowIso,
    updatedAt: nowIso,
    content: {
      documentLocale: locale,
      templateId: template.id,
      accentColor: safeAccent,
      senderName: rawName,
      senderEmail: sampleProfile.personalDetails.email,
      senderPhone: sampleProfile.personalDetails.phone,
      senderLocation: sampleProfile.personalDetails.location,
      dateLine: '2026-12-07',
      recipientTitle: defaults.recipientTitle,
      salutation: defaults.salutation,
      openingParagraph,
      bodyParagraphs: body2 ? [body1, body2] : [body1],
      closingParagraph,
      signOff: defaults.signOff,
      signatureName: rawName,
    },
  };
}
