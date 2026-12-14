import type { CareerProfile } from '@/types';
import {
  SAMPLE_EDUCATION,
  SAMPLE_HEADLINE,
  SAMPLE_PERSONAL_DETAILS,
  SAMPLE_SUMMARY,
  SAMPLE_WORK_EXPERIENCE,
} from './core-sections';
import {
  SAMPLE_ADDITIONAL_SECTIONS,
  SAMPLE_CERTIFICATIONS,
  SAMPLE_LANGUAGES,
  SAMPLE_PROJECTS,
  SAMPLE_RECOMMENDATIONS,
  SAMPLE_SKILLS,
  SAMPLE_SOURCES,
  SAMPLE_VOLUNTEER,
} from './secondary-sections';

/**
 * Clearly labeled fictional showcase profile used exclusively for template previews
 * when the user has not yet filled out a personal profile or chooses "Sample Demo Persona".
 */
export const SAMPLE_DEMO_PROFILE: CareerProfile = {
  personalDetails: SAMPLE_PERSONAL_DETAILS,
  headline: SAMPLE_HEADLINE,
  summary: SAMPLE_SUMMARY,
  workExperience: SAMPLE_WORK_EXPERIENCE,
  education: SAMPLE_EDUCATION,
  skills: SAMPLE_SKILLS,
  certifications: SAMPLE_CERTIFICATIONS,
  languages: SAMPLE_LANGUAGES,
  projects: SAMPLE_PROJECTS,
  volunteer: SAMPLE_VOLUNTEER,
  recommendations: SAMPLE_RECOMMENDATIONS,
  additionalSections: SAMPLE_ADDITIONAL_SECTIONS,
  diagnostics: [],
  sources: SAMPLE_SOURCES,
};
