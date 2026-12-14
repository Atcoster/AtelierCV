import { usePageTitle } from '@/contexts/auth-context';
import { CVsClient } from '@/components/dashboard/cvs-client';

/**
 * Saved CVs library route (`/cvs`).
 */
export function CvsPage() {
  usePageTitle('nav.cvs');
  return <CVsClient />;
}

export default CvsPage;
