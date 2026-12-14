import {
  CareerProfileSchema,
  CVDesignConfigSchema,
  type CVDesignConfig,
  type DesignRecommendation,
  type PaperFormat,
} from '@/types';
import type { AppLocale } from '@/lib/i18n';
import { applyTemplateToDesign } from '@/lib/templates';
import { verifyFactualIntegrity } from '../factual-guard';
import {
  STYLE_TO_TEMPLATE,
  type CVGenerationStyle,
  type GeneratedCVPayload,
  type GenerateTailoredCVInput,
} from './types';

function scoreRelevance(text: string, targetTerms: string[]): number {
  if (targetTerms.length === 0) return 0;
  const lower = text.toLowerCase();
  let hits = 0;
  for (const term of targetTerms) {
    if (term.length >= 2 && lower.includes(term.toLowerCase())) {
      hits += 1;
    }
  }
  return hits;
}

function buildDesignForTemplate(
  templateId: string,
  style: CVGenerationStyle,
  paperFormat: PaperFormat,
  recommendation?: DesignRecommendation | null,
  useCompanyDesign?: boolean,
  customDesignConfig?: CVDesignConfig | null,
  preserveCustomDesign?: boolean,
  documentLocale?: AppLocale,
): CVDesignConfig {
  const paperSize =
    paperFormat === 'Letter'
      ? { format: 'Letter' as const, widthMm: 215.9, heightMm: 279.4 }
      : { format: 'A4' as const, widthMm: 210, heightMm: 297 };

  const base = customDesignConfig
    ? CVDesignConfigSchema.parse({ ...customDesignConfig, templateId })
    : applyTemplateToDesign(templateId);

  if (customDesignConfig && preserveCustomDesign) {
    return CVDesignConfigSchema.parse({
      ...base,
      templateId,
      paperSize,
      documentLocale: documentLocale ?? base.documentLocale,
    });
  }

  const colors =
    useCompanyDesign && recommendation?.recommendedPalette
      ? {
          ...base.colors,
          primary: recommendation.recommendedPalette.primary,
          accent: recommendation.recommendedPalette.accent,
          headings: recommendation.recommendedPalette.headings,
        }
      : base.colors;

  return CVDesignConfigSchema.parse({
    ...base,
    templateId: customDesignConfig ? templateId : base.templateId,
    colors,
    paperSize,
    documentLocale: documentLocale ?? base.documentLocale,
    sectionOrder:
      recommendation?.sectionPriorityOrder && recommendation.sectionPriorityOrder.length > 0
        ? Array.from(
            new Set([
              ...recommendation.sectionPriorityOrder,
              'summary',
              'workExperience',
              'projects',
              'skills',
              'education',
              'certifications',
              'languages',
              'volunteer',
              'recommendations',
              'additionalSections',
            ]),
          )
        : base.sectionOrder,
    atsFriendlyMode:
      style === 'minimalist' ||
      recommendation?.atsStrictness === 'strict' ||
      base.atsFriendlyMode,
  });
}

/** Deterministically reorders verified skills, highlights, and projects for a target job without inventing facts. */
export function generateTailoredCV(input: GenerateTailoredCVInput): GeneratedCVPayload {
  const style: CVGenerationStyle = input.style ?? 'professional';
  const recommendation = input.designRecommendation ?? input.jobAnalysis?.designRecommendation ?? null;
  const templateId =
    input.templateId?.trim() ||
    recommendation?.recommendedTemplateId ||
    STYLE_TO_TEMPLATE[style] ||
    'editorial-classic';

  const targetRole = input.jobAnalysis?.jobTitle ?? input.profile.headline ?? 'Professional CV';
  const targetCompany = input.jobAnalysis?.companyName ?? '';

  const targetTerms = input.jobAnalysis
    ? [
        ...input.jobAnalysis.analysis.mustHaveSkills,
        ...input.jobAnalysis.analysis.niceToHaveSkills,
        ...input.jobAnalysis.analysis.keywords,
      ]
    : [];

  const prioritizedSkills = [...input.profile.skills].sort((a, b) => {
    const scoreA = scoreRelevance(a.name, targetTerms);
    const scoreB = scoreRelevance(b.name, targetTerms);
    if (scoreB !== scoreA) return scoreB - scoreA;
    return 0;
  });

  const prioritizedExperience = input.profile.workExperience.map((exp) => ({
    ...exp,
    highlights: [...exp.highlights].sort(
      (a, b) => scoreRelevance(b, targetTerms) - scoreRelevance(a, targetTerms),
    ),
  }));

  const prioritizedProjects = [...input.profile.projects].sort((a, b) => {
    const textA = `${a.name} ${a.summary} ${a.technologies.join(' ')}`;
    const textB = `${b.name} ${b.summary} ${b.technologies.join(' ')}`;
    return scoreRelevance(textB, targetTerms) - scoreRelevance(textA, targetTerms);
  });

  let tailoredSummary = input.profile.summary.trim();
  if (!tailoredSummary) {
    const latestRole = input.profile.workExperience[0];
    const topSkills = prioritizedSkills
      .slice(0, 4)
      .map((s) => s.name)
      .join(', ');
    const fragments: string[] = [];
    if (input.profile.headline.trim()) {
      fragments.push(input.profile.headline.trim());
    } else if (latestRole) {
      fragments.push(`${latestRole.role} at ${latestRole.company}`);
    }
    if (topSkills) {
      fragments.push(`with verified experience in ${topSkills}`);
    }
    tailoredSummary = fragments.length > 0 ? `${fragments.join(' ')}.` : '';
  }

  const profileSnapshot = CareerProfileSchema.parse({
    ...input.profile,
    summary: tailoredSummary,
    workExperience: prioritizedExperience,
    skills: prioritizedSkills,
    projects: prioritizedProjects,
    updatedAt: new Date().toISOString(),
  });

  const designConfig = buildDesignForTemplate(
    templateId,
    style,
    input.defaultPaperSize ?? 'A4',
    recommendation,
    input.useCompanyDesign,
    input.customDesignConfig,
    input.preserveCustomDesign,
    input.documentLocale,
  );

  const integrity = verifyFactualIntegrity({
    generatedText: [profileSnapshot.headline, profileSnapshot.summary].join(' '),
    profile: input.profile,
    extraAllowedTerms: [targetRole, targetCompany],
  });

  const candidateName = input.profile.personalDetails.fullName.trim() || 'Candidate';
  const defaultTitle = targetCompany
    ? `${candidateName} — ${targetRole} (${targetCompany})`
    : `${candidateName} — ${targetRole || 'Tailored CV'}`;

  return {
    title: input.title?.trim() || defaultTitle,
    targetRole,
    targetCompany,
    templateId,
    profileSnapshot,
    designConfig,
    factualWarnings: integrity.factualWarnings,
  };
}
