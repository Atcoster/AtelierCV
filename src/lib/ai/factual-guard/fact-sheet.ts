import type { CareerProfile } from '@/types';

export function buildVerifiedFactSheet(profile: CareerProfile): string {
  const lines: string[] = [
    `Name: ${profile.personalDetails.fullName || 'Candidate'}`,
    `Location: ${profile.personalDetails.location || 'Not specified'}`,
    `Headline: ${profile.headline || 'Not specified'}`,
    `Summary: ${profile.summary || 'Not specified'}`,
    'Work Experience:',
    ...profile.workExperience.map(
      (w) =>
        `- ${w.role} at ${w.company} (${w.startDate} - ${w.isCurrent ? 'Present' : w.endDate}): ${w.summary} | Highlights: ${w.highlights.join(' ; ')} | Tech: ${w.technologies.join(', ')}`,
    ),
    'Education:',
    ...profile.education.map(
      (e) => `- ${e.degree} in ${e.fieldOfStudy} at ${e.institution} (${e.startDate} - ${e.endDate})`,
    ),
    `Skills: ${profile.skills.map((s) => s.name).join(', ')}`,
    `Certifications: ${profile.certifications.map((c) => c.name).join(', ')}`,
    `Languages: ${profile.languages.map((l) => `${l.language} (${l.proficiency})`).join(', ')}`,
    'Projects:',
    ...profile.projects.map((p) => `- ${p.name}: ${p.summary} ${p.highlights.join(' ; ')}`),
    ...(profile.volunteer.length > 0
      ? [
          'Volunteer Experience:',
          ...profile.volunteer.map(
            (v) =>
              `- ${v.role} at ${v.organization} (${v.startDate} - ${v.endDate}): ${v.summary} ${v.highlights.join(' ; ')}`,
          ),
        ]
      : []),
    ...(profile.recommendations.length > 0
      ? [
          'Recommendations:',
          ...profile.recommendations.map(
            (r) =>
              `- ${r.authorName}${r.authorTitle ? `, ${r.authorTitle}` : ''}${r.authorCompany ? ` at ${r.authorCompany}` : ''}: "${r.quote}"`,
          ),
        ]
      : []),
    ...(profile.additionalSections.length > 0
      ? [
          'Additional Sections:',
          ...profile.additionalSections.flatMap((sec) =>
            sec.items.map(
              (item) =>
                `- [${sec.title}] ${item.title}${item.subtitle ? ` (${item.subtitle})` : ''}${item.date ? ` [${item.date}]` : ''}: ${item.description}`,
            ),
          ),
        ]
      : []),
  ];
  return lines.join('\n');
}
