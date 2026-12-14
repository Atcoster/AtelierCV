import * as React from 'react';

const STAGE_STEP_MS = 420;
const TOTAL_CALIBRATION_MS = STAGE_STEP_MS * 4;

export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function waitCloneCalibrationWindow(hasImages: boolean): Promise<void> {
  if (!hasImages || prefersReducedMotion()) return Promise.resolve();
  return new Promise((resolve) => setTimeout(resolve, TOTAL_CALIBRATION_MS));
}

export function useCloneStageProgress(generating: boolean, hasImages: boolean): number {
  const [stage, setStage] = React.useState(0);

  React.useEffect(() => {
    if (!generating || !hasImages) {
      setStage(0);
      return;
    }
    if (prefersReducedMotion()) {
      setStage(3);
      return;
    }
    setStage(0);
    const timers = [1, 2, 3].map((step) => setTimeout(() => setStage(step), step * STAGE_STEP_MS));
    return () => timers.forEach(clearTimeout);
  }, [generating, hasImages]);

  return stage;
}
