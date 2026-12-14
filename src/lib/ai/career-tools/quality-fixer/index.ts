import { z } from 'zod';
import { CVDesignConfigSchema, type CareerProfile } from '@/types';
import { verifyFactualIntegrity } from '@/lib/ai/factual-guard';
import { generateStructuredJson } from '@/lib/ai/provider';
import { buildProfilePiiContext } from '../locale-helpers';
import { auditCvQuality } from '../quality-auditor';
import {
  fixCliches,
  fixFirstPersonVoice,
  fixRepetition,
  fixSpellingAndBrevity,
  fixSummaryAndHeadline,
  fixWeakVerbs,
} from './deterministic-prose';
import {
  fixBulletUsage,
  fixChronology,
  fixDateConsistency,
  fixDesignSafety,
  fixDuplicateBullets,
} from './deterministic-structure';
import { applyInlineMutation } from './inline-mutations';
import {
  AUTO_FIXABLE_CHECK_IDS,
  type QualityFixChange,
  type QualityFixOptions,
  type QualityFixResult,
} from './types';

export * from './types';

const LlmPolishSchema = z.object({
  summary: z.string().trim().min(20).max(2500).optional(),
  highlightsByWorkId: z.array(z.object({ id: z.string(), highlights: z.array(z.string().trim().min(8).max(400)) })).optional(),
});

function cloneJson<T>(val: T): T {
  return JSON.parse(JSON.stringify(val)) as T;
}

async function tryLlmProsePolish(
  baseline: CareerProfile,
  candidate: CareerProfile,
  changes: QualityFixChange[],
  userId?: string,
): Promise<{ profile: CareerProfile; usedLlm: boolean }> {
  if (!userId) return { profile: candidate, usedLlm: false };
  const deterministicPayload = {
    summary: candidate.summary,
    highlightsByWorkId: candidate.workExperience.slice(0, 6).map((w) => ({ id: w.id, highlights: w.highlights })),
  };
  const ai = await generateStructuredJson({
    userId,
    systemPrompt: [
      'Tighten this CV summary and work highlights cleanly.',
      'STRICT RULES: Use active CV voice (never I/me/my), remove clichés, vary repeated non-tech words, KEEP all real company names, technologies, dates, and numbers untouched — NEVER invent any number or metric.',
      'Return JSON { summary?: string, highlightsByWorkId?: [{ id, highlights }] }.',
    ].join('\n'),
    userPrompt: JSON.stringify({
      summary: candidate.summary,
      roles: candidate.workExperience.slice(0, 6).map((w) => ({ id: w.id, role: w.role, company: w.company, highlights: w.highlights })),
    }),
    schema: LlmPolishSchema,
    piiContext: buildProfilePiiContext(baseline),
    deterministicBuilder: () => deterministicPayload,
    temperature: 0.25,
  });
  if (ai.mode !== 'llm') return { profile: candidate, usedLlm: false };

  const combinedText = [ai.data.summary ?? '', ...(ai.data.highlightsByWorkId ?? []).flatMap((r) => r.highlights)].join('\n');
  const guard = verifyFactualIntegrity({ generatedText: combinedText, profile: baseline });
  if (!guard.isGrounded) return { profile: candidate, usedLlm: false };

  const map = new Map((ai.data.highlightsByWorkId ?? []).map((r) => [r.id, r.highlights]));
  const next: CareerProfile = {
    ...candidate,
    summary: ai.data.summary ?? candidate.summary,
    workExperience: candidate.workExperience.map((w) => ({ ...w, highlights: map.get(w.id) ?? w.highlights })),
  };
  changes.push({ checkId: 'content-readability', label: 'AI Editorial Polish (Fact-Checked)', before: 'Draft phrasing', after: 'Refined active voice & word variety' });
  return { profile: next, usedLlm: true };
}

