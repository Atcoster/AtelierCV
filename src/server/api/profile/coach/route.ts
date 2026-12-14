import { profilesRepo } from '@/lib/db/repositories';
import { getServerLocale } from '@/lib/i18n/server';
import {
  ProfileCoachRequestSchema,
  runProfileCoach,
  type ProfileCoachRequest,
} from '@/lib/ai';
import {
  enforceRateLimit,
  jsonOk,
  parseJsonBody,
  withAuth,
} from '@/server/route-helpers';

function buildSnapshotFromStoredProfile(userId: string): ProfileCoachRequest['profileSnapshot'] {
  const stored = profilesRepo.getByUserId(userId)?.profile;
  if (!stored) return undefined;

  return {
    headline: stored.headline ? stored.headline.slice(0, 200) : undefined,
    summary: stored.summary ? stored.summary.slice(0, 1500) : undefined,
    roles: stored.workExperience.slice(0, 12).map((exp) => ({
      role: exp.role.slice(0, 160),
      company: exp.company.slice(0, 160),
      summary: exp.summary ? exp.summary.slice(0, 600) : undefined,
      highlights: exp.highlights.slice(0, 8).map((h) => h.slice(0, 300)),
      technologies: exp.technologies.slice(0, 15).map((t) => t.slice(0, 60)),
    })),
    skills: stored.skills.slice(0, 60).map((s) => s.name.slice(0, 60)),
    education: stored.education.slice(0, 8).map((edu) => ({
      degree: edu.degree.slice(0, 160),
      institution: edu.institution.slice(0, 160),
    })),
  };
}

export async function POST(req: Request): Promise<Response> {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`profile:coach:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 25,
    });
    if (limited) return limited;

    const body = await parseJsonBody(req, ProfileCoachRequestSchema);
    if (!body.ok) return body.response;

    const locale = body.data.locale ?? (await getServerLocale());
    const profileSnapshot = body.data.profileSnapshot ?? buildSnapshotFromStoredProfile(user.id);

    const response = await runProfileCoach(user.id, {
      ...body.data,
      locale,
      profileSnapshot,
    });

    return jsonOk(response);
  });
}
