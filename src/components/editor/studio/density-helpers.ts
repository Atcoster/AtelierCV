import type { EditorSnapshotState } from '../types/editor-types';
import type { DensitySnapshot } from './types';

export const DENSITY_STEPS: DensitySnapshot[] = [
  {
    marginsMm: { top: 10, right: 11, bottom: 10, left: 11 },
    paddingPx: 0,
    sectionSpacingPx: 11,
    elementSpacingPx: 5,
    fontSizePt: 9.2,
    lineHeight: 1.3,
  },
  {
    marginsMm: { top: 9, right: 10, bottom: 9, left: 10 },
    paddingPx: 0,
    sectionSpacingPx: 10,
    elementSpacingPx: 4,
    fontSizePt: 8.9,
    lineHeight: 1.26,
  },
  {
    marginsMm: { top: 8, right: 9, bottom: 8, left: 9 },
    paddingPx: 0,
    sectionSpacingPx: 9,
    elementSpacingPx: 4,
    fontSizePt: 8.6,
    lineHeight: 1.24,
  },
];

export function applyDensityPreset(
  snap: EditorSnapshotState,
  preset: DensitySnapshot,
): EditorSnapshotState {
  return {
    ...snap,
    designConfig: {
      ...snap.designConfig,
      layout: {
        ...snap.designConfig.layout,
        marginsMm: preset.marginsMm,
        paddingPx: preset.paddingPx,
        sectionSpacingPx: preset.sectionSpacingPx,
        elementSpacingPx: preset.elementSpacingPx,
      },
      typography: {
        ...snap.designConfig.typography,
        fontSizePt: Math.min(snap.designConfig.typography.fontSizePt, preset.fontSizePt),
        lineHeight: Math.min(snap.designConfig.typography.lineHeight, preset.lineHeight),
      },
    },
  };
}

export function measureSheetHeight(): number {
  const el = document.querySelector(
    '[data-cv-sheet] .cv-document-sheet',
  ) as HTMLElement | null;
  return el ? el.scrollHeight : 0;
}

export function waitPaint(): Promise<void> {
  return new Promise<void>((resolve) => {
    requestAnimationFrame(() => requestAnimationFrame(() => resolve()));
  });
}
