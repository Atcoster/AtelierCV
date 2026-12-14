import { Navigate } from 'react-router';
import { useAuth, usePageTitle } from '@/contexts/auth-context';
import { AuthCardForm } from '@/components/auth/auth-card-form';
import { LoadingPage } from './loading-page';

/**
 * Sign-in route (`/login`). Redirects already-authenticated users to `/dashboard`.
 */
export function LoginPage() {
  usePageTitle('auth.signInButton');
  const { user, authMode, loading } = useAuth();

  if (loading) {
    return <LoadingPage />;
  }

  if (user || authMode === 'local') {
    return <Navigate to="/dashboard" replace />;
  }

  return <AuthCardForm mode="login" />;
}

/**
 * Account creation route (`/register`). Redirects already-authenticated users to `/dashboard`.
 */
export function RegisterPage() {
  usePageTitle('auth.registerButton');
  const { user, authMode, loading } = useAuth();

  if (loading) {
    return <LoadingPage />;
  }

  if (user || authMode === 'local') {
    return <Navigate to="/dashboard" replace />;
  }

  return <AuthCardForm mode="register" />;
}
