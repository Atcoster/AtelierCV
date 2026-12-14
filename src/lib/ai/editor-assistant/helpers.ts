import type { AIAssistTask } from '@/types';
import type { EditorAIAction, EditorAssistInput } from './types';

export function mapActionToCanonicalTask(action: EditorAIAction | AIAssistTask): AIAssistTask {
  switch (action) {
    case 'rewrite-summary':
    case 'improve_summary':
    case 'improve_paragraph':
    case 'rewrite_professional':
    case 'make_shorter':
    case 'make_executive':
    case 'generate_alternatives':
      return 'rewrite-summary';
    case 'strengthen-bullets':
    case 'make_impactful':
    case 'make_technical':
    case 'improve_experience':
    case 'identify_missing_achievements':
      return 'strengthen-bullets';
    case 'tailor-cv-to-job':
    case 'optimize_for_job':
    case 'improve_ats':
    case 'suggest_section_order':
      return 'tailor-cv-to-job';
    case 'suggest-skills':
    case 'find_relevant_skills':
      return 'suggest-skills';
    case 'diagnose-profile':
    case 'explain_section':
      return 'diagnose-profile';
    case 'generate-cover-letter':
    case 'analyze-job':
    case 'research-company':
      return action;
    default:
      return 'rewrite-summary';
  }
}

export function strengthenWeakPhrasing(text: string): string {
  return text
    .replace(/\bworked on\b/gi, 'Delivered')
    .replace(/\bhelped with\b/gi, 'Collaborated on')
    .replace(/\bresponsible for\b/gi, 'Owned')
    .replace(/\bassisted with\b/gi, 'Supported')
    .replace(/\bduties included\b/gi, 'Executed')
    .replace(/\btasked with\b/gi, 'Led')
    .replace(/\bhandled\b/gi, 'Managed')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function shortenText(text: string): string {
  const sentences = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (sentences.length <= 1) {
    return text.split(/\s+/).slice(0, 28).join(' ').replace(/[,;:]$/, '');
  }
  return sentences.slice(0, Math.max(1, Math.ceil(sentences.length / 2))).join(' ');
}

export function resolveOriginalText(input: EditorAssistInput): string {
  if (input.inputText?.trim()) return input.inputText.trim();
  if (input.section === 'workExperience' && input.itemId) {
    const exp = input.profile.workExperience.find((w) => w.id === input.itemId);
    if (exp) {
      return [exp.summary, ...exp.highlights].filter(Boolean).join('\n');
    }
  }
  if (input.section === 'workExperience') {
    const first = input.profile.workExperience[0];
    if (first) return [first.summary, ...first.highlights].filter(Boolean).join('\n');
  }
  if (input.profile.summary.trim()) return input.profile.summary.trim();
  return input.profile.headline.trim() || 'No text selected.';
}
