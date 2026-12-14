import type { CareerProfile } from '@/types';
import {
  METRIC_PATTERN,
  type VerifiedCorpus,
  type VerifiedEvidenceEntry,
} from './types';

export function collectVerifiedCorpus(profile: CareerProfile): VerifiedCorpus {
  const evidenceEntries: VerifiedEvidenceEntry[] = [];

  if (profile.summary.trim()) {
    evidenceEntries.push({
      label: 'Verified Professional Summary',
      text: profile.summary,
      section: 'summary',
      refs: profile.sources,
    });
  }

  for (const exp of profile.workExperience) {
    evidenceEntries.push({
      label: `${exp.role} at ${exp.company}`,
      text: [
        exp.role,
        exp.company,
        exp.location,
        exp.startDate,
        exp.endDate,
        exp.summary,
        ...exp.highlights,
        ...exp.technologies,
        ...exp.metrics,
      ].join(' '),
      section: `workExperience:${exp.id}`,
      refs: exp.sourceRefs,
    });
  }

  for (const edu of profile.education) {
    evidenceEntries.push({
      label: `${edu.degree} ${edu.fieldOfStudy} — ${edu.institution}`.trim(),
      text: [
        edu.institution,
        edu.degree,
        edu.fieldOfStudy,
        edu.location,
        edu.startDate,
        edu.endDate,
        edu.gpaOrGrade,
        edu.honors,
        ...edu.coursework,
      ].join(' '),
      section: `education:${edu.id}`,
      refs: edu.sourceRefs,
    });
  }

  for (const proj of profile.projects) {
    evidenceEntries.push({
      label: `Project: ${proj.name}`,
      text: [
        proj.name,
        proj.role,
        proj.organization,
        proj.startDate,
        proj.endDate,
        proj.summary,
        ...proj.highlights,
        ...proj.technologies,
      ].join(' '),
      section: `projects:${proj.id}`,
      refs: proj.sourceRefs,
    });
  }

  for (const cert of profile.certifications) {
    evidenceEntries.push({
      label: `Certification: ${cert.name}`,
      text: [cert.name, cert.issuer, cert.issueDate, cert.credentialId].join(' '),
      section: `certifications:${cert.id}`,
      refs: cert.sourceRefs,
    });
  }

  for (const vol of profile.volunteer) {
    evidenceEntries.push({
      label: `Volunteer: ${vol.role} at ${vol.organization}`,
      text: [
        vol.role,
        vol.organization,
        vol.cause,
        vol.startDate,
        vol.endDate,
        vol.summary,
        ...vol.highlights,
      ].join(' '),
      section: `volunteer:${vol.id}`,
      refs: vol.sourceRefs,
    });
  }

  for (const rec of profile.recommendations) {
    evidenceEntries.push({
      label: `Recommendation: ${rec.authorName}`,
      text: [
        rec.authorName,
        rec.authorTitle,
        rec.authorCompany,
        rec.relationship,
        rec.quote,
        rec.date,
      ].join(' '),
      section: `recommendations:${rec.id}`,
      refs: rec.sourceRefs,
    });
  }

  for (const sec of profile.additionalSections) {
    evidenceEntries.push({
      label: `${sec.title}`,
      text: [
        sec.title,
        ...sec.items.flatMap((i) => [i.title, i.subtitle, i.date, i.description, i.url]),
      ].join(' '),
      section: `additionalSections:${sec.id}`,
      refs: sec.sourceRefs,
    });
  }

  const fullCorpus = [
    profile.personalDetails.fullName,
    profile.personalDetails.location,
    profile.headline,
    ...profile.skills.map((s) => s.name),
    ...profile.languages.map((l) => `${l.language} ${l.proficiency} ${l.cefrLevel ?? ''}`),
    ...evidenceEntries.map((e) => e.text),
  ].join(' ');

  const verifiedMetrics = new Set(
    (fullCorpus.match(METRIC_PATTERN) ?? []).map((m) => m.toLowerCase().replace(/\s+/g, '')),
  );

  const verifiedYears = new Set(fullCorpus.match(/\b(?:19|20)\d{2}\b/g) ?? []);

  return {
    corpusLower: fullCorpus.toLowerCase(),
    verifiedMetrics,
    verifiedYears,
    evidenceEntries,
  };
}
