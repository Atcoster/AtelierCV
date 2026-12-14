import type * as React from 'react';
import type { CareerProfile, CVColorConfig, CVDesignConfig, SourceRef } from '@/types';
import { getLocalizedCvDocumentLabels, getVerifiedBadgeLabel } from '@/lib/i18n/cv-labels';
import type { AppLocale } from '@/lib/i18n/locales';
import type { TemplateVariantStyle } from '@/lib/templates';
import { isDarkHexColor } from './color-utils';

export function getCvMicroLabels(locale: AppLocale = 'en') {
  const micro = getLocalizedCvDocumentLabels(locale).micro;
  return {
    coreSkillGroup: micro.coreSkillGroup,
    stackPrefix: micro.stack,
    gradePrefix: micro.grade,
    atConnector: micro.atConnector,
    credentialId: micro.credentialId,
    issuedBy: micro.issuedBy,
    verify: micro.verify,
    referencesOnRequest: micro.referencesOnRequest,
    clickToEdit: micro.clickToEdit,
    selectSectionAria: micro.selectSectionAria,
    editHeaderAria: micro.editHeaderAria,
    portraitAlt: micro.portraitAlt,
    personalDetailsLabel: micro.personalDetailsLabel,
    contactDetailsLabel: micro.contactDetailsLabel,
    summarySectionLabel: micro.summarySectionLabel,
  };
}

export function formatSourceBadgeText(
  refs?: SourceRef[],
  locale: AppLocale = 'en',
): string | null {
  if (!refs || refs.length === 0) return null;
  const verified = getVerifiedBadgeLabel(locale);
  const first = refs[0]!;
  if (first.fileName) {
    return `${verified} · ${first.fileName}`;
  }
  return `${verified} (${first.sourceType})`;
}

export function buildSectionHeadingStyle(
  design: CVDesignConfig,
  variant: TemplateVariantStyle,
  colors: CVColorConfig,
): React.CSSProperties {
  const basePt = design.typography.fontSizePt;
  const headingColor =
    !isDarkHexColor(colors.background) && !isDarkHexColor(colors.primary)
      ? colors.headings
      : colors.primary;
  return {
    fontSize: `${Math.max(8.5, basePt * 0.92)}pt`,
    fontWeight: design.typography.fontWeight.heading,
    letterSpacing: `${Math.max(0.05, design.typography.headingLetterSpacingEm + 0.07)}em`,
    textTransform: design.typography.sectionHeadingTransform,
    color: headingColor,
    borderBottom:
      variant.dividerStyle === 'double-rule'
        ? `2px double ${colors.dividers}`
        : variant.dividerStyle === 'hairline'
          ? `1px solid ${colors.dividers}`
          : undefined,
    paddingBottom:
      variant.dividerStyle === 'double-rule' ||
      variant.dividerStyle === 'hairline' ||
      variant.dividerStyle === 'accent-bar'
        ? '3px'
        : '2px',
  };
}

export function sectionHasContent(profile: CareerProfile, sectionKey: string): boolean {
  switch (sectionKey) {
    case 'summary':
      return Boolean(profile.summary.trim());
    case 'workExperience':
      return profile.workExperience.length > 0;
    case 'education':
      return profile.education.length > 0;
    case 'skills':
      return profile.skills.length > 0;
    case 'projects':
      return profile.projects.length > 0;
    case 'certifications':
      return profile.certifications.length > 0;
    case 'languages':
      return profile.languages.length > 0;
    case 'volunteer':
      return profile.volunteer.length > 0;
    case 'recommendations':
      return profile.recommendations.length > 0;
    case 'additionalSections':
      return profile.additionalSections.some((sec) => sec.items.length > 0);
    case 'keyAchievements':
      return (profile.keyAchievements?.length ?? 0) > 0;
    case 'strengths':
      return (profile.strengths?.length ?? 0) > 0;
    case 'myTime':
      return (profile.myTime?.length ?? 0) > 0;
    case 'lifePhilosophy':
      return Boolean(profile.lifePhilosophy?.quote?.trim());
    case 'interests':
      return (profile.interests?.length ?? 0) > 0;
    default:
      return false;
  }
}
