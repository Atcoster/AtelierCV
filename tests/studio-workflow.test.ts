import { describe, expect, it } from 'vite-plus/test';
import {
  computeStudioJourney,
  type StudioJourneyInput,
} from '@/components/dashboard/studio-journey-utils';

const EMPTY_WORKSPACE: StudioJourneyInput = {
  profileCompleteness: 0,
  customTemplatesCount: 0,
  cvsCount: 0,
  latestCvId: null,
  coverLettersCount: 0,
  applicationsCount: 0,
};

describe('computeStudioJourney — Streamlined 3-Step Studio Workflow', () => {
  it('guides a workspace with 0 CVs directly to step 1 (cv -> /create)', () => {
    const journey = computeStudioJourney(EMPTY_WORKSPACE);

    expect(journey.totalSteps).toBe(3);
    expect(journey.completedCount).toBe(0);
    expect(journey.progressPercent).toBe(0);
    expect(journey.allComplete).toBe(false);
    expect(journey.nextStep?.id).toBe('cv');
    expect(journey.nextStep?.href).toBe('/create');
    expect(journey.steps.map((step) => step.status)).toEqual(['current', 'upcoming', 'upcoming']);
  });

  it('links step 1 to /editor/:latestCvId and advances to cover-letter once a CV exists', () => {
    const journey = computeStudioJourney({
      ...EMPTY_WORKSPACE,
      cvsCount: 1,
      latestCvId: 'cv-123',
    });

    expect(journey.completedCount).toBe(1);
    expect(journey.progressPercent).toBe(33);
    expect(journey.steps[0]?.done).toBe(true);
    expect(journey.steps[0]?.href).toBe('/editor/cv-123');
    expect(journey.nextStep?.id).toBe('cover-letter');
    expect(journey.nextStep?.href).toBe('/cover-letters');
  });

  it('advances to step 3 (applications) once CV and cover letter exist', () => {
    const journey = computeStudioJourney({
      ...EMPTY_WORKSPACE,
      cvsCount: 2,
      latestCvId: 'cv-456',
      coverLettersCount: 1,
    });

    expect(journey.completedCount).toBe(2);
    expect(journey.progressPercent).toBe(67);
    expect(journey.allComplete).toBe(false);
    expect(journey.nextStep?.id).toBe('applications');
    expect(journey.nextStep?.href).toBe('/applications');
  });

  it('marks the complete end-to-end studio as 100% done with nextStep null', () => {
    const journey = computeStudioJourney({
      profileCompleteness: 100,
      customTemplatesCount: 2,
      cvsCount: 3,
      latestCvId: 'cv-789',
      coverLettersCount: 2,
      applicationsCount: 4,
    });

    expect(journey.completedCount).toBe(3);
    expect(journey.progressPercent).toBe(100);
    expect(journey.allComplete).toBe(true);
    expect(journey.nextStep).toBeNull();
  });

  it('handles non-finite or blank inputs defensively without broken routes', () => {
    const journey = computeStudioJourney({
      profileCompleteness: Number.NaN,
      customTemplatesCount: -2,
      cvsCount: 1,
      latestCvId: '   ',
      coverLettersCount: 0,
      applicationsCount: 0,
    });

    expect(journey.steps[0]?.href).toBe('/create');
    expect(journey.nextStep?.id).toBe('cover-letter');
  });
});
