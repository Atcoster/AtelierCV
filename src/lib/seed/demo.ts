import crypto from 'node:crypto';
import type { SafeUser } from '@/types';
import { hashPassword } from '@/lib/auth/password';
import { withTransaction } from '@/lib/db/client';
import {
  cvsRepo,
  favoriteTemplatesRepo,
  jobAnalysesRepo,
  profilesRepo,
  settingsRepo,
  usersRepo,
} from '@/lib/db/repositories';
import { seedDemoApplications } from './demo-applications';
import { seedDemoCoverLetters } from './demo-cover-letters';
import { seedDemoCvs } from './demo-cvs';
import { seedDemoJobAnalyses } from './demo-jobs';
import { buildDemoProfile } from './demo-profile';

export const DEMO_USER_EMAIL = 'demo@ateliercv.studio';
export const DEMO_USER_PASSWORD = 'AtelierDemo2026!';

function seedWorkspaceForUser(user: SafeUser): void {
  settingsRepo.update(user.id, {
    theme: 'light',
    defaultPaperSize: 'A4',
    aiProvider: 'auto',
    privacyRedactPii: true,
  });

  const existingFavs = favoriteTemplatesRepo.listByUser(user.id);
  if (existingFavs.length === 0) {
    favoriteTemplatesRepo.toggle(user.id, 'editorial-classic');
    favoriteTemplatesRepo.toggle(user.id, 'executive-slate');
    favoriteTemplatesRepo.toggle(user.id, 'technical-folio');
  }

  const profile = buildDemoProfile();
  profilesRepo.upsert(user.id, profile);

  if (jobAnalysesRepo.listByUser(user.id).length === 0) {
    const jobs = seedDemoJobAnalyses(user.id);
    const cvs = seedDemoCvs(user.id, profile, jobs);
    const coverLetters = seedDemoCoverLetters(user.id, cvs, jobs);
    seedDemoApplications(user.id, cvs, coverLetters, jobs);
  }
}

export function ensureDemoSeeded(): { user: SafeUser; seededNow: boolean } {
  return withTransaction(() => {
    const existingUser = usersRepo.getByEmail(DEMO_USER_EMAIL);
    if (existingUser) {
      const existingProfile = profilesRepo.getByUserId(existingUser.id);
      const existingCvs = cvsRepo.listByUser(existingUser.id);
      if (existingProfile && existingCvs.length > 0) {
        return { user: existingUser, seededNow: false };
      }
    }

    const user =
      existingUser ??
      usersRepo.create({
        email: DEMO_USER_EMAIL,
        name: 'Elena Vance',
        passwordHash: hashPassword(DEMO_USER_PASSWORD),
        role: 'member',
      });

    seedWorkspaceForUser(user);
    return { user, seededNow: true };
  });
}

/**
 * Creates a unique, isolated ephemeral demo account cloned with Elena Vance's
 * sample workspace and prunes expired ephemeral demo accounts older than 24 hours.
 */
export function createEphemeralDemoWorkspace(): {
  user: SafeUser;
  seededNow: boolean;
  isEphemeral: boolean;
} {
  return withTransaction(() => {
    usersRepo.pruneExpiredEphemeral(24);
    const ephemeralEmail = `demo-${crypto.randomUUID()}@ephemeral.ateliercv.studio`;
    const randomPassword = `${crypto.randomBytes(24).toString('base64url')}!Aa1`;
    const user = usersRepo.create({
      email: ephemeralEmail,
      name: 'Elena Vance',
      passwordHash: hashPassword(randomPassword),
      role: 'member',
      isEphemeral: true,
    });
    seedWorkspaceForUser(user);
    return { user, seededNow: true, isEphemeral: true };
  });
}
