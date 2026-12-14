import type {
  CareerProfile,
  CoverLetter,
  CVCustomSection,
  CVDocument,
  EducationItem,
  InterestItem,
  LanguageItem,
  RecommendationItem,
} from '@/types';
import type { AppLocale } from '@/lib/i18n/locales';
import {
  getEffectiveSectionOrder,
  getExportMetaLabels,
  getLocalizedProficiency,
  isSectionHidden,
  resolveCvLocale,
  type ExportMetaLabels,
} from './localization';

export interface CvExportContext {
  profile: CareerProfile;
  locale: AppLocale;
  metaLabels: ExportMetaLabels;
  customById: Map<string, CVCustomSection>;
  visibleSectionKeys: string[];
}

export function createCvExportContext(cv: CVDocument): CvExportContext {
  const locale = resolveCvLocale(cv);
  const hidden = new Set(cv.designConfig.hiddenSections);
  const customById = new Map(cv.designConfig.customSections.map((sec) => [sec.id, sec]));
  const visibleSectionKeys = getEffectiveSectionOrder(cv).filter(
    (key) => !isSectionHidden(hidden, key),
  );

  return {
    profile: cv.profileSnapshot,
    locale,
    metaLabels: getExportMetaLabels(locale),
    customById,
    visibleSectionKeys,
  };
}

export function collectCvContactItems(profile: CareerProfile): string[] {
  const pd = profile.personalDetails;
  return Array.from(
    new Set(
      [
        pd.email,
        pd.phone,
        pd.location,
        pd.linkedinUrl,
        pd.githubUrl,
        pd.portfolioUrl,
        pd.website,
        ...pd.links.map((l) => l.url),
      ].filter(Boolean),
    ),
  );
}

export function collectCoverLetterContactItems(letter: CoverLetter): string[] {
  const c = letter.content;
  return [c.senderEmail, c.senderPhone, c.senderLocation].filter(Boolean);
}

export function resolveCustomSection(
  customById: Map<string, CVCustomSection>,
  key: string,
): CVCustomSection | undefined {
  const customId = key.startsWith('custom:') ? key.slice(7) : key;
  return customById.get(customId);
}

export function formatEducationHeading(edu: EducationItem, metaLabels: ExportMetaLabels): string {
  return `${edu.degree}${edu.fieldOfStudy ? ` ${metaLabels.inConnector} ${edu.fieldOfStudy}` : ''}`;
}

export function formatEducationHonorsGpa(
  edu: EducationItem,
  metaLabels: ExportMetaLabels,
  separator: string,
): string {
  return [
    edu.gpaOrGrade ? `${metaLabels.grade}: ${edu.gpaOrGrade}` : '',
    edu.honors ? `${metaLabels.honors}: ${edu.honors}` : '',
  ]
    .filter(Boolean)
    .join(separator);
}

export function formatLanguagesSummary(
  languages: LanguageItem[],
  locale: AppLocale,
  separator: string,
): string {
  return languages
    .map(
      (l) =>
        `${l.language} (${getLocalizedProficiency(l.proficiency, locale)}${l.cefrLevel ? `, ${l.cefrLevel}` : ''})`,
    )
    .join(separator);
}

export function formatInterestsSummary(interests: InterestItem[] | undefined): string {
  return (interests ?? [])
    .map((i) => i.label.trim())
    .filter(Boolean)
    .join(', ');
}

export function formatRecommendationAttribution(rec: RecommendationItem): string {
  return [rec.authorName, rec.authorTitle, rec.authorCompany].filter(Boolean).join(', ');
}

export function resolvePaperOverride(
  rawPaper?: string,
): { format: 'Letter' | 'A4'; widthMm: number; heightMm: number } | null {
  const normalized = (rawPaper ?? '').trim().toUpperCase();
  if (normalized === 'LETTER') {
    return { format: 'Letter', widthMm: 215.9, heightMm: 279.4 };
  }
  if (normalized === 'A4') {
    return { format: 'A4', widthMm: 210, heightMm: 297 };
  }
  return null;
}

export function formatTechnologiesLine(
  technologies: string[],
  metaLabels: ExportMetaLabels,
): string {
  return `${metaLabels.technologies}: ${technologies.join(', ')}`;
}
