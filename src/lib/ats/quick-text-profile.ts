import { CareerProfileSchema, type CareerProfile } from '@/types';

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;
const PHONE_RE = /(?:\+?\d[\d\s().-]{7,}\d)/;
const URL_RE = /https?:\/\/[^\s)]+/gi;
const BULLET_PREFIX_RE = /^[-•*–—\d.)\s]+/;

/**
 * Converts raw pasted or uploaded plain-text resume content into a normalized
 * CareerProfile strictly in memory so client-side ATS & bullet checks run offline.
 */
export function buildQuickProfileFromText(
  rawText: string,
  targetRole = '',
): CareerProfile {
  const trimmed = rawText.trim();
  const lines = trimmed
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const email = trimmed.match(EMAIL_RE)?.[0] ?? '';
  const phone = trimmed.match(PHONE_RE)?.[0]?.trim() ?? '';
  const urls = trimmed.match(URL_RE) ?? [];
  const linkedinUrl = urls.find((u) => u.toLowerCase().includes('linkedin.com')) ?? '';
  const githubUrl = urls.find((u) => u.toLowerCase().includes('github.com')) ?? '';

  const highlights: string[] = [];
  const skillTokens = new Set<string>();
  const summaryLines: string[] = [];

  for (const line of lines) {
    const isBullet = /^[-•*–—]/.test(line);
    const cleaned = line.replace(BULLET_PREFIX_RE, '').trim();
    if (!cleaned) continue;

    if (/^(skills|technologies|stack|tools)\s*:/i.test(line)) {
      const afterColon = line.split(':').slice(1).join(':');
      for (const part of afterColon.split(/[,|/;]/)) {
        const token = part.trim();
        if (token.length >= 2 && token.length <= 40) skillTokens.add(token);
      }
      continue;
    }

    const words = cleaned.split(/\s+/).length;
    if (isBullet || (words >= 6 && highlights.length < 18)) {
      highlights.push(cleaned);
    } else if (summaryLines.length < 4 && !EMAIL_RE.test(cleaned)) {
      summaryLines.push(cleaned);
    }
  }

  return CareerProfileSchema.parse({
    personalDetails: {
      fullName: lines[0]?.slice(0, 80) || 'Candidate',
      email,
      phone,
      linkedinUrl,
      githubUrl,
    },
    headline: targetRole.trim() || lines[1]?.slice(0, 100) || '',
    summary: summaryLines.join(' ').slice(0, 600),
    workExperience:
      highlights.length > 0
        ? [
            {
              id: 'quick-exp-1',
              company: 'Current Experience',
              role: targetRole.trim() || 'Specialist',
              highlights,
            },
          ]
        : [],
    skills: Array.from(skillTokens)
      .slice(0, 20)
      .map((name, idx) => ({
        id: `quick-skill-${idx + 1}`,
        name,
        level: 'proficient',
      })),
  });
}
