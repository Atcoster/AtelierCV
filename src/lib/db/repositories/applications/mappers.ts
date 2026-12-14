import {
  ApplicationPipelineColumnSchema,
  ApplicationPrioritySchema,
  ApplicationStatusSchema,
  DEFAULT_APPLICATION_COLUMNS,
  type ApplicationPipelineColumn,
  type ApplicationPriority,
  type ApplicationStatus,
  type JobApplication,
} from '@/types';
import { boolFromInt, type DbRow, optStr, str } from '../helpers';

export interface CreateApplicationInput {
  id?: string;
  cvId?: string | null;
  coverLetterId?: string | null;
  jobAnalysisId?: string | null;
  companyName: string;
  roleTitle: string;
  location?: string;
  jobUrl?: string | null;
  status?: ApplicationStatus;
  appliedAt?: string | null;
  followUpAt?: string | null;
  salaryRange?: string;
  notes?: string;
  recruiterName?: string;
  recruiterEmail?: string;
  nextStep?: string;
  priority?: ApplicationPriority;
  isDemo?: boolean;
}

export interface UpdateApplicationPatch {
  cvId?: string | null;
  coverLetterId?: string | null;
  jobAnalysisId?: string | null;
  companyName?: string;
  roleTitle?: string;
  location?: string;
  jobUrl?: string | null;
  status?: ApplicationStatus;
  appliedAt?: string | null;
  followUpAt?: string | null;
  salaryRange?: string;
  notes?: string;
  recruiterName?: string;
  recruiterEmail?: string;
  nextStep?: string;
  priority?: ApplicationPriority;
}

export function mapApplicationRow(row: DbRow): JobApplication {
  const statusParsed = ApplicationStatusSchema.safeParse(str(row.status, 'saved'));
  const priorityParsed = ApplicationPrioritySchema.safeParse(str(row.priority, 'medium'));

  return {
    id: str(row.id),
    userId: str(row.user_id),
    cvId: optStr(row.cv_id),
    coverLetterId: optStr(row.cover_letter_id),
    jobAnalysisId: optStr(row.job_analysis_id),
    companyName: str(row.company_name),
    roleTitle: str(row.role_title),
    location: str(row.location),
    jobUrl: optStr(row.job_url),
    status: statusParsed.success ? statusParsed.data : 'saved',
    appliedAt: optStr(row.applied_at),
    followUpAt: optStr(row.follow_up_at),
    salaryRange: str(row.salary_range),
    notes: str(row.notes),
    recruiterName: str(row.recruiter_name),
    recruiterEmail: str(row.recruiter_email),
    nextStep: str(row.next_step),
    priority: priorityParsed.success ? priorityParsed.data : 'medium',
    isDemo: boolFromInt(row.is_demo),
    createdAt: str(row.created_at),
    updatedAt: str(row.updated_at),
  };
}

export function cloneDefaultColumns(): ApplicationPipelineColumn[] {
  return DEFAULT_APPLICATION_COLUMNS.map((col, idx) => ({
    ...col,
    order: idx,
  }));
}

export function normalizePipelineColumns(rawColumns: unknown[]): ApplicationPipelineColumn[] {
  const seen = new Set<string>();
  const parsedList: ApplicationPipelineColumn[] = [];

  for (const item of rawColumns) {
    const parsed = ApplicationPipelineColumnSchema.safeParse(item);
    if (!parsed.success) continue;
    if (seen.has(parsed.data.id)) continue;
    seen.add(parsed.data.id);
    parsedList.push(parsed.data);
  }

  return parsedList
    .sort((a, b) => a.order - b.order)
    .map((col, idx) => ({
      ...col,
      order: idx,
    }));
}
