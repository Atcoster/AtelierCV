import type { AIAssistTask } from '@/types';

export interface AIEditorActionOption {
  id: string;
  task: AIAssistTask;
  label: string;
  defaultSection: string;
}

export const AI_EDITOR_ACTIONS: AIEditorActionOption[] = [
  { id: 'improve_paragraph', task: 'rewrite-summary', label: 'Improve paragraph', defaultSection: 'summary' },
  { id: 'rewrite_professional', task: 'rewrite-summary', label: 'Rewrite professionally', defaultSection: 'summary' },
  { id: 'make_shorter', task: 'rewrite-summary', label: 'Make shorter', defaultSection: 'summary' },
  { id: 'make_impactful', task: 'strengthen-bullets', label: 'Make impactful', defaultSection: 'workExperience' },
  { id: 'make_technical', task: 'strengthen-bullets', label: 'Make technical', defaultSection: 'workExperience' },
  { id: 'make_executive', task: 'rewrite-summary', label: 'Make executive', defaultSection: 'summary' },
  { id: 'improve_summary', task: 'rewrite-summary', label: 'Improve summary', defaultSection: 'summary' },
  { id: 'improve_experience', task: 'strengthen-bullets', label: 'Improve work experience', defaultSection: 'workExperience' },
  { id: 'identify_missing_achievements', task: 'diagnose-profile', label: 'Find missing achievements', defaultSection: 'workExperience' },
  { id: 'suggest_section_order', task: 'tailor-cv-to-job', label: 'Suggest section order', defaultSection: 'layout' },
  { id: 'find_relevant_skills', task: 'suggest-skills', label: 'Find relevant skills', defaultSection: 'skills' },
  { id: 'optimize_for_job', task: 'tailor-cv-to-job', label: 'Optimize for job', defaultSection: 'summary' },
  { id: 'improve_ats', task: 'tailor-cv-to-job', label: 'Improve ATS', defaultSection: 'workExperience' },
  { id: 'explain_section', task: 'diagnose-profile', label: 'Explain why section matters', defaultSection: 'summary' },
  { id: 'generate_alternatives', task: 'rewrite-summary', label: 'Generate alternatives', defaultSection: 'summary' },
];
