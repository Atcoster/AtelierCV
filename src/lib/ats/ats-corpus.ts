import type { CareerProfile, CVDesignConfig } from '@/types';

/** Flattens all visible CV profile and custom section fields into a lowercased searchable string. */
export function buildCvSearchableCorpus(
  profile: CareerProfile,
  designConfig?: CVDesignConfig,
): string {
  const hidden = new Set(designConfig?.hiddenSections ?? []);
  const customTexts = (designConfig?.customSections ?? [])
    .filter((sec) => !hidden.has(`custom:${sec.id}`) && !hidden.has(sec.id))
    .flatMap((sec) => [
      sec.title,
      ...sec.items.flatMap((item) => [
        item.heading,
        item.subheading,
        item.dateRange,
        item.description,
        ...item.bullets,
      ]),
    ]);

  return [
    profile.personalDetails.fullName,
    profile.headline,
    profile.summary,
    ...profile.workExperience.flatMap((w) => [
      w.role,
      w.company,
      w.summary,
      ...w.highlights,
      ...w.technologies,
      ...w.metrics,
    ]),
    ...profile.education.flatMap((e) => [
      e.institution,
      e.degree,
      e.fieldOfStudy,
      e.location,
      e.gpaOrGrade,
      e.honors,
      ...e.coursework,
    ]),
    ...profile.skills.map((s) => s.name),
    ...profile.certifications.flatMap((c) => [c.name, c.issuer, c.credentialId]),
    ...profile.projects.flatMap((p) => [
      p.name,
      p.role,
      p.organization,
      p.summary,
      ...p.highlights,
      ...p.technologies,
    ]),
    ...profile.languages.map((l) => `${l.language} ${l.cefrLevel ?? ''}`),
    ...profile.volunteer.flatMap((v) => [
      v.role,
      v.organization,
      v.cause,
      v.summary,
      ...v.highlights,
    ]),
    ...profile.recommendations.flatMap((r) => [
      r.authorName,
      r.authorTitle,
      r.authorCompany,
      r.quote,
    ]),
    ...profile.additionalSections.flatMap((sec) => [
      sec.title,
      ...sec.items.flatMap((item) => [item.title, item.subtitle, item.date, item.description]),
    ]),
    ...(profile.keyAchievements ?? []).flatMap((a) => [a.title, a.metric, a.description]),
    ...(profile.strengths ?? []).flatMap((s) => [s.title, s.description]),
    profile.lifePhilosophy?.quote ?? '',
    profile.lifePhilosophy?.author ?? '',
    ...(profile.interests ?? []).map((i) => i.label),
    ...customTexts,
  ]
    .join(' ')
    .toLowerCase();
}

/** Finds the first concrete CV section snippet mentioning a requirement term. */
export function findEvidenceSnippet(
  profile: CareerProfile,
  term: string,
  designConfig?: CVDesignConfig,
): string {
  const lower = term.toLowerCase();
  const matchedSkill = profile.skills.find((s) => s.name.toLowerCase().includes(lower));
  if (matchedSkill) return `Skill listed: ${matchedSkill.name}`;

  for (const exp of profile.workExperience) {
    const expText = `${exp.role} ${exp.summary} ${exp.highlights.join(' ')} ${exp.technologies.join(' ')}`.toLowerCase();
    if (expText.includes(lower)) return `${exp.role} at ${exp.company}`;
  }

  for (const ach of profile.keyAchievements ?? []) {
    if (`${ach.title} ${ach.metric} ${ach.description}`.toLowerCase().includes(lower)) {
      return `Key Achievement: ${ach.title}`;
    }
  }

  for (const str of profile.strengths ?? []) {
    if (`${str.title} ${str.description}`.toLowerCase().includes(lower)) {
      return `Strength: ${str.title}`;
    }
  }

  for (const proj of profile.projects) {
    if (`${proj.name} ${proj.summary} ${proj.technologies.join(' ')}`.toLowerCase().includes(lower)) {
      return `Project: ${proj.name}`;
    }
  }

  for (const cert of profile.certifications) {
    if (cert.name.toLowerCase().includes(lower)) return `Certification: ${cert.name}`;
  }

  for (const vol of profile.volunteer) {
    if (`${vol.role} ${vol.organization} ${vol.summary} ${vol.highlights.join(' ')}`.toLowerCase().includes(lower)) {
      return `Volunteer: ${vol.role} at ${vol.organization}`;
    }
  }

  for (const sec of profile.additionalSections) {
    for (const item of sec.items) {
      if (`${sec.title} ${item.title} ${item.subtitle} ${item.description}`.toLowerCase().includes(lower)) {
        return `${sec.title}: ${item.title}`;
      }
    }
  }

  const hidden = new Set(designConfig?.hiddenSections ?? []);
  for (const custom of designConfig?.customSections ?? []) {
    if (hidden.has(`custom:${custom.id}`) || hidden.has(custom.id)) continue;
    for (const item of custom.items) {
      if (`${custom.title} ${item.heading} ${item.description} ${item.bullets.join(' ')}`.toLowerCase().includes(lower)) {
        return `${custom.title}: ${item.heading}`;
      }
    }
  }

  if (profile.summary.toLowerCase().includes(lower)) {
    return 'Referenced in Professional Summary';
  }

  return '';
}
