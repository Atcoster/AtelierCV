import { usePageTitle } from '@/contexts/auth-context';
import { ProfileClient } from '@/components/profile/profile-client';

/**
 * Master Career Profile editor route (`/profile`).
 */
export function ProfilePage() {
  usePageTitle('profile.title');
  return <ProfileClient />;
}

export default ProfilePage;
