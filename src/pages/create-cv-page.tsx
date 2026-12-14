import { useSearchParams } from 'react-router';
import { usePageTitle } from '@/contexts/auth-context';
import {
  OnboardingStudio,
  type InitialOpportunityContext,
  type ProfileSourceMode,
} from '@/components/onboarding';

const VALID_SOURCES: ProfileSourceMode[] = ['upload', 'existing', 'scratch'];

/**
 * Guided CV creation & import wizard route (`/create`).
 */
export function CreateCvPage() {
  usePageTitle('create.title');
  const [searchParams] = useSearchParams();
  const candidate = searchParams.get('source');
  const normalizedCandidate =
    candidate === 'linkedin'
      ? 'upload'
      : candidate === 'profile'
        ? 'existing'
        : candidate;
  const initialSource = VALID_SOURCES.includes(normalizedCandidate as ProfileSourceMode)
    ? (normalizedCandidate as ProfileSourceMode)
    : undefined;

  const applicationId = searchParams.get('applicationId')?.trim() || undefined;
  const companyName = searchParams.get('company')?.trim() || undefined;
  const roleTitle = searchParams.get('role')?.trim() || undefined;
  const jobDescription = searchParams.get('jobDescription')?.trim() || undefined;
  const jobAnalysisId = searchParams.get('jobAnalysisId')?.trim() || undefined;
  const templateId = searchParams.get('template')?.trim() || undefined;
  const initialOpportunity: InitialOpportunityContext | undefined =
    applicationId || companyName || roleTitle || jobDescription || jobAnalysisId || templateId
      ? { applicationId, companyName, roleTitle, jobDescription, jobAnalysisId, templateId }
      : undefined;

  return (
    <OnboardingStudio
      initialSource={initialSource}
      initialOpportunity={initialOpportunity}
    />
  );
}

export default CreateCvPage;
