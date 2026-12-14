import { applicationsRepo } from '@/lib/db/repositories';
import type { SeededDemoCoverLetters } from './demo-cover-letters';
import type { SeededDemoCvs } from './demo-cvs';
import type { SeededDemoJobs } from './demo-jobs';

export function seedDemoApplications(
  userId: string,
  cvs: SeededDemoCvs,
  coverLetters: SeededDemoCoverLetters,
  jobs: SeededDemoJobs,
): void {
  applicationsRepo.create(userId, {
    cvId: cvs.cv1Id,
    coverLetterId: coverLetters.cl1Id,
    jobAnalysisId: jobs.job1Id,
    companyName: 'Linearis Press',
    roleTitle: 'Staff Design Engineer, Document Systems',
    location: 'Zurich (Hybrid)',
    jobUrl: 'https://linearispress.example.com/careers/staff-design-engineer',
    status: 'interviewing',
    appliedAt: '2026-12-01',
    followUpAt: '2026-12-10',
    salaryRange: 'CHF 175k - 205k',
    notes: 'Architecture deep-dive scheduled with Principal Engineer and Head of Design.',
    isDemo: true,
  });

  applicationsRepo.create(userId, {
    cvId: cvs.cv2Id,
    coverLetterId: coverLetters.cl2Id,
    jobAnalysisId: jobs.job2Id,
    companyName: 'Nordic Ledger AG',
    roleTitle: 'Principal Frontend Architect, Platform UI',
    location: 'Zurich / Basel',
    jobUrl: 'https://nordicledger.example.com/jobs/principal-frontend',
    status: 'applied',
    appliedAt: '2026-12-03',
    followUpAt: '2026-12-14',
    salaryRange: 'CHF 185k - 215k',
    notes: 'Submitted tailored Executive Slate CV + CPACC credential summary.',
    isDemo: true,
  });

  applicationsRepo.create(userId, {
    cvId: cvs.cv3Id,
    coverLetterId: null,
    jobAnalysisId: null,
    companyName: 'Basel BioCompute',
    roleTitle: 'Senior Design Systems Engineer',
    location: 'Basel, Switzerland',
    jobUrl: 'https://baselbiocompute.example.com/careers',
    status: 'tailoring',
    appliedAt: null,
    followUpAt: '2026-12-12',
    salaryRange: 'CHF 160k - 185k',
    notes: 'Highlighting scientific data visualization and accessibility audits.',
    isDemo: true,
  });

  applicationsRepo.create(userId, {
    cvId: null,
    coverLetterId: null,
    jobAnalysisId: null,
    companyName: 'Alpine Type Foundry',
    roleTitle: 'Lead Web Typography Engineer',
    location: 'Remote (EU)',
    jobUrl: 'https://alpinetype.example.com/jobs',
    status: 'saved',
    appliedAt: null,
    followUpAt: null,
    salaryRange: 'EUR 125k - 145k',
    notes: 'Wait for January hiring window; prepare FolioGrid case study.',
    isDemo: true,
  });
}
