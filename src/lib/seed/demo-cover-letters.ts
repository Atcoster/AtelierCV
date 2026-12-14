import { coverLettersRepo } from '@/lib/db/repositories';
import type { SeededDemoCvs } from './demo-cvs';
import type { SeededDemoJobs } from './demo-jobs';

export interface SeededDemoCoverLetters {
  cl1Id: string;
  cl2Id: string;
}

export function seedDemoCoverLetters(
  userId: string,
  cvs: SeededDemoCvs,
  jobs: SeededDemoJobs,
): SeededDemoCoverLetters {
  const cl1 = coverLettersRepo.create(userId, {
    cvId: cvs.cv1Id,
    jobAnalysisId: jobs.job1Id,
    title: 'Linearis Press — Staff Design Engineer Cover Letter',
    recipientName: 'Hiring Committee',
    companyName: 'Linearis Press',
    roleTitle: 'Staff Design Engineer, Document Systems',
    tone: 'editorial',
    content: {
      senderName: 'Elena Vance',
      senderEmail: 'elena.vance@example.studio',
      senderPhone: '+41 44 580 19 40',
      senderLocation: 'Zurich, Switzerland',
      dateLine: 'December 1, 2026',
      recipientTitle: 'Design Engineering Hiring Committee',
      salutation: 'Dear Linearis Press Team,',
      openingParagraph:
        'At Helvetia Cloud Systems, I recently reduced live document PDF render latency from 2.4 seconds to 480 milliseconds while governing a WCAG 2.1 AA React 19 component system used by 120+ engineers. That intersection of editorial typography and deterministic web engineering is why the Staff Design Engineer role at Linearis Press immediately resonated with me.',
      bodyParagraphs: [
        'Previously at Northlight Publishing, I built a dual-mode print and web typography inspector that lifted paid studio conversions by 27% year-over-year. Working closely with editorial directors taught me that layout tools succeed when keyboard ergonomics, predictable pagination, and visual restraint feel effortless.',
        'Outside work, I maintain FolioGrid, an open-source CSS Paged Media toolkit for A4 and Letter web documents. I would welcome the chance to bring this systems discipline to Linearis Press as you scale your collaborative publishing studio.',
      ],
      closingParagraph:
        'Thank you for your time and consideration. I look forward to discussing how my experience in document architectures and design systems can support your upcoming roadmap.',
      signOff: 'Warm regards,',
      signatureName: 'Elena Vance',
    },
    isDemo: true,
  });

  const cl2 = coverLettersRepo.create(userId, {
    cvId: cvs.cv2Id,
    jobAnalysisId: jobs.job2Id,
    title: 'Nordic Ledger AG — Principal Frontend Architect Letter',
    recipientName: 'Dr. Astrid Lindholm',
    companyName: 'Nordic Ledger AG',
    roleTitle: 'Principal Frontend Architect, Platform UI',
    tone: 'executive',
    content: {
      senderName: 'Elena Vance',
      senderEmail: 'elena.vance@example.studio',
      senderPhone: '+41 44 580 19 40',
      senderLocation: 'Zurich, Switzerland',
      dateLine: 'December 2, 2026',
      recipientTitle: 'VP of Platform Engineering',
      salutation: 'Dear Dr. Lindholm,',
      openingParagraph:
        'Scaling regulated financial interfaces across multiple squads requires unified engineering standards, measurable accessibility gates, and resilient component primitives. Over the past four years as Staff Design Engineer at Helvetia Cloud Systems, I reduced UI defect tickets by 44% across 14 product teams while maintaining 99.4% accessibility compliance.',
      bodyParagraphs: [
        'Earlier at Kestrel Analytics, I engineered high-density treasury and telemetry grids handling 50,000+ rows with sub-50ms interaction latency and color-vision-safe palettes. Combining this enterprise performance background with CPACC accessibility certification positions me to lead Nordic Ledger AG’s Platform UI architecture.',
      ],
      closingParagraph:
        'I would appreciate the opportunity to discuss your frontend governance goals and share concrete architecture case studies.',
      signOff: 'Sincerely,',
      signatureName: 'Elena Vance',
    },
    isDemo: true,
  });

  return { cl1Id: cl1.id, cl2Id: cl2.id };
}
