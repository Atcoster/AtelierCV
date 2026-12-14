import type { ATSReport } from '@/types';

export interface CVEditorStudioProps {
  cvId: string;
}

export interface CVMetaState {
  atsReport: ATSReport | null;
  jobAnalysisId: string | null;
}

export interface DensitySnapshot {
  marginsMm: { top: number; right: number; bottom: number; left: number };
  paddingPx: number;
  sectionSpacingPx: number;
  elementSpacingPx: number;
  fontSizePt: number;
  lineHeight: number;
}
