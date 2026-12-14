import { clearUserSession, getAuthMode } from '@/lib/auth';
import { jsonOk } from '@/server/route-helpers';

export async function POST() {
  await clearUserSession();
  return jsonOk({ ok: true, authMode: getAuthMode() });
}
