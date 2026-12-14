import { usePageTitle } from '@/contexts/auth-context';
import { ApplicationsClient } from '@/components/applications/applications-client';

/**
 * Connected job application pipeline route (`/applications`).
 */
export function ApplicationsPage() {
  usePageTitle('applications.title');
  return <ApplicationsClient />;
}

export default ApplicationsPage;
