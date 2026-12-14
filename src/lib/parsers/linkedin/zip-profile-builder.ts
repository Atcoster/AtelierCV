import { formatCompactDateValue } from '@/lib/i18n/date-parse';
import { CareerProfileSchema, type CareerProfile } from '@/types';
import { inferUnassignedTarget } from '../lossless-capture';
import { makeLinkedInId } from './text-utils';
import type { LinkedInCsvTables } from './types';
import {
  buildAdditionalSections,
  buildWorkExperienceRows,
  mapZipLanguageProficiency,
  parseLinkedInWebsitesField,
} from './zip-field-helpers';

export function buildProfileFromLinkedInCsvs(
  tables: LinkedInCsvTables,
  fileName: string,
): CareerProfile {
  const {
    profileRows,
    emailRows,
    phoneRows,
    positionRows,
    educationRows,
    skillRows,
    certRows,
    langRows,
    projectRows,
    honorRows,
    publicationRows,
    volunteerRows,
    recRows,
    courseRows,
  } = tables;

  const firstProfile = profileRows[0] ?? {};
  const fullName = [firstProfile['first name'], firstProfile['last name']]
    .filter(Boolean)
    .join(' ')
    .trim();

  const primaryEmailRow =
    emailRows.find((r) => /yes|true|1/i.test(r['primary'] ?? '')) ?? emailRows[0];
  const email =
    firstProfile['email address']?.trim() || primaryEmailRow?.['email address']?.trim() || '';
  const phone = phoneRows[0]?.['number']?.trim() || phoneRows[0]?.['phone number']?.trim() || '';
  const websiteInfo = parseLinkedInWebsitesField(firstProfile['websites']);

  const sourceRef = {
    id: makeLinkedInId('src'),
    sourceType: 'linkedin-zip' as const,
    fileName,
    sectionHint: 'linkedin-archive',
    extractedAt: new Date().toISOString(),
    confidence: 0.96,
  };

  return CareerProfileSchema.parse({
    personalDetails: {
      fullName,
      email,
      phone,
      location: firstProfile['geo location'] || firstProfile['address'] || '',
      website: websiteInfo.website,
      githubUrl: websiteInfo.githubUrl,
      portfolioUrl: websiteInfo.portfolioUrl,
      links: websiteInfo.links,
      sourceRefs: [sourceRef],
    },
    headline: firstProfile['headline'] ?? '',
    summary: firstProfile['summary'] ?? '',
    workExperience: buildWorkExperienceRows(positionRows, sourceRef),
    education: educationRows.map((r) => ({
      id: makeLinkedInId('edu'),
      institution: r['school name'] || 'Institution',
      degree: r['degree name'] || 'Degree',
      fieldOfStudy: r['notes'] || '',
      honors: r['activities'] || '',
      startDate: formatCompactDateValue(r['start date'] || ''),
      endDate: formatCompactDateValue(r['end date'] || ''),
      sourceRefs: [sourceRef],
    })),
    skills: skillRows
      .filter((r) => Boolean(r['name']))
      .map((r) => ({
        id: makeLinkedInId('sk'),
        name: r['name']!,
        category: 'Core',
        proficiency: 'proficient' as const,
        sourceRefs: [sourceRef],
      })),
    certifications: certRows
      .filter((r) => Boolean(r['name']))
      .map((r) => ({
        id: makeLinkedInId('cert'),
        name: r['name']!,
        issuer: r['authority'] || '',
        issueDate: formatCompactDateValue(r['started on'] || ''),
        expiryDate: formatCompactDateValue(r['finished on'] || ''),
        credentialId: r['license number'] || '',
        credentialUrl: r['url'] || '',
        sourceRefs: [sourceRef],
      })),
    languages: langRows
      .filter((r) => Boolean(r['name']))
      .map((r) => ({
        id: makeLinkedInId('lang'),
        language: r['name']!,
        proficiency: mapZipLanguageProficiency(r['proficiency']),
        sourceRefs: [sourceRef],
      })),
    projects: projectRows
      .filter((r) => Boolean(r['title']))
      .map((r) => ({
        id: makeLinkedInId('proj'),
        name: r['title']!,
        summary: r['description'] || '',
        startDate: r['started on'] || '',
        endDate: r['finished on'] || '',
        url: r['url'] || '',
        sourceRefs: [sourceRef],
      })),
    volunteer: volunteerRows
      .filter((r) => Boolean(r['organization'] || r['role']))
      .map((r) => ({
        id: makeLinkedInId('vol'),
        organization: r['organization'] || 'Organization',
        role: r['role'] || 'Volunteer',
        cause: r['cause'] || '',
        startDate: r['started on'] || '',
        endDate: r['finished on'] || '',
        summary: r['description'] || '',
        highlights: [],
        sourceRefs: [sourceRef],
      })),
    recommendations: recRows
      .filter((r) => Boolean(r['text']))
      .map((r) => ({
        id: makeLinkedInId('rec'),
        authorName: [r['first name'], r['last name']].filter(Boolean).join(' ').trim() || 'Colleague',
        authorTitle: r['job title'] || '',
        authorCompany: r['company'] || '',
        relationship: '',
        quote: r['text']!,
        date: r['creation date'] || '',
        sourceRefs: [sourceRef],
      })),
    additionalSections: buildAdditionalSections(honorRows, publicationRows, sourceRef),
    unassignedItems: courseRows
      .filter((r) => Boolean(r['name'] || r['title']))
      .slice(0, 40)
      .map((r) => {
        const label = [r['name'] || r['title'], r['number']].filter(Boolean).join(' — ');
        return {
          id: makeLinkedInId('una'),
          text: label,
          sourceHint: 'Courses',
          suggestedTarget: inferUnassignedTarget(label, 'Courses'),
          reason: 'linkedin-zip-courses',
        };
      }),
    sources: [sourceRef],
    updatedAt: new Date().toISOString(),
  });
}
