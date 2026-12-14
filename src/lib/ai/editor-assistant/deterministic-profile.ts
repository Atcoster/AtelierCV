import type { AIAssistTask } from '@/types';
import { detectProfileDiagnostics } from '@/lib/parsers/profile-reconstructor';
import { strengthenWeakPhrasing } from './helpers';
import type { DeterministicAssistContext, EditorAIAction, LlmAssistPayload } from './types';

export function buildProfileAnalysisSuggestion(
  action: EditorAIAction | AIAssistTask,
  ctx: DeterministicAssistContext,
): LlmAssistPayload | null {
  const { original, input, targetRole, targetCompany, topSkills, jobKeywords, matchedProfileSkills } =
    ctx;
  const profile = input.profile;

  switch (action) {
    case 'identify_missing_achievements': {
      const missingRoles = profile.workExperience.filter(
        (exp) =>
          exp.metrics.length === 0 &&
          !/\b\d+(?:\.\d+)?%|\$[\d,]+|\b\d{2,}\b/.test([exp.summary, ...exp.highlights].join(' ')),
      );
      const text =
        missingRoles.length > 0
          ? `Roles where quantifiable outcomes could strengthen impact (never fabricate numbers — confirm your real results):\n${missingRoles
              .map(
                (r) =>
                  `- ${r.role} at ${r.company}: consider adding team size, delivery frequency, latency/cost savings, or adoption scope if verifiable.`,
              )
              .join('\n')}`
          : 'All current roles already include concrete numbers or measurable metrics. Focus on ensuring each metric directly connects to the target role.';
      return {
        rationale: 'Audited every role for measurable outcomes without inventing any figures.',
        suggestions: [
          {
            label: 'Achievement Audit',
            text,
            bullets: missingRoles.map(
              (r) => `${r.role} at ${r.company}: add verifiable scale or outcome metric`,
            ),
            rationale: 'Targeted prompts help you recall real measurable outcomes.',
          },
        ],
      };
    }

    case 'suggest_section_order': {
      const isSenior = profile.workExperience.length >= 2;
      const order = isSenior
        ? ['summary', 'workExperience', 'skills', 'projects', 'education', 'certifications', 'languages']
        : ['summary', 'education', 'projects', 'workExperience', 'skills', 'certifications', 'languages'];
      return {
        rationale: isSenior
          ? 'With multiple documented roles, leading with Summary -> Experience -> Skills surfaces proven impact first.'
          : 'Leading with Education and Projects highlights academic foundation and hands-on output early.',
        suggestions: [
          {
            label: 'Recommended Section Sequence',
            text: order.join(' -> '),
            bullets: order,
            rationale: 'Maximizes relevance in the top third of page one.',
          },
        ],
      };
    }

    case 'find_relevant_skills':
    case 'suggest-skills': {
      const relevant = matchedProfileSkills.length > 0 ? matchedProfileSkills : topSkills;
      const missingFromJob = jobKeywords.filter(
        (k) => !profile.skills.some((s) => s.name.toLowerCase().includes(k.toLowerCase())),
      );
      return {
        rationale: 'Filtered your verified skills against the target role without adding unverified claims.',
        suggestions: [
          {
            label: 'Verified Skills to Feature First',
            text:
              relevant.length > 0
                ? `Prioritize these verified skills: ${relevant.join(', ')}.${
                    missingFromJob.length > 0
                      ? ` Target posting also mentions (${missingFromJob.slice(0, 5).join(', ')}) — add only if you genuinely have hands-on experience.`
                      : ''
                  }`
                : 'Add verified technical and domain skills to your Career Profile first.',
            bullets: relevant,
            rationale: 'Surfaces highest-signal verified competencies.',
          },
        ],
      };
    }

    case 'optimize_for_job':
    case 'improve_ats':
    case 'tailor-cv-to-job': {
      const targetStr = targetCompany ? `${targetRole} at ${targetCompany}` : targetRole;
      const focusTerms =
        matchedProfileSkills.length > 0 ? matchedProfileSkills : topSkills.slice(0, 4);
      const tailored =
        focusTerms.length > 0
          ? `${strengthenWeakPhrasing(original)} Verified strengths aligned with ${targetStr}: ${focusTerms.join(', ')}.`
          : strengthenWeakPhrasing(original);
      return {
        rationale: `Aligned phrasing to ${targetStr} using only verified skills and experience in your profile.`,
        suggestions: [
          {
            label: 'Target-Aligned & ATS Clear',
            text: tailored,
            rationale: 'Improves exact keyword clarity without altering factual history.',
          },
        ],
      };
    }

    case 'explain_section':
    case 'diagnose-profile': {
      const sectionName = input.section || 'summary';
      const diagnostics = detectProfileDiagnostics(profile).filter(
        (d) => !input.section || d.section === input.section,
      );
      const explanations: Record<string, string> = {
        summary:
          'Your summary establishes seniority, domain focus, and top quantified achievements within the first 5 seconds of recruiter review.',
        workExperience:
          'Work Experience provides primary proof of scope, progression, and measurable impact across your career timeline.',
        skills:
          'A structured Skills section helps both ATS keyword matching and rapid technical screening.',
        education:
          'Education validates foundational credentials, academic honors, and specialized training.',
        projects:
          'Projects showcase self-directed architecture, open-source contributions, or specialized case studies.',
      };
      const detail =
        diagnostics.length > 0
          ? ` Diagnostics noted: ${diagnostics.slice(0, 3).map((d) => d.title).join('; ')}.`
          : ' Your current section has strong structure.';
      return {
        rationale: 'Editorial guidance on why this section matters to recruiters and ATS parsers.',
        suggestions: [
          {
            label: `Why "${sectionName}" Matters`,
            text: `${explanations[sectionName] ?? 'This section provides structured evidence supporting your target role.'}${detail}`,
            rationale: 'Clear section purpose improves editorial prioritization.',
          },
        ],
      };
    }

    default:
      return null;
  }
}
