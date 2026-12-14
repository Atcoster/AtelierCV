import type { HeaderStyleOption, SidebarStyleOption } from '@/types';
import type { TemplateCategory } from '@/lib/templates';
import type { AiTemplateDraft } from './draft-schema';

export interface ArchetypeDraftConfig {
  baseTemplateId: string;
  category: TemplateCategory;
  name: string;
  description: string;
  headingFont: string;
  bodyFont: string;
  headerStyle?: HeaderStyleOption;
  sidebarStyle?: SidebarStyleOption;
  dividerStyle?: AiTemplateDraft['dividerStyle'];
  skillStyle?: AiTemplateDraft['skillStyle'];
  bulletStyle?: AiTemplateDraft['bulletStyle'];
  sectionOrder?: AiTemplateDraft['sectionOrder'];
  atsFriendlyMode: boolean;
}

export const TECH_SECTION_ORDER: AiTemplateDraft['sectionOrder'] = [
  'summary',
  'workExperience',
  'projects',
  'skills',
  'education',
  'certifications',
  'languages',
];

export const ACADEMIC_SECTION_ORDER: AiTemplateDraft['sectionOrder'] = [
  'summary',
  'education',
  'workExperience',
  'additionalSections',
  'projects',
  'skills',
  'certifications',
  'languages',
];

export const DEFAULT_ARCHETYPE: ArchetypeDraftConfig = {
  baseTemplateId: 'editorial-classic',
  category: 'editorial',
  name: 'Atelier Custom Studio',
  description:
    'Tailored CV architecture balancing clear typographic hierarchy with recruiter-ready scannability.',
  headingFont: 'Newsreader',
  bodyFont: 'Plus Jakarta Sans',
  atsFriendlyMode: false,
};

export const DARK_CANVAS_ARCHETYPE: ArchetypeDraftConfig = {
  baseTemplateId: 'premium-midnight-cyber',
  category: 'technical',
  name: 'Midnight Spec Dark',
  description:
    'High-contrast slate technical layout with electric accent stripe and structured stack sidebar.',
  headingFont: 'Space Grotesk',
  bodyFont: 'IBM Plex Sans',
  skillStyle: 'dot-meter',
  bulletStyle: 'chevron',
  atsFriendlyMode: false,
};

export const HEALTHCARE_ARCHETYPE: ArchetypeDraftConfig = {
  baseTemplateId: 'premium-vital-teal',
  category: 'healthcare',
  name: 'Clinical Care Folio',
  description:
    'Clear, trustworthy clinical layout prioritizing credentials, care outcomes, and approachable visual contrast.',
  headingFont: 'DM Sans',
  bodyFont: 'Source Sans 3',
  dividerStyle: 'accent-bar',
  skillStyle: 'inline-comma',
  atsFriendlyMode: false,
};

export const TECH_ARCHETYPE: ArchetypeDraftConfig = {
  baseTemplateId: 'technical-folio',
  category: 'technical',
  name: 'Technical Systems Folio',
  description:
    'Engineering-focused two-column layout featuring a crisp left accent stripe, grouped tech stack pills, and monospace dates.',
  headingFont: 'Space Grotesk',
  bodyFont: 'IBM Plex Sans',
  headerStyle: 'left-stripe',
  dividerStyle: 'accent-pip',
  skillStyle: 'subtle-pills',
  bulletStyle: 'chevron',
  atsFriendlyMode: false,
  sectionOrder: TECH_SECTION_ORDER,
};

export const MINIMAL_ARCHETYPE: ArchetypeDraftConfig = {
  baseTemplateId: 'minimal-letterpress',
  category: 'minimal',
  name: 'Letterpress Minimalist',
  description:
    'Pure typographic whitespace tuned for effortless scanning and strict ATS parsing.',
  headingFont: 'Plus Jakarta Sans',
  bodyFont: 'Inter',
  headerStyle: 'masthead-rule',
  dividerStyle: 'clean-space',
  skillStyle: 'inline-comma',
  bulletStyle: 'dash',
  atsFriendlyMode: true,
};
