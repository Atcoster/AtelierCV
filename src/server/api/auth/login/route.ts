import { z } from 'zod';
import { createUserSession, verifyPassword } from '@/lib/auth';
import { usersRepo } from '@/lib/db/repositories';
import { enforceRateLimit, getClientIp, jsonError, jsonOk, parseJsonBody } from '@/server/route-helpers';

const LoginSchema = z.object({
  email: z.string().trim().email('Valid email is required.'),
  password: z.string().min(1, 'Password is required.'),
});

export async function POST(req: Request) {
  const limited = enforceRateLimit(`auth:login:${getClientIp(req)}`, {
    windowMs: 60_000,
    maxRequests: 15,
  });
  if (limited) return limited;

  const body = await parseJsonBody(req, LoginSchema);
  if (!body.ok) return body.response;

  const emailLimited = enforceRateLimit(
    `auth:login:email:${body.data.email.toLowerCase()}`,
    {
      windowMs: 60_000,
      maxRequests: 10,
    },
  );
  if (emailLimited) return emailLimited;

  const userWithSecret = usersRepo.getByEmailWithSecret(body.data.email);
  if (!userWithSecret || !verifyPassword(body.data.password, userWithSecret.passwordHash)) {
    return jsonError('Invalid email or password.', 'INVALID_CREDENTIALS', 401);
  }

  await createUserSession(userWithSecret.id);
  const safeUser = usersRepo.getById(userWithSecret.id);
  return jsonOk({ user: safeUser });
}
