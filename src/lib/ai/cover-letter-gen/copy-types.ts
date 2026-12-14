import type { AppLocale } from '@/lib/i18n';

export const LLM_LANGUAGE_NAMES: Record<AppLocale, string> = {
  en: 'English',
  es: 'Spanish',
  nl: 'Dutch',
  de: 'German',
  fr: 'French',
};

export interface DeterministicCopyPack {
  titleSuffix: string;
  defaultCompany: string;
  defaultRole: string;
  defaultCandidate: string;
  defaultDeliveryFocus: string;
  defaultDiscipline: string;
  defaultCrossFunctional: string;
  salutationNamed: (name: string) => string;
  salutationCompany: (company: string) => string;
  salutationDefault: string;
  recipientCompanyTeam: (company: string) => string;
  signOff: Record<'warm' | 'executive' | 'concise' | 'default', string>;
  openingLeadRole: (role: string, company: string, highlightOrFocus: string) => string;
  openingLeadSummaryFallback: (skills: string) => string;
  openingConcise: (role: string, company: string, lead: string) => string;
  openingExecutive: (role: string, company: string, lead: string) => string;
  openingTechnical: (role: string, company: string, lead: string) => string;
  openingPivot: (role: string, company: string, lead: string) => string;
  openingWarm: (role: string, company: string, lead: string) => string;
  openingEditorial: (role: string, company: string, lead: string) => string;
  bodyConnectorPivot: (role: string, company: string, clause: string) => string;
  bodyConnectorTech: (role: string, company: string, clause: string) => string;
  bodyConnectorDefault: (role: string, company: string, clause: string) => string;
  bodyKeywordsSuffix: (keywords: string) => string;
  bodyKeywordsOnly: (keywords: string) => string;
  bodyProject: (name: string, summary: string) => string;
  bodyCert: (name: string, issuer: string) => string;
  bodyFallback: (skills: string, company: string, role: string) => string;
  closingConcise: (role: string, company: string) => string;
  closingExecutive: (role: string, company: string) => string;
  closingWarm: (role: string, company: string) => string;
  closingDefault: (role: string, company: string) => string;
}
