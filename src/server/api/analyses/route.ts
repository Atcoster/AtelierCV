import { jobAnalysesRepo } from '@/lib/db/repositories';
import { jsonOk, withAuth } from '@/server/route-helpers';

export async function GET() {
  return withAuth((user) => {
    const analyses = jobAnalysesRepo.listByUser(user.id);
    return jsonOk({ analyses });
  });
}
