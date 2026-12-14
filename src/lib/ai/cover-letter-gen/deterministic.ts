import type { CareerProfile, CoverLetterTone, JobAnalysis } from '@/types';
import type { AppLocale } from '@/lib/i18n';
import { DETERMINISTIC_COPY } from './copy-registry';
import { extractMatchingProfileSkillsFromJob } from './target-inference';
import type { CoverLetterLength, LlmCoverLetterDraft } from './types';

export interface DeterministicCoverLetterParams {
  profile: CareerProfile;
  companyName: string;
  roleTitle: string;
  recipientName: string;
  tone: CoverLetterTone;
  length: CoverLetterLength;
  templateId: string;
  templateName: string;
  openingGuidance: string;
  bodyGuidance: string;
  closingGuidance: string;
  jobAnalysis?: JobAnalysis | null;
  jobDescription?: string;
  documentLocale: AppLocale;
}

/** Builds a localized, strictly profile-grounded cover letter when external LLM generation is unavailable. */
export function buildDeterministicCoverLetter(
  input: DeterministicCoverLetterParams,
): LlmCoverLetterDraft {
  const {
    profile,
    companyName,
    roleTitle,
    recipientName,
    tone,
    length,
    templateId,
    openingGuidance,
    bodyGuidance,
    closingGuidance,
    jobAnalysis,
    jobDescription,
    documentLocale,
  } = input;

  const copy = DETERMINISTIC_COPY[documentLocale] ?? DETERMINISTIC_COPY.en;

  const recentRole = profile.workExperience[0];
  const secondRole = profile.workExperience[1];
  const topHighlight = recentRole?.highlights[0] || recentRole?.summary || profile.summary;
  const secondHighlight =
    secondRole?.highlights[0] || recentRole?.highlights[1] || profile.projects[0]?.summary || '';
  const topSkills = profile.skills.slice(0, 4).map((s) => s.name).join(', ');
  const matchedJdSkills = extractMatchingProfileSkillsFromJob(profile, jobDescription);
  const targetKeywords =
    matchedJdSkills.length > 0
      ? matchedJdSkills.join(', ')
      : jobAnalysis?.analysis.mustHaveSkills.slice(0, 4).join(', ') || topSkills;

  const salutation = recipientName
    ? copy.salutationNamed(recipientName)
    : companyName
      ? copy.salutationCompany(companyName)
      : copy.salutationDefault;

  const signOff =
    tone === 'warm-collaborative'
      ? copy.signOff.warm
      : tone === 'executive'
        ? copy.signOff.executive
        : tone === 'concise'
          ? copy.signOff.concise
          : copy.signOff.default;

  const lowerHighlight = topHighlight
    ? topHighlight.charAt(0).toLowerCase() + topHighlight.slice(1)
    : '';
  const ensurePeriod = (s: string) => (s.endsWith('.') || s.endsWith('!') ? s : `${s}.`);

  const openingLead = recentRole
    ? copy.openingLeadRole(
        recentRole.role,
        recentRole.company,
        lowerHighlight || copy.defaultDeliveryFocus,
      )
    : profile.summary || copy.openingLeadSummaryFallback(topSkills || copy.defaultDiscipline);

  const normalizedLead = ensurePeriod(openingLead);

  let openingParagraph: string;
  if (templateId === 'concise-pitch' || tone === 'concise') {
    openingParagraph = copy.openingConcise(roleTitle, companyName, normalizedLead);
  } else if (templateId === 'executive-brief' || tone === 'executive') {
    openingParagraph = copy.openingExecutive(roleTitle, companyName, normalizedLead);
  } else if (templateId === 'modern-tech' || tone === 'technical') {
    openingParagraph = copy.openingTechnical(roleTitle, companyName, normalizedLead);
  } else if (templateId === 'career-switcher') {
    openingParagraph = copy.openingPivot(roleTitle, companyName, normalizedLead);
  } else if (templateId === 'warm-referral' || tone === 'warm-collaborative') {
    openingParagraph = copy.openingWarm(roleTitle, companyName, normalizedLead);
  } else {
    openingParagraph = copy.openingEditorial(roleTitle, companyName, normalizedLead);
  }

  // Respect custom template opening/body/closing phrasing cues gently while keeping facts 100% verified
  const guidanceCue = `${openingGuidance} ${bodyGuidance} ${closingGuidance}`.toLowerCase();

  const bodyParagraphs: string[] = [];

  if (secondHighlight && secondRole) {
    const secondClause = ensurePeriod(
      `${secondHighlight.charAt(0).toLowerCase()}${secondHighlight.slice(1)}`,
    );
    const connector =
      templateId === 'career-switcher' || guidanceCue.includes('transferable')
        ? copy.bodyConnectorPivot(secondRole.role, secondRole.company, secondClause)
        : templateId === 'modern-tech' || tone === 'technical'
          ? copy.bodyConnectorTech(secondRole.role, secondRole.company, secondClause)
          : copy.bodyConnectorDefault(secondRole.role, secondRole.company, secondClause);

    bodyParagraphs.push(
      `${connector}${targetKeywords ? copy.bodyKeywordsSuffix(targetKeywords) : ''}`,
    );
  } else if (targetKeywords) {
    bodyParagraphs.push(copy.bodyKeywordsOnly(targetKeywords));
  }

  if (length === 'detailed' || (templateId === 'career-switcher' && length !== 'short')) {
    const project = profile.projects[0];
    const cert = profile.certifications[0];
    if (project) {
      bodyParagraphs.push(
        copy.bodyProject(
          project.name,
          project.summary ? ensurePeriod(project.summary) : '',
        ),
      );
    } else if (cert) {
      bodyParagraphs.push(copy.bodyCert(cert.name, cert.issuer ?? ''));
    }
  }

  if ((length === 'short' || templateId === 'concise-pitch') && bodyParagraphs.length > 1) {
    bodyParagraphs.length = 1;
  }

  if (bodyParagraphs.length === 0) {
    bodyParagraphs.push(
      copy.bodyFallback(
        topSkills || copy.defaultCrossFunctional,
        companyName,
        roleTitle,
      ),
    );
  }

  const closingParagraph =
    templateId === 'concise-pitch' || tone === 'concise'
      ? copy.closingConcise(roleTitle, companyName)
      : templateId === 'executive-brief' || tone === 'executive'
        ? copy.closingExecutive(roleTitle, companyName)
        : templateId === 'warm-referral' || tone === 'warm-collaborative'
          ? copy.closingWarm(roleTitle, companyName)
          : copy.closingDefault(roleTitle, companyName);

  return {
    salutation,
    openingParagraph,
    bodyParagraphs,
    closingParagraph,
    signOff,
  };
}
