import { getAuthMode, getCurrentUser, isDemoUser } from '@/lib/auth';
import { jsonOk } from '@/server/route-helpers';

export async function GET() {
  const authMode = getAuthMode();
  const user = await getCurrentUser();
  if (!user) {
    return jsonOk(
      {
        error: 'Authentication required.',
        code: 'UNAUTHORIZED',
        user: null,
        authMode,
        isDemo: false,
      },
      401,
    );
  }
  return jsonOk({ user, authMode, isDemo: isDemoUser(user) });
}
