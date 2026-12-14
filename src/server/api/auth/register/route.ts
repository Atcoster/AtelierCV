import { z } from 'zod';
import { CareerProfileSchema } from '@/types';
import { createUserSession, hashPassword } from '@/lib/auth';
import { profilesRepo, settingsRepo, usersRepo } from '@/lib/db/repositories';
import { enforceRateLimit, getClientIp, jsonError, jsonOk, parseJsonBody } from '@/server/route-helpers';

const RegisterSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  email: z.string().trim().email('Please enter a valid email address.').max(160),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(128),
});

export async function POST(req: Request) {
  const limited = enforceRateLimit(`auth:register:${getClientIp(req)}`, {
    windowMs: 60_000,
    maxRequests: 10,
  });
  if (limited) return limited;

  const body = await parseJsonBody(req, RegisterSchema);
  if (!body.ok) return body.response;

  const existing = usersRepo.getByEmail(body.data.email);
  if (existing) {
    return jsonError('An account with this email already exists.', 'EMAIL_EXISTS', 409);
  }

  const user = usersRepo.create({
    name: body.data.name,
    email: body.data.email,
    passwordHash: hashPassword(body.data.password),
    role: 'member',
  });

  profilesRepo.upsert(
    user.id,
    CareerProfileSchema.parse({
      personalDetails: {
        fullName: user.name,
        email: user.email,
      },
    }),
  );
  settingsRepo.getOrCreate(user.id);
  await createUserSession(user.id);

  return jsonOk({ user }, 201);
}
