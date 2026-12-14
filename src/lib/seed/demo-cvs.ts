import { ATS_DISCLAIMER, type CareerProfile } from '@/types';
import { cvsRepo } from '@/lib/db/repositories';
import { buildDemoCvDesigns } from './demo-cv-designs';
import type { SeededDemoJobs } from './demo-jobs';

export interface SeededDemoCvs {
  cv1Id: string;
  cv2Id: string;
  cv3Id: string;
}

export function seedDemoCvs(
  userId: string,
  profile: CareerProfile,
  jobs: SeededDemoJobs,
): SeededDemoCvs {
  const designs = buildDemoCvDesigns();

  const cv1 = cvsRepo.create(userId, {
    title: 'Elena Vance — Staff Design Engineer (Linearis Press)',
    targetRole: 'Staff Design Engineer, Document Systems',
    targetCompany: 'Linearis Press',
    templateId: 'editorial-classic',
    profileSnapshot: profile,
    designConfig: designs.editorial,
    jobAnalysisId: jobs.job1Id,
    atsReport: {
      score: 92,
      disclaimer: ATS_DISCLAIMER,
      matchedKeywords: ['TypeScript', 'React', 'Next.js', 'Design Systems', 'WCAG 2.1 AA', 'Editorial Typography'],
      missingKeywords: [],
      keywordCoveragePercent: 100,
      checks: [
        { id: 'ats-1', category: 'keywords', status: 'pass', label: 'Core keyword alignment', detail: 'All 6 must-have role keywords appear naturally in experience and skills.' },
        { id: 'ats-2', category: 'formatting', status: 'pass', label: 'Single-column parseability', detail: 'Linear reading order preserves clean section extraction.' },
      ],
      summary: 'Strong keyword alignment and quantified impact across all required competencies.',
      evaluatedAt: '2026-12-01T10:00:00.000Z',
    },
    isDemo: true,
  });
  cvsRepo.createVersion(cv1.id, userId, 'Tailored for Linearis Press');

  const cv2 = cvsRepo.create(userId, {
    title: 'Elena Vance — Principal Frontend Architect (Nordic Ledger)',
    targetRole: 'Principal Frontend Architect, Platform UI',
    targetCompany: 'Nordic Ledger AG',
    templateId: 'executive-slate',
    profileSnapshot: {
      ...profile,
      headline: 'Principal Frontend Architect — Regulated Design Systems & Platform UI',
    },
    designConfig: designs.executive,
    jobAnalysisId: jobs.job2Id,
    atsReport: {
      score: 88,
      disclaimer: ATS_DISCLAIMER,
      matchedKeywords: ['TypeScript', 'React', 'Design Systems', 'WCAG 2.1 AA', 'Performance Profiling'],
      missingKeywords: ['Treasury Compliance'],
      keywordCoveragePercent: 86,
      checks: [
        { id: 'ats-1', category: 'keywords', status: 'pass', label: 'Architecture & leadership coverage', detail: 'Multi-squad governance and accessibility credentials are highlighted.' },
        { id: 'ats-2', category: 'keywords', status: 'warn', label: 'Domain terminology', detail: 'Consider referencing regulated enterprise workflows in the summary.' },
      ],
      summary: 'Well-matched for principal governance; minor domain terminology opportunity.',
      evaluatedAt: '2026-12-01T10:30:00.000Z',
    },
    isDemo: true,
  });
  cvsRepo.createVersion(cv2.id, userId, 'Executive Split Baseline');

  const cv3 = cvsRepo.create(userId, {
    title: 'Elena Vance — Open Source & Systems Folio',
    targetRole: 'Staff UI Systems Engineer',
    targetCompany: 'General Technical Portfolio',
    templateId: 'technical-folio',
    profileSnapshot: profile,
    designConfig: designs.technical,
    atsReport: {
      score: 85,
      disclaimer: ATS_DISCLAIMER,
      matchedKeywords: ['TypeScript', 'React', 'Next.js', 'Playwright', 'Vitest'],
      missingKeywords: [],
      keywordCoveragePercent: 90,
      checks: [
        { id: 'ats-1', category: 'structure', status: 'pass', label: 'Balanced technical sidebar', detail: 'Skills, languages, and certifications are clearly scannable.' },
      ],
      summary: 'Clean technical portfolio layout suited for direct engineering review.',
      evaluatedAt: '2026-12-01T11:00:00.000Z',
    },
    isDemo: true,
  });
  cvsRepo.createVersion(cv3.id, userId, 'Initial Portfolio Snapshot');

  return { cv1Id: cv1.id, cv2Id: cv2.id, cv3Id: cv3.id };
}
