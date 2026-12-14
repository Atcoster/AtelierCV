import { z } from 'zod';
import { favoriteTemplatesRepo } from '@/lib/db/repositories';
import { jsonOk, parseJsonBody, withAuth } from '@/server/route-helpers';

const ToggleFavoriteSchema = z.object({
  templateId: z.string().trim().min(1).max(80),
});

export async function GET() {
  return withAuth((user) => {
    const favorites = favoriteTemplatesRepo.listByUser(user.id);
    return jsonOk({ favorites });
  });
}

export async function POST(req: Request) {
  return withAuth(async (user) => {
    const body = await parseJsonBody(req, ToggleFavoriteSchema);
    if (!body.ok) return body.response;

    const toggled = favoriteTemplatesRepo.toggle(user.id, body.data.templateId);
    const favorites = favoriteTemplatesRepo.listByUser(user.id);

    return jsonOk({
      templateId: toggled.templateId,
      isFavorite: toggled.isFavorite,
      favorites,
    });
  });
}
