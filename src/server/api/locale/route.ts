import { z } from 'zod';
import { getCurrentUser } from '@/lib/auth';
import { settingsRepo } from '@/lib/db/repositories';
import { AppLocaleSchema, LOCALE_COOKIE_NAME } from '@/lib/i18n/locales';
import { jsonOk, parseJsonBody } from '@/server/route-helpers';
import { queueResponseCookie } from '@/server/request-context';

const UpdateLocaleSchema = z.object({
  locale: AppLocaleSchema,
});

export async function POST(req: Request) {
  const body = await parseJsonBody(req, UpdateLocaleSchema);
  if (!body.ok) return body.response;

  const { locale } = body.data;

  try {
    const user = await getCurrentUser();
    if (user) {
      settingsRepo.update(user.id, { locale });
    }
  } catch {
    // Cookie persistence still succeeds even if session lookup or DB update is unavailable
  }

  queueResponseCookie(LOCALE_COOKIE_NAME, locale, {
    path: '/',
    maxAge: 31536000,
    sameSite: 'lax',
  });
  return jsonOk({ locale });
}
