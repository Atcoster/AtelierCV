import type { AppLocale } from '@/lib/i18n';
import type { DeterministicCopyPack } from './copy-types';
import { COPY_EN, COPY_ES } from './copy-en-es';
import { COPY_DE, COPY_NL } from './copy-nl-de';

const COPY_FR: DeterministicCopyPack = {
  titleSuffix: 'Lettre de motivation',
  defaultCompany: 'Entreprise cible',
  defaultRole: 'Poste cible',
  defaultCandidate: 'Candidat(e)',
  defaultDeliveryFocus: 'je me suis concentré(e) sur des résultats à fort impact',
  defaultDiscipline: 'mon domaine principal',
  defaultCrossFunctional: 'exécution transversale',
  salutationNamed: (n) => `Bonjour ${n},`,
  salutationCompany: () => 'Madame, Monsieur,',
  salutationDefault: 'Madame, Monsieur,',
  recipientCompanyTeam: (c) => `Équipe de recrutement — ${c}`,
  signOff: {
    warm: 'Bien chaleureusement,',
    executive: 'Veuillez agréer mes salutations distinguées,',
    concise: 'Bien cordialement,',
    default: 'Cordialement,',
  },
  openingLeadRole: (role, company, h) => `En tant que ${role} chez ${company}, ${h}`,
  openingLeadSummaryFallback: (skills) => `J’apporte une expérience vérifiée en ${skills}.`,
  openingConcise: (role, company, lead) =>
    `Je vous adresse ma candidature pour le poste de ${role} au sein de ${company}. ${lead}`,
  openingExecutive: (role, company, lead) =>
    `${lead} Mettre ce parcours de direction au service de ${company} en tant que ${role} correspond pleinement aux contextes où j’apporte le plus fort levier stratégique.`,
  openingTechnical: (role, company, lead) =>
    `${lead} L’investissement de ${company} sur le poste de ${role} a immédiatement retenu mon attention, car il fait écho aux systèmes et résultats mesurables que j’aime bâtir.`,
  openingPivot: (role, company, lead) =>
    `J’aborde avec détermination l’opportunité de ${role} chez ${company}, en m’appuyant sur des réalisations vérifiées mobilisables dès le premier jour. ${lead}`,
  openingWarm: (role, company, lead) =>
    `J’admire depuis longtemps le travail mené par ${company} et serais ravi(e) de mettre mon expérience au service de l’équipe en tant que ${role}. ${lead}`,
  openingEditorial: (role, company, lead) =>
    `${lead} C’est sur cette base que l’opportunité de ${role} chez ${company} s’est immédiatement démarquée pour moi.`,
  bodyConnectorPivot: (role, company, clause) =>
    `Ces atouts transférables se sont confirmés en tant que ${role} chez ${company} : ${clause}`,
  bodyConnectorTech: (role, company, clause) =>
    `Auparavant, comme ${role} chez ${company}, j’ai relevé des défis techniques exigeants : ${clause}`,
  bodyConnectorDefault: (role, company, clause) =>
    `Précédemment en tant que ${role} chez ${company} : ${clause}`,
  bodyKeywordsSuffix: (kw) =>
    ` Au fil de ces missions, j’ai mobilisé ${kw} pour obtenir des résultats fiables et mesurables.`,
  bodyKeywordsOnly: (kw) =>
    `Mon parcours vérifié rejoint étroitement vos attentes en matière de ${kw}. Je privilégie une communication claire, une exécution rigoureuse et des résultats durables en production.`,
  bodyProject: (name, summary) =>
    `Au-delà de mes postes principaux, j’ai contribué à ${name}${summary ? ` — ${summary}` : '.'}`,
  bodyCert: (name, issuer) =>
    `Je suis également titulaire de ${name}${issuer ? ` (${issuer})` : ''}, ce qui renforce l’exigence méthodologique de mon travail quotidien.`,
  bodyFallback: (skills, company, role) =>
    `Fort(e) de compétences vérifiées en ${skills}, je souhaiterais contribuer directement aux objectifs de ${company} sur le poste de ${role}.`,
  closingConcise: (role, company) =>
    `Je vous remercie pour votre temps et serais ravi(e) d’échanger brièvement sur ma contribution comme ${role} chez ${company}.`,
  closingExecutive: (role, company) =>
    `Je vous remercie de l’attention portée à ma candidature et apprécierais d’échanger sur la manière dont mon expérience de direction peut soutenir les priorités de ${company} en tant que ${role}.`,
  closingWarm: (role, company) =>
    `Un grand merci pour votre temps et votre attention. J’aurais grand plaisir à échanger sur la façon dont je peux accompagner l’équipe de ${company} comme ${role}.`,
  closingDefault: (role, company) =>
    `Je vous remercie pour votre temps et votre considération, et me réjouis d’échanger sur la manière dont mon expérience vérifiée peut appuyer ${company} au poste de ${role}.`,
};

export const DETERMINISTIC_COPY: Record<AppLocale, DeterministicCopyPack> = {
  en: COPY_EN,
  es: COPY_ES,
  nl: COPY_NL,
  de: COPY_DE,
  fr: COPY_FR,
};
