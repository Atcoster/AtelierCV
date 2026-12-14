import type { CareerProfile, ProfileDiagnostic } from '@/types';

export interface LinkedInImportResult {
  status: 'ok' | 'fallback_required';
  strategy: 'pdf_export' | 'linkedin_zip' | 'paste_text' | 'public_url';
  reason?: string;
  strategies?: Array<'pdf_export' | 'paste_text'>;
  profile: CareerProfile | null;
  diagnostics: ProfileDiagnostic[];
  warnings: string[];
  rawText?: string;
}

export type LinkedInCsvRow = Record<string, string>;

export interface LinkedInCsvTables {
  profileRows: LinkedInCsvRow[];
  emailRows: LinkedInCsvRow[];
  phoneRows: LinkedInCsvRow[];
  positionRows: LinkedInCsvRow[];
  educationRows: LinkedInCsvRow[];
  skillRows: LinkedInCsvRow[];
  certRows: LinkedInCsvRow[];
  langRows: LinkedInCsvRow[];
  projectRows: LinkedInCsvRow[];
  honorRows: LinkedInCsvRow[];
  publicationRows: LinkedInCsvRow[];
  volunteerRows: LinkedInCsvRow[];
  recRows: LinkedInCsvRow[];
  courseRows: LinkedInCsvRow[];
}
