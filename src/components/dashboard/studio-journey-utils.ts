export type StudioJourneyStepId = 'cv' | 'cover-letter' | 'applications';

export type StudioJourneyStepStatus = 'done' | 'current' | 'upcoming';

export interface StudioJourneyInput {
  profileCompleteness: number;
  customTemplatesCount: number;
  cvsCount: number;
  latestCvId?: string | null;
  coverLettersCount: number;
  applicationsCount: number;
}

export interface StudioJourneyStep {
  id: StudioJourneyStepId;
  stepNumber: 1 | 2 | 3;
  done: boolean;
  status: StudioJourneyStepStatus;
  href: string;
}

export interface StudioJourneyState {
  steps: StudioJourneyStep[];
  completedCount: number;
  totalSteps: 3;
  progressPercent: number;
  allComplete: boolean;
  nextStep: StudioJourneyStep | null;
}

interface RawJourneyStep {
  id: StudioJourneyStepId;
  stepNumber: 1 | 2 | 3;
  done: boolean;
  href: string;
}

export function computeStudioJourney(input: StudioJourneyInput): StudioJourneyState {
  const cvsCount = Math.max(0, Number.isFinite(input.cvsCount) ? input.cvsCount : 0);
  const coverLettersCount = Math.max(
    0,
    Number.isFinite(input.coverLettersCount) ? input.coverLettersCount : 0,
  );
  const applicationsCount = Math.max(
    0,
    Number.isFinite(input.applicationsCount) ? input.applicationsCount : 0,
  );
  const latestCvId = input.latestCvId?.trim() || null;

  const rawSteps: RawJourneyStep[] = [
    {
      id: 'cv',
      stepNumber: 1,
      done: cvsCount > 0,
      href: cvsCount > 0 && latestCvId ? `/editor/${latestCvId}` : '/create',
    },
    {
      id: 'cover-letter',
      stepNumber: 2,
      done: coverLettersCount > 0,
      href: '/cover-letters',
    },
    {
      id: 'applications',
      stepNumber: 3,
      done: applicationsCount > 0,
      href: '/applications',
    },
  ];

  const firstIncompleteIdx = rawSteps.findIndex((step) => !step.done);
  const steps: StudioJourneyStep[] = rawSteps.map((step, index) => ({
    ...step,
    status: step.done ? 'done' : index === firstIncompleteIdx ? 'current' : 'upcoming',
  }));

  const completedCount = steps.filter((step) => step.done).length;
  const totalSteps = 3 as const;

  return {
    steps,
    completedCount,
    totalSteps,
    progressPercent: Math.round((completedCount / totalSteps) * 100),
    allComplete: completedCount === totalSteps,
    nextStep: firstIncompleteIdx === -1 ? null : (steps[firstIncompleteIdx] ?? null),
  };
}
