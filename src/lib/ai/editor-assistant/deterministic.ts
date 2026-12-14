import type { AIAssistTask } from '@/types';
import { buildProfileAnalysisSuggestion } from './deterministic-profile';
import { buildTextStyleSuggestion } from './deterministic-text';
import type {
  DeterministicAssistContext,
  EditorAIAction,
  EditorAssistInput,
  LlmAssistPayload,
} from './types';

export function buildDeterministicSuggestions(
  action: EditorAIAction | AIAssistTask,
  original: string,
  input: EditorAssistInput,
): LlmAssistPayload {
  const profile = input.profile;
  const targetRole =
    input.targetRole || input.jobAnalysis?.jobTitle || profile.headline || 'target role';
  const targetCompany = input.targetCompany || input.jobAnalysis?.companyName || '';
  const topSkills = profile.skills.slice(0, 5).map((s) => s.name);
  const topRole = profile.workExperience[0];
  const jobKeywords = input.jobAnalysis?.analysis.mustHaveSkills ?? [];
  const matchedProfileSkills = profile.skills
    .filter((s) =>
      jobKeywords.some(
        (k) =>
          s.name.toLowerCase().includes(k.toLowerCase()) ||
          k.toLowerCase().includes(s.name.toLowerCase()),
      ),
    )
    .map((s) => s.name);

  const ctx: DeterministicAssistContext = {
    original,
    input,
    targetRole,
    targetCompany,
    topSkills,
    topRole,
    jobKeywords,
    matchedProfileSkills,
  };

  return buildProfileAnalysisSuggestion(action, ctx) ?? buildTextStyleSuggestion(action, ctx);
}
