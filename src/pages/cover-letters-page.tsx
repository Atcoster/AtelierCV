import { usePageTitle } from '@/contexts/auth-context';
import { CoverLettersListClient } from '@/components/cover-letters/cover-letters-list-client';

/**
 * Cover letters collection route (`/cover-letters`).
 */
export function CoverLettersPage() {
  usePageTitle('coverLetters.title');
  return <CoverLettersListClient />;
}

export default CoverLettersPage;
