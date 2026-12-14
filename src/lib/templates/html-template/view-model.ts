import type { CareerProfile, CVDesignConfig } from '@/types';
import { formatLocalizedDateRange, getLocalizedSectionTitle } from '@/lib/export/localization';
import type { AppLocale } from '@/lib/i18n/locales';

/** Builds the safe plain-object view model bound from profile + design + locale. */
export function buildTemplateViewModel(
  profile: CareerProfile,
  design: CVDesignConfig,
): Record<string, unknown> {
  const locale: AppLocale = design.documentLocale ?? 'en';
  const pd = profile.personalDetails;
  const contacts = [
    pd.email,
    pd.phone,
    pd.location,
    pd.linkedinUrl,
    pd.githubUrl,
    pd.portfolioUrl,
    pd.website,
  ].filter(Boolean);

  return {
    fullName: pd.fullName || 'Your Name',
    headline: profile.headline || '',
    email: pd.email || '',
    phone: pd.phone || '',
    location: pd.location || '',
    website: pd.portfolioUrl || pd.website || pd.linkedinUrl || '',
    photoUrl: pd.photoConfig.dataUrl || '',
    contacts,
    contactsInline: contacts.join('  ·  '),
    summary: profile.summary || '',
    workExperience: profile.workExperience.map((w) => ({
      role: w.role,
      company: w.company,
      location: w.location,
      dateRange: formatLocalizedDateRange(w.startDate, w.endDate, w.isCurrent, locale),
      summary: w.summary,
      highlights: w.highlights,
    })),
    education: profile.education.map((e) => ({
      degree: [e.degree, e.fieldOfStudy].filter(Boolean).join(', '),
      institution: e.institution,
      location: e.location,
      dateRange: formatLocalizedDateRange(e.startDate, e.endDate, false, locale),
      honors: e.honors || e.gpaOrGrade || '',
    })),
    skills: profile.skills.map((s) => ({ name: s.name, category: s.category || '' })),
    skillsInline: profile.skills.map((s) => s.name).join(' · '),
    languages: profile.languages.map((l) => ({ name: l.language, proficiency: l.proficiency })),
    projects: profile.projects.map((p) => ({
      name: p.name,
      role: p.role,
      url: p.url,
      dateRange: formatLocalizedDateRange(p.startDate, p.endDate, false, locale),
      summary: p.summary,
      highlights: p.highlights,
    })),
    certifications: profile.certifications.map((c) => ({ name: c.name, issuer: c.issuer })),
    labels: {
      summary: getLocalizedSectionTitle('summary', locale),
      workExperience: getLocalizedSectionTitle('workExperience', locale),
      education: getLocalizedSectionTitle('education', locale),
      skills: getLocalizedSectionTitle('skills', locale),
      languages: getLocalizedSectionTitle('languages', locale),
      projects: getLocalizedSectionTitle('projects', locale),
      certifications: getLocalizedSectionTitle('certifications', locale),
    },
  };
}
