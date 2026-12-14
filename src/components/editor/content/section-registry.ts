import { CustomSectionsEditor } from './custom-sections-editor';
import {
  EducationSection,
  SkillsSection,
} from './education-skills-sections';
import { KeyAchievementsSection } from './key-achievements-section';
import { LanguagesSection } from './languages-section';
import { MyTimeSection } from './my-time-section';
import {
  PersonalDetailsSection,
  SummarySection,
} from './personal-summary-sections';
import {
  InterestsSection,
  LifePhilosophySection,
} from './philosophy-interests-sections';
import {
  CertificationsSection,
  ProjectsSection,
} from './projects-certs-sections';
import { StrengthsSection } from './strengths-section';
import type { AccordionSectionId, SectionRendererComponent } from './types';
import { VolunteerRecommendationsSection } from './volunteer-section';
import { WorkExperienceSection } from './work-experience-section';

export const SECTION_RENDERERS: Record<
  AccordionSectionId,
  SectionRendererComponent
> = {
  personalDetails: PersonalDetailsSection,
  summary: SummarySection,
  workExperience: WorkExperienceSection,
  education: EducationSection,
  skills: SkillsSection,
  projects: ProjectsSection,
  certifications: CertificationsSection,
  languages: LanguagesSection,
  volunteer: VolunteerRecommendationsSection,
  keyAchievements: KeyAchievementsSection,
  strengths: StrengthsSection,
  myTime: MyTimeSection,
  lifePhilosophy: LifePhilosophySection,
  interests: InterestsSection,
  customSections: CustomSectionsEditor,
};
