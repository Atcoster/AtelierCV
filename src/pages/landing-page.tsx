import { Navigate } from 'react-router';
import { useAuth, usePageTitle } from '@/contexts/auth-context';
import { SAMPLE_DEMO_PROFILE } from '@/lib/templates';
import { LandingStudioClient } from '@/components/landing/landing-studio-client';
import { LoadingPage } from './loading-page';

/**
 * Public landing showcase route (`/`). Shows workspace skeleton while session state resolves
 * and redirects active studio users to `/dashboard`.
 */
export function LandingPage() {
  usePageTitle();
  const { user, loading } = useAuth();

  if (loading) {
    return <LoadingPage />;
  }

  if (user) {
    return <Navigate to="/dashboard" replace />;
  }

  return <LandingStudioClient sampleProfile={SAMPLE_DEMO_PROFILE} />;
}

/**
 * Always-accessible editorial showcase route (`/welcome`), even when running in local studio mode.
 */
export function WelcomeShowcasePage() {
  usePageTitle();
  return <LandingStudioClient sampleProfile={SAMPLE_DEMO_PROFILE} />;
}

export default LandingPage;
