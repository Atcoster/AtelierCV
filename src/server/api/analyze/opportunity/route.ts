import { jobAnalysesRepo, profilesRepo } from '@/lib/db/repositories';
import { SsrfBlockedError, logger } from '@/lib/security';
import {
  analyzeCompanyWebsite,
  analyzeVacancy,
  translateDesignRecommendation,
} from '@/lib/intelligence';
import {
  enforceRateLimit,
  jsonError,
  jsonOk,
  withAuth,
} from '@/server/route-helpers';
import { parseOpportunityRequest } from './parse-input';

export async function POST(req: Request) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`analyze:opportunity:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 20,
    });
    if (limited) return limited;

    const parsed = await parseOpportunityRequest(req, user.id);
    if (!parsed.ok) return parsed.response;

    const { jobUrl, jobDescription, companyUrl, jobTitle, companyName, uploadedFileName } =
      parsed.data;
    if (!jobUrl?.trim() && !jobDescription?.trim() && !jobTitle?.trim()) {
      return jsonError(
        'Provide a job URL, job description, or target job title to analyze.',
        'MISSING_OPPORTUNITY_INPUT',
        400,
      );
    }

    const profileRecord = profilesRepo.getByUserId(user.id);

    try {
      const vacancy = await analyzeVacancy({
        jobUrl,
        jobDescription,
        jobTitle,
        companyName,
        profile: profileRecord?.profile ?? null,
      });

      const company = await analyzeCompanyWebsite({
        companyName: vacancy.companyName,
        companyUrl: companyUrl?.trim() || null,
        jobDescriptionHint: vacancy.rawDescription,
      });

      const designRecommendation = translateDesignRecommendation({
        companyIntel: company.intel,
        visualHints: company.visualHints,
        jobAnalysis: vacancy.analysis,
        industry: vacancy.industry,
      });

      const jobAnalysis = jobAnalysesRepo.create(user.id, {
        jobTitle: vacancy.jobTitle,
        companyName: vacancy.companyName,
        sourceUrl: vacancy.sourceUrl,
        rawDescription: vacancy.rawDescription,
        analysis: vacancy.analysis,
        companyIntel: company.intel,
        designRecommendation,
      });

      return jsonOk(
        {
          jobAnalysis,
          designRecommendation,
          visualHints: company.visualHints,
          uploadedFileName,
          vacancyDetails: {
            location: vacancy.location,
            industry: vacancy.industry,
            seniority: vacancy.seniority,
            requiredExperience: vacancy.requiredExperience,
            requiredSkills: vacancy.requiredSkills,
            preferredSkills: vacancy.preferredSkills,
            technicalRequirements: vacancy.technicalRequirements,
            softSkills: vacancy.softSkills,
            responsibilities: vacancy.responsibilities,
            qualifications: vacancy.qualifications,
            certifications: vacancy.certifications,
            keywords: vacancy.keywords,
            languages: vacancy.languages,
            authenticity: vacancy.analysis.authenticity,
            fetchWarning: vacancy.fetchWarning,
          },
        },
        201,
      );
    } catch (err) {
      if (err instanceof SsrfBlockedError) {
        return jsonError(err.message, 'SSRF_BLOCKED', 400);
      }
      logger.warn('Opportunity analysis failed', {
        userId: user.id,
        reason: err instanceof Error ? err.message : 'Unknown error',
      });
      return jsonError(
        'Opportunity analysis could not be completed. Please check the job description or URL and try again.',
        'ANALYSIS_FAILED',
        400,
      );
    }
  });
}
