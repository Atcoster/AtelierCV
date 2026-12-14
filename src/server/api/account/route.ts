import fs from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { clearUserSession, getAuthMode } from '@/lib/auth';
import { usersRepo } from '@/lib/db/repositories';
import { enforceRateLimit, jsonError, jsonOk, withAuth } from '@/server/route-helpers';

const DeleteAccountSchema = z.object({
  confirmation: z.literal('DELETE'),
});

export async function DELETE(req: Request) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`account:delete:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 5,
    });
    if (limited) return limited;

    let parsedBody: { confirmation?: string } = {};
    try {
      const text = await req.text();
      if (text.trim()) {
        parsedBody = JSON.parse(text) as { confirmation?: string };
      }
    } catch {
      return jsonError('Invalid JSON payload.', 'INVALID_JSON', 400);
    }

    const check = DeleteAccountSchema.safeParse(parsedBody);
    if (!check.success) {
      return jsonError(
        'Please confirm permanent deletion by passing { "confirmation": "DELETE" }.',
        'CONFIRMATION_REQUIRED',
        400,
      );
    }

    const uploadsRoot = path.resolve(process.cwd(), 'data', 'uploads');
    const safeDir = path.resolve(uploadsRoot, user.id.replace(/[^a-zA-Z0-9_-]/g, '_'));
    if (safeDir.startsWith(uploadsRoot + path.sep)) {
      await fs.rm(safeDir, { recursive: true, force: true }).catch(() => undefined);
    }

    await clearUserSession();
    const deleted = usersRepo.deleteById(user.id);

    if (!deleted) {
      return jsonError('Account not found.', 'NOT_FOUND', 404);
    }

    return jsonOk({ ok: true, authMode: getAuthMode() });
  });
}
