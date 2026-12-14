import type { ATSReport } from '@/types';

export type RequirementEvidenceStatus =
  | 'Verified Evidence'
  | 'Partial Match'
  | 'Needs Confirmation';

export interface ATSRequirementEvidence {
  requirement: string;
  importance: 'must-have' | 'preferred' | 'bonus';
  status: RequirementEvidenceStatus;
  evidence: string;
}

export interface ATSAnalysisOutput {
  report: ATSReport;
  requirementMatrix: ATSRequirementEvidence[];
}
