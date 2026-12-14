import type { AIAssistTask } from '@/types';
import { shortenText, strengthenWeakPhrasing } from './helpers';
import type { DeterministicAssistContext, EditorAIAction, LlmAssistPayload } from './types';

export function buildTextStyleSuggestion(
  action: EditorAIAction | AIAssistTask,
  ctx: DeterministicAssistContext,
): LlmAssistPayload {
  const { original, input, topSkills, topRole } = ctx;
  const profile = input.profile;

  switch (action) {
    case 'make_shorter': {
      const concise = shortenText(strengthenWeakPhrasing(original));
      return {
        rationale: 'Condensed to retain core verified facts and remove filler wording.',
        suggestions: [
          {
            label: 'Concise Version',
            text: concise,
            rationale: 'Shorter scan length for recruiter skimming.',
          },
        ],
      };
    }

    case 'make_impactful':
    case 'improve_experience':
    case 'strengthen-bullets': {
      const lines = original
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      const strengthened = (lines.length > 0 ? lines : [original]).map((l) => {
        const cleaned = strengthenWeakPhrasing(l.replace(/^[-•*]\s*/, ''));
        return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
      });
      return {
        rationale:
          'Replaced passive phrasing with direct action verbs while keeping all original facts and metrics intact.',
        suggestions: [
          {
            label: 'Action-Led Bullets',
            text: strengthened.join('\n'),
            bullets: strengthened,
            rationale: 'Stronger opening verbs clarify ownership without inventing metrics.',
          },
        ],
      };
    }

    case 'make_technical': {
      const techContext = topSkills.slice(0, 4).join(', ');
      const refined = strengthenWeakPhrasing(original);
      return {
        rationale:
          'Highlighted verified technical stack and implementation specifics already documented in your profile.',
        suggestions: [
          {
            label: 'Technical Focus',
            text: techContext
              ? `${refined}${refined.endsWith('.') ? '' : '.'} Core stack: ${techContext}.`
              : refined,
            rationale: 'Surfaces verified technical keywords cleanly for engineering reviewers.',
          },
        ],
      };
    }

    case 'make_executive': {
      const roleSummary = topRole
        ? `${topRole.role} (${topRole.company})`
        : profile.headline || 'Leadership background';
      const refined = strengthenWeakPhrasing(original);
      return {
        rationale:
          'Reframed with executive clarity, strategic ownership, and cross-functional scope grounded in your roles.',
        suggestions: [
          {
            label: 'Executive Framing',
            text: `${roleSummary}: ${refined}`,
            rationale: 'Leads with scope and strategic authority.',
          },
        ],
      };
    }

    default: {
      const polished = strengthenWeakPhrasing(original);
      const concise = shortenText(polished);
      const roleAnchor = topRole ? `${topRole.role} (${topRole.company})` : profile.headline;
      return {
        rationale:
          'Provided polished, concise, and role-anchored rewrites grounded strictly in your existing text and profile.',
        suggestions: [
          {
            label: 'Editorial Polish',
            text: polished,
            rationale: 'Clear active phrasing with clean rhythm.',
          },
          {
            label: 'Concise Alternative',
            text: concise,
            rationale: 'Tighter wording for compact single-page layouts.',
          },
          ...(roleAnchor
            ? [
                {
                  label: 'Role-Anchored',
                  text: `${roleAnchor} — ${concise}`,
                  rationale: 'Foregrounds your verified position.',
                },
              ]
            : []),
        ],
      };
    }
  }
}
