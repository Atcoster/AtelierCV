import type * as React from 'react';
import type { CareerProfile } from '@/types';
import { createClientId } from '../types';
import type { TargetContext } from './ai-assistant-types';

export const READ_ONLY_AI_ACTIONS = new Set([
  'identify_missing_achievements',
  'suggest_section_order',
  'explain_section',
]);

/**
 * Resolve section name, optional item ID, and current text for the selected AI target.
 */
export function resolveAiTargetContext(
  targetKey: string,
  profile: CareerProfile,
  customInput: string,
  defaultSection: string,
): TargetContext {
  if (targetKey === 'summary') {
    return { section: 'summary', itemId: undefined, text: profile.summary };
  }
  if (targetKey === 'custom') {
    return { section: defaultSection, itemId: undefined, text: customInput };
  }
  const role = profile.workExperience.find((r) => r.id === targetKey);
  if (role) {
    return {
      section: 'workExperience',
      itemId: role.id,
      text: role.highlights.filter(Boolean).join('\n') || role.summary,
    };
  }
  return { section: defaultSection, itemId: undefined, text: profile.summary };
}

/**
 * Apply an accepted or auto-applied AI suggestion to the CV profile and return a revert callback.
 */
export function applyAiSuggestionPatch(
  cleanText: string,
  ctxTargetKey: string,
  ctxActionId: string,
  latestProfileRef: React.MutableRefObject<CareerProfile>,
  onApplyProfilePatch: (nextProfile: CareerProfile) => void,
  t: (key: string, params?: Record<string, string | number>) => string,
): {
  applied: boolean;
  title: string;
  description: string;
  revert: () => void;
} {
  const current = latestProfileRef.current;

  if (READ_ONLY_AI_ACTIONS.has(ctxActionId)) {
    return {
      applied: false,
      title: t('editor.aiInsightReadOnlyTitle'),
      description: t('editor.aiInsightReadOnlyDesc'),
      revert: () => undefined,
    };
  }

  if (ctxActionId === 'find_relevant_skills') {
    const candidateSkills = cleanText
      .split(/[,;\n]+/)
      .map((s) => s.replace(/^[-*•\s]+/, '').trim())
      .filter((s) => s.length > 1 && s.length < 48);
    const existingLower = new Set(current.skills.map((s) => s.name.toLowerCase()));
    const additions = candidateSkills
      .filter((name) => !existingLower.has(name.toLowerCase()))
      .map((name) => ({
        id: createClientId(),
        name,
        category: t('editor.aiRecommendedCategory'),
        proficiency: 'proficient' as const,
        sourceRefs: [{ sourceType: 'ai-assisted' as const }],
      }));
    if (additions.length > 0) {
      const addedIds = new Set(additions.map((item) => item.id));
      onApplyProfilePatch({
        ...current,
        skills: [...current.skills, ...additions],
      });
      return {
        applied: true,
        title:
          additions.length === 1
            ? t('editor.aiAddedSkillSingular', { count: additions.length })
            : t('editor.aiAddedSkillPlural', { count: additions.length }),
        description: t('editor.aiAddedSkillsDesc'),
        revert: () => {
          onApplyProfilePatch({
            ...latestProfileRef.current,
            skills: latestProfileRef.current.skills.filter((s) => !addedIds.has(s.id)),
          });
        },
      };
    }
    return {
      applied: false,
      title: t('editor.aiNoNewSkillsTitle'),
      description: t('editor.aiNoNewSkillsDesc'),
      revert: () => undefined,
    };
  }

  if (ctxTargetKey === 'summary') {
    const prevSummary = current.summary;
    onApplyProfilePatch({ ...current, summary: cleanText });
    return {
      applied: true,
      title: t('editor.aiSummaryUpdatedTitle'),
      description: t('editor.aiSummaryUpdatedDesc'),
      revert: () => {
        onApplyProfilePatch({ ...latestProfileRef.current, summary: prevSummary });
      },
    };
  }

  const targetRoleItem = current.workExperience.find((r) => r.id === ctxTargetKey);
  if (targetRoleItem) {
    const prevHighlights = [...targetRoleItem.highlights];
    const bullets = cleanText
      .split('\n')
      .map((line) => line.replace(/^[-*•]\s*/, '').trim())
      .filter(Boolean);
    onApplyProfilePatch({
      ...current,
      workExperience: current.workExperience.map((r) =>
        r.id === targetRoleItem.id ? { ...r, highlights: bullets } : r,
      ),
    });
    const roleLabel =
      targetRoleItem.role || targetRoleItem.company || t('editor.aiFallbackRole');
    return {
      applied: true,
      title: t('editor.aiExperienceUpdatedTitle'),
      description: t('editor.aiExperienceUpdatedDesc', { role: roleLabel }),
      revert: () => {
        onApplyProfilePatch({
          ...latestProfileRef.current,
          workExperience: latestProfileRef.current.workExperience.map((r) =>
            r.id === targetRoleItem.id ? { ...r, highlights: prevHighlights } : r,
          ),
        });
      },
    };
  }

  const prevSummary = current.summary;
  onApplyProfilePatch({ ...current, summary: cleanText });
  return {
    applied: true,
    title: t('editor.aiAppliedToSummaryTitle'),
    description: t('editor.aiAppliedToSummaryDesc'),
    revert: () => {
      onApplyProfilePatch({ ...latestProfileRef.current, summary: prevSummary });
    },
  };
}
