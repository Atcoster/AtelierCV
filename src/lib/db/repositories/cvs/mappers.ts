import {
  ATSReportSchema,
  CareerProfileSchema,
  CVDesignConfigSchema,
  type ATSReport,
  type CareerProfile,
  type CVDesignConfig,
  type CVDocument,
  type CVVersion,
} from '@/types';
import { boolFromInt, type DbRow, num, optStr, parseJsonSafe, str } from '../helpers';

export interface CreateCvInput {
  id?: string;
  profileId?: string | null;
  title: string;
  targetRole?: string;
  targetCompany?: string;
  templateId: string;
  profileSnapshot: CareerProfile;
  designConfig: CVDesignConfig;
  atsReport?: ATSReport | null;
  jobAnalysisId?: string | null;
  isDemo?: boolean;
}

export interface UpdateCvPatch {
  title?: string;
  targetRole?: string;
  targetCompany?: string;
  templateId?: string;
  profileSnapshot?: CareerProfile;
  designConfig?: CVDesignConfig;
  atsReport?: ATSReport | null;
  jobAnalysisId?: string | null;
}

export function mapCvRow(row: DbRow): CVDocument {
  const profileParsed = CareerProfileSchema.safeParse(
    parseJsonSafe(row.profile_snapshot_json, {}),
  );
  const designParsed = CVDesignConfigSchema.safeParse(
    parseJsonSafe(row.design_config_json, {}),
  );
  const rawAts = parseJsonSafe<unknown>(row.ats_report_json, null);
  const atsParsed = rawAts ? ATSReportSchema.safeParse(rawAts) : null;

  return {
    id: str(row.id),
    userId: str(row.user_id),
    profileId: optStr(row.profile_id),
    title: str(row.title),
    targetRole: str(row.target_role),
    targetCompany: str(row.target_company),
    templateId: str(row.template_id, 'editorial-classic'),
    profileSnapshot: profileParsed.success
      ? profileParsed.data
      : CareerProfileSchema.parse({}),
    designConfig: designParsed.success
      ? designParsed.data
      : CVDesignConfigSchema.parse({}),
    atsReport: atsParsed && atsParsed.success ? atsParsed.data : null,
    jobAnalysisId: optStr(row.job_analysis_id),
    isDemo: boolFromInt(row.is_demo),
    createdAt: str(row.created_at),
    updatedAt: str(row.updated_at),
  };
}

export function mapVersionRow(row: DbRow): CVVersion {
  const profileParsed = CareerProfileSchema.safeParse(
    parseJsonSafe(row.profile_snapshot_json, {}),
  );
  const designParsed = CVDesignConfigSchema.safeParse(
    parseJsonSafe(row.design_config_json, {}),
  );

  return {
    id: str(row.id),
    cvId: str(row.cv_id),
    userId: str(row.user_id),
    versionNumber: num(row.version_number, 1),
    label: str(row.label),
    profileSnapshot: profileParsed.success
      ? profileParsed.data
      : CareerProfileSchema.parse({}),
    designConfig: designParsed.success
      ? designParsed.data
      : CVDesignConfigSchema.parse({}),
    createdAt: str(row.created_at),
  };
}
