import { z } from 'zod';
import { CareerProfileSchema, type CareerProfile } from '@/types';
import { cvsRepo, profilesRepo } from '@/lib/db/repositories';
import { jsonError, jsonOk, withAuth } from '@/server/route-helpers';

const SyncSchema = z.object({
  direction: z.enum(['profile-to-cv', 'cv-to-profile']).default('profile-to-cv'),
  sections: z.array(z.string()).optional(),
});

const ALL_PROFILE_SECTIONS = [
  'personalDetails',
  'headline',
  'summary',
  'workExperience',
  'education',
  'skills',
  'certifications',
  'languages',
  'projects',
  'volunteer',
  'recommendations',
  'additionalSections',
  'keyAchievements',
  'strengths',
  'myTime',
  'lifePhilosophy',
  'interests',
] as const;

function mergeProfileSections(
  target: CareerProfile,
  source: CareerProfile,
  sections?: string[],
): CareerProfile {
  const chosen = new Set(
    sections && sections.length > 0 ? sections : ALL_PROFILE_SECTIONS,
  );
  return CareerProfileSchema.parse({
    ...target,
    personalDetails: chosen.has('personalDetails') ? source.personalDetails : target.personalDetails,
    headline: chosen.has('headline') ? source.headline : target.headline,
    summary: chosen.has('summary') ? source.summary : target.summary,
    workExperience: chosen.has('workExperience') ? source.workExperience : target.workExperience,
    education: chosen.has('education') ? source.education : target.education,
    skills: chosen.has('skills') ? source.skills : target.skills,
    certifications: chosen.has('certifications') ? source.certifications : target.certifications,
    languages: chosen.has('languages') ? source.languages : target.languages,
    projects: chosen.has('projects') ? source.projects : target.projects,
    volunteer: chosen.has('volunteer') ? source.volunteer : target.volunteer,
    recommendations: chosen.has('recommendations') ? source.recommendations : target.recommendations,
    additionalSections: chosen.has('additionalSections')
      ? source.additionalSections
      : target.additionalSections,
    keyAchievements: chosen.has('keyAchievements')
      ? (source.keyAchievements ?? [])
      : (target.keyAchievements ?? []),
    strengths: chosen.has('strengths') ? (source.strengths ?? []) : (target.strengths ?? []),
    myTime: chosen.has('myTime') ? (source.myTime ?? []) : (target.myTime ?? []),
    lifePhilosophy: chosen.has('lifePhilosophy')
      ? (source.lifePhilosophy ?? { quote: '', author: '' })
      : (target.lifePhilosophy ?? { quote: '', author: '' }),
    interests: chosen.has('interests') ? (source.interests ?? []) : (target.interests ?? []),
  });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  return withAuth(async (user) => {
    const { id } = await context.params;
    const cv = cvsRepo.getById(id, user.id);
    if (!cv) return jsonError('CV not found.', 'NOT_FOUND', 404);

    let parsedBody: z.infer<typeof SyncSchema> = { direction: 'profile-to-cv' };
    try {
      const text = await req.text();
      if (text.trim()) {
        const res = SyncSchema.safeParse(JSON.parse(text));
        if (!res.success) {
          return jsonError('Invalid sync options.', 'VALIDATION_ERROR', 400, res.error.flatten());
        }
        parsedBody = res.data;
      }
    } catch {
      return jsonError('Invalid JSON request body.', 'INVALID_JSON', 400);
    }

    const masterRecord = profilesRepo.getByUserId(user.id);
    if (!masterRecord) {
      return jsonError('Master Career Profile not found.', 'PROFILE_NOT_FOUND', 404);
    }

    if (parsedBody.direction === 'cv-to-profile') {
      const updatedProfile = mergeProfileSections(
        masterRecord.profile,
        cv.profileSnapshot,
        parsedBody.sections,
      );
      const savedProfile = profilesRepo.upsert(user.id, updatedProfile);
      return jsonOk({ cv, profile: savedProfile.profile });
    }

    cvsRepo.createVersion(cv.id, user.id, 'Before Profile Sync');
    const updatedSnapshot = mergeProfileSections(
      cv.profileSnapshot,
      masterRecord.profile,
      parsedBody.sections,
    );
    const updatedCv = cvsRepo.update(cv.id, user.id, {
      profileSnapshot: updatedSnapshot,
    });

    return jsonOk({ cv: updatedCv, profile: masterRecord.profile });
  });
}
