import {
  applicationsRepo,
  coverLettersRepo,
  cvsRepo,
  favoriteTemplatesRepo,
  jobAnalysesRepo,
  profilesRepo,
  settingsRepo,
} from '@/lib/db/repositories';
import { enforceRateLimit, sanitizeDownloadFilename, withAuth } from '@/server/route-helpers';

export async function GET() {
  return withAuth((user) => {
    const limited = enforceRateLimit(`settings:export-all:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 10,
    });
    if (limited) return limited;

    const payload = {
      exportedAt: new Date().toISOString(),
      user,
      settings: settingsRepo.getOrCreate(user.id),
      profile: profilesRepo.getByUserId(user.id),
      cvs: cvsRepo.listByUser(user.id),
      jobAnalyses: jobAnalysesRepo.listByUser(user.id),
      coverLetters: coverLettersRepo.listByUser(user.id),
      applications: applicationsRepo.listByUser(user.id),
      favoriteTemplates: favoriteTemplatesRepo.listByUser(user.id),
    };

    const json = JSON.stringify(payload, null, 2);
    return new Response(json, {
      status: 200,
      headers: {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Disposition': `attachment; filename="${sanitizeDownloadFilename(`${user.name}-ateliercv-backup`, 'json')}"`,
        'Cache-Control': 'private, no-store',
      },
    });
  });
}
