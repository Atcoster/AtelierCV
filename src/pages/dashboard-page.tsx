import { useAuth, usePageTitle } from '@/contexts/auth-context';
import { DashboardClient } from '@/components/dashboard/dashboard-client';

/**
 * Studio dashboard route (`/dashboard`).
 */
export function DashboardPage() {
  usePageTitle('nav.dashboard');
  const { user, isDemo } = useAuth();

  return <DashboardClient userName={user?.name ?? ''} isDemo={isDemo} />;
}

export default DashboardPage;
