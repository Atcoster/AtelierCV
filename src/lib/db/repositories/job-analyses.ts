import crypto from 'node:crypto';
import {
  CompanyIntelligenceSchema,
  DesignRecommendationSchema,
  JobAnalysisPayloadSchema,
  type CompanyIntelligence,
  type DesignRecommendation,
  type JobAnalysis,
  type JobAnalysisPayload,
} from '@/types';
import { getDb } from '../client';
import { boolFromInt, type DbRow, nowIso, optStr, parseJsonSafe, str } from './helpers';

function mapJobAnalysisRow(row: DbRow): JobAnalysis {
  const analysisParsed = JobAnalysisPayloadSchema.safeParse(
    parseJsonSafe(row.analysis_json, {}),
  );
  const rawIntel = parseJsonSafe<unknown>(row.company_intel_json, null);
  const intelParsed = rawIntel ? CompanyIntelligenceSchema.safeParse(rawIntel) : null;
  const rawRec = parseJsonSafe<unknown>(row.design_recommendation_json, null);
  const recParsed = rawRec ? DesignRecommendationSchema.safeParse(rawRec) : null;

  return {
    id: str(row.id),
    userId: str(row.user_id),
    jobTitle: str(row.job_title),
    companyName: str(row.company_name),
    sourceUrl: optStr(row.source_url),
    rawDescription: str(row.raw_description),
    analysis: analysisParsed.success
      ? analysisParsed.data
      : JobAnalysisPayloadSchema.parse({}),
    companyIntel: intelParsed && intelParsed.success ? intelParsed.data : null,
    designRecommendation: recParsed && recParsed.success ? recParsed.data : null,
    isDemo: boolFromInt(row.is_demo),
    createdAt: str(row.created_at),
    updatedAt: str(row.updated_at),
  };
}

export const jobAnalysesRepo = {
  listByUser(userId: string): JobAnalysis[] {
    const db = getDb();
    const rows = db
      .prepare('SELECT * FROM job_analyses WHERE user_id = ? ORDER BY updated_at DESC')
      .all(userId) as DbRow[];
    return rows.map(mapJobAnalysisRow);
  },

  getById(id: string, userId: string): JobAnalysis | null {
    const db = getDb();
    const row = db
      .prepare('SELECT * FROM job_analyses WHERE id = ? AND user_id = ?')
      .get(id, userId) as DbRow | undefined;
    return row ? mapJobAnalysisRow(row) : null;
  },

  create(
    userId: string,
    input: {
      id?: string;
      jobTitle: string;
      companyName: string;
      sourceUrl?: string | null;
      rawDescription: string;
      analysis: JobAnalysisPayload;
      companyIntel?: CompanyIntelligence | null;
      designRecommendation?: DesignRecommendation | null;
      isDemo?: boolean;
    },
  ): JobAnalysis {
    const db = getDb();
    const id = input.id ?? crypto.randomUUID();
    const now = nowIso();
    const analysis = JobAnalysisPayloadSchema.parse(input.analysis);
    const companyIntel = input.companyIntel
      ? CompanyIntelligenceSchema.parse(input.companyIntel)
      : null;
    const designRecommendation = input.designRecommendation
      ? DesignRecommendationSchema.parse(input.designRecommendation)
      : null;

    db.prepare(
      `INSERT INTO job_analyses (
        id, user_id, job_title, company_name, source_url, raw_description,
        analysis_json, company_intel_json, design_recommendation_json,
        is_demo, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      userId,
      input.jobTitle.trim(),
      input.companyName.trim(),
      input.sourceUrl ?? null,
      input.rawDescription,
      JSON.stringify(analysis),
      companyIntel ? JSON.stringify(companyIntel) : null,
      designRecommendation ? JSON.stringify(designRecommendation) : null,
      input.isDemo ? 1 : 0,
      now,
      now,
    );

    return this.getById(id, userId)!;
  },

  update(
    id: string,
    userId: string,
    patch: {
      jobTitle?: string;
      companyName?: string;
      sourceUrl?: string | null;
      rawDescription?: string;
      analysis?: JobAnalysisPayload;
      companyIntel?: CompanyIntelligence | null;
      designRecommendation?: DesignRecommendation | null;
    },
  ): JobAnalysis | null {
    const existing = this.getById(id, userId);
    if (!existing) return null;

    const db = getDb();
    const now = nowIso();
    const nextAnalysis = patch.analysis
      ? JobAnalysisPayloadSchema.parse(patch.analysis)
      : existing.analysis;
    const nextIntel =
      patch.companyIntel !== undefined
        ? patch.companyIntel
          ? CompanyIntelligenceSchema.parse(patch.companyIntel)
          : null
        : existing.companyIntel;
    const nextRec =
      patch.designRecommendation !== undefined
        ? patch.designRecommendation
          ? DesignRecommendationSchema.parse(patch.designRecommendation)
          : null
        : existing.designRecommendation;

    db.prepare(
      `UPDATE job_analyses
       SET job_title = ?, company_name = ?, source_url = ?, raw_description = ?,
           analysis_json = ?, company_intel_json = ?, design_recommendation_json = ?,
           updated_at = ?
       WHERE id = ? AND user_id = ?`,
    ).run(
      patch.jobTitle !== undefined ? patch.jobTitle.trim() : existing.jobTitle,
      patch.companyName !== undefined ? patch.companyName.trim() : existing.companyName,
      patch.sourceUrl !== undefined ? patch.sourceUrl : existing.sourceUrl,
      patch.rawDescription !== undefined ? patch.rawDescription : existing.rawDescription,
      JSON.stringify(nextAnalysis),
      nextIntel ? JSON.stringify(nextIntel) : null,
      nextRec ? JSON.stringify(nextRec) : null,
      now,
      id,
      userId,
    );

    return this.getById(id, userId);
  },

  remove(id: string, userId: string): boolean {
    const db = getDb();
    const res = db
      .prepare('DELETE FROM job_analyses WHERE id = ? AND user_id = ?')
      .run(id, userId);
    return Number(res.changes) > 0;
  },
};
