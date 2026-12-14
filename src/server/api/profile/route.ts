import crypto from 'node:crypto';
import { z } from 'zod';
import { CareerProfileSchema } from '@/types';
import { calculateProfileCompleteness, profilesRepo } from '@/lib/db/repositories';
import { detectProfileDiagnostics } from '@/lib/parsers';
import { normalizeLoadedProfile } from '@/lib/parsers/lossless-capture';
import { enforceRateLimit, jsonError, jsonOk, parseJsonBody, withAuth } from '@/server/route-helpers';

const StrictCareerProfileSchema = CareerProfileSchema.strict();

const PatchProfileSchema = z
  .object({
    profileId: z.string().trim().min(1).max(128).optional(),
    headline: z.string().trim().max(400).optional(),
    summary: z.string().trim().max(10_000).optional(),
    addSkills: z.array(z.string().trim().min(1).max(80)).max(20).optional(),
  })
  .strict();

function getRequestedProfileId(req?: Request): string | undefined {
  if (!req?.url) return undefined;
  const raw = new URL(req.url, 'http://localhost').searchParams.get('profileId')?.trim();
  return raw || undefined;
}

export async function GET(req?: Request) {
  return withAuth((user) => {
    const requestedId = getRequestedProfileId(req);
    let record = requestedId
      ? profilesRepo.getById(user.id, requestedId)
      : profilesRepo.getByUserId(user.id);

    if (requestedId && !record) {
      return jsonError('Profile not found.', 'NOT_FOUND', 404);
    }

    if (!record) {
      record = profilesRepo.upsert(
        user.id,
        CareerProfileSchema.parse({
          personalDetails: {
            fullName: user.name,
            email: user.email,
          },
        }),
      );
    }

    const normalized = normalizeLoadedProfile(record.profile);
    if (normalized.changed) {
      record = profilesRepo.upsert(user.id, normalized.profile, { profileId: record.id });
    }

    const diagnostics = detectProfileDiagnostics(record.profile);
    return jsonOk({
      profile: record.profile,
      profileId: record.id,
      label: record.label,
      completenessScore: record.completenessScore,
      diagnostics,
      updatedAt: record.updatedAt,
      profiles: profilesRepo.listByUserId(user.id),
    });
  });
}

export async function PUT(req: Request) {
  return withAuth(async (user) => {
    let raw: unknown;
    try {
      raw = await req.json();
    } catch {
      return jsonError('Invalid JSON request body.', 'INVALID_JSON', 400);
    }

    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return jsonError('CareerProfile JSON object is required.', 'VALIDATION_ERROR', 400);
    }

    const recordObj = raw as Record<string, unknown>;
    if ('profile' in recordObj) {
      return jsonError(
        'Send the CareerProfile object directly in the request body instead of wrapping it in { profile }.',
        'VALIDATION_ERROR',
        400,
      );
    }

    const keys = Object.keys(recordObj);
    if (keys.length === 0) {
      return jsonError(
        'Empty profile payload rejected to prevent overwriting your profile.',
        'VALIDATION_ERROR',
        400,
      );
    }

    const parsed = StrictCareerProfileSchema.safeParse(raw);
    if (!parsed.success) {
      return jsonError(
        'Validation failed.',
        'VALIDATION_ERROR',
        400,
        parsed.error.flatten(),
      );
    }

    const requestedId = getRequestedProfileId(req);
    if (requestedId && !profilesRepo.getById(user.id, requestedId)) {
      return jsonError('Profile not found.', 'NOT_FOUND', 404);
    }

    const diagnostics = detectProfileDiagnostics(parsed.data);
    const saved = profilesRepo.upsert(
      user.id,
      {
        ...parsed.data,
        diagnostics,
      },
      { profileId: requestedId },
    );

    return jsonOk({
      profile: saved.profile,
      profileId: saved.id,
      label: saved.label,
      completenessScore: calculateProfileCompleteness(saved.profile),
      diagnostics,
      updatedAt: saved.updatedAt,
      profiles: profilesRepo.listByUserId(user.id),
    });
  });
}

export async function PATCH(req: Request) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`profile:patch:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 60,
    });
    if (limited) return limited;

    const parsed = await parseJsonBody(req, PatchProfileSchema);
    if (!parsed.ok) return parsed.response;

    const { profileId, headline, summary, addSkills } = parsed.data;
    const hasSkillsToAdd = Boolean(addSkills && addSkills.length > 0);
    if (headline === undefined && summary === undefined && !hasSkillsToAdd) {
      return jsonError('At least one profile mutation field is required.', 'VALIDATION_ERROR', 400);
    }

    const record = profileId
      ? profilesRepo.getById(user.id, profileId)
      : profilesRepo.getByUserId(user.id);
    if (!record) {
      return jsonError('Profile not found.', 'NOT_FOUND', 404);
    }

    const previous = {
      headline: record.profile.headline,
      summary: record.profile.summary,
    };

    const nextSkills = [...record.profile.skills];
    if (hasSkillsToAdd && addSkills) {
      const seen = new Set(nextSkills.map((s) => s.name.trim().toLowerCase()));
      for (const rawSkill of addSkills) {
        if (nextSkills.length >= 200) break;
        const name = rawSkill.trim();
        const key = name.toLowerCase();
        if (!name || seen.has(key)) continue;
        seen.add(key);
        nextSkills.push({
          id: crypto.randomUUID(),
          name,
          category: 'Core',
          proficiency: 'proficient',
          sourceRefs: [],
        });
      }
    }

    const nextProfile = {
      ...record.profile,
      ...(headline !== undefined ? { headline } : {}),
      ...(summary !== undefined ? { summary } : {}),
      ...(hasSkillsToAdd ? { skills: nextSkills } : {}),
    };

    const saved = profilesRepo.upsert(user.id, nextProfile, { profileId: record.id });
    return jsonOk({
      profile: saved.profile,
      profileId: saved.id,
      completenessScore: saved.completenessScore,
      previous,
    });
  });
}
