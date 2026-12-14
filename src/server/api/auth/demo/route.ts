import {
  clearUserSession,
  createUserSession,
  getOrCreateLocalStudioUser,
  isLocalAuthMode,
} from '@/lib/auth';
import { createEphemeralDemoWorkspace } from '@/lib/seed/demo';
import { enforceRateLimit, getClientIp, jsonError, jsonOk } from '@/server/route-helpers';

export async function POST(req: Request) {
  if (!isLocalAuthMode() && process.env.ENABLE_DEMO_MODE?.trim().toLowerCase() === 'false') {
    return jsonError('Demo mode is disabled on this server.', 'DEMO_DISABLED', 403);
  }

  const limited = enforceRateLimit(`auth:demo:${getClientIp(req)}`, {
    windowMs: 60_000,
    maxRequests: 20,
  });
  if (limited) return limited;

  if (isLocalAuthMode()) {
    await clearUserSession();
    return jsonOk({
      user: getOrCreateLocalStudioUser(),
      seededNow: false,
      isDemo: false,
      isEphemeral: false,
      authMode: 'local',
    });
  }

  const { user, seededNow, isEphemeral } = createEphemeralDemoWorkspace();
  await createUserSession(user.id);
  return jsonOk({ user, seededNow, isDemo: true, isEphemeral, authMode: 'accounts' });
}