/** Runs factual-safe deterministic or AI-assisted fixes for CV quality & inline user-guided edits. */
export async function runCvQualityFix(options: QualityFixOptions): Promise<QualityFixResult> {
  const baseDesign = options.designConfig ?? CVDesignConfigSchema.parse({});
  const previousProfile = cloneJson(options.profile);
  const previousDesignConfig = cloneJson(baseDesign);

  const beforeAudit = auditCvQuality(previousProfile, previousDesignConfig, {
    jobAnalysis: options.jobAnalysis,
    targetRole: options.targetRole,
    locale: options.locale,
  });

  if (options.inlineFix) {
    const applied = applyInlineMutation(cloneJson(previousProfile), cloneJson(previousDesignConfig), options.inlineFix);
    const afterAudit = auditCvQuality(applied.profile, applied.designConfig, {
      jobAnalysis: options.jobAnalysis,
      targetRole: options.targetRole,
      locale: options.locale,
    });
    return {
      mode: applied.isRestore ? 'restored' : 'inline',
      changes: applied.changes,
      beforeScore: beforeAudit.score,
      afterScore: afterAudit.score,
      audit: afterAudit,
      updatedProfile: applied.profile,
      updatedDesignConfig: applied.designConfig,
      previousProfile,
      previousDesignConfig,
    };
  }

  const requestedIds = new Set(
    options.checkIds === 'all-safe' || !options.checkIds
      ? beforeAudit.checks.filter((c) => c.status !== 'pass' && (AUTO_FIXABLE_CHECK_IDS as readonly string[]).includes(c.id)).map((c) => c.id)
      : options.checkIds,
  );

  const changes: QualityFixChange[] = [];
  let nextProfile = cloneJson(previousProfile);
  if (requestedIds.has('ats-chronology')) nextProfile = fixChronology(nextProfile, changes);
  if (requestedIds.has('ats-date-consistency')) nextProfile = fixDateConsistency(nextProfile, changes);
  if (requestedIds.has('ats-bullet-usage')) nextProfile = fixBulletUsage(nextProfile, changes);
  if (requestedIds.has('content-duplicate-bullets')) nextProfile = fixDuplicateBullets(nextProfile, changes);
  if (requestedIds.has('content-first-person-pronouns')) nextProfile = fixFirstPersonVoice(nextProfile, changes);
  if (requestedIds.has('content-weak-verbs') || requestedIds.has('content-action-verbs')) nextProfile = fixWeakVerbs(nextProfile, changes);
  if (requestedIds.has('content-cliches')) nextProfile = fixCliches(nextProfile, changes);
  if (requestedIds.has('content-repetition')) nextProfile = fixRepetition(nextProfile, changes);
  if (requestedIds.has('content-spelling') || requestedIds.has('content-bullet-length') || requestedIds.has('content-readability')) nextProfile = fixSpellingAndBrevity(nextProfile, changes);
  if (requestedIds.has('ats-headline') || requestedIds.has('ats-summary-length') || requestedIds.has('content-summary-specificity')) nextProfile = fixSummaryAndHeadline(nextProfile, changes);

  const nextDesign = fixDesignSafety(cloneJson(previousDesignConfig), requestedIds, changes);
  let mode: QualityFixResult['mode'] = 'deterministic';

  if (options.userId && (requestedIds.has('content-weak-verbs') || requestedIds.has('content-repetition') || requestedIds.has('content-readability'))) {
    const polished = await tryLlmProsePolish(previousProfile, nextProfile, changes, options.userId);
    nextProfile = polished.profile;
    if (polished.usedLlm) mode = 'llm';
  }

  const afterAudit = auditCvQuality(nextProfile, nextDesign, {
    jobAnalysis: options.jobAnalysis,
    targetRole: options.targetRole,
    locale: options.locale,
  });

  return {
    mode,
    changes,
    beforeScore: beforeAudit.score,
    afterScore: afterAudit.score,
    audit: afterAudit,
    updatedProfile: nextProfile,
    updatedDesignConfig: nextDesign,
    previousProfile,
    previousDesignConfig,
  };
}
