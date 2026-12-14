import { usePageTitle } from '@/contexts/auth-context';
import { SettingsClient } from '@/components/dashboard/settings-client';

/**
 * Workspace settings, AI Brain, and privacy controls route (`/settings`).
 */
export function SettingsPage() {
  usePageTitle('settings.title');
  return <SettingsClient />;
}

export default SettingsPage;
