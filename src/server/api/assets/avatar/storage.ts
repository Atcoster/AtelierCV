import fs from 'node:fs/promises';
import path from 'node:path';
import { CareerProfileSchema, type SafeUser, type UploadedAsset } from '@/types';
import { assetsRepo, profilesRepo } from '@/lib/db/repositories';

/** Resolves the base uploads directory using `ATELIER_DATA_DIR` or `./data/uploads`. */
export function getUploadsRoot(): string {
  const dataDir = process.env.ATELIER_DATA_DIR?.trim();
  if (dataDir) {
    return path.resolve(dataDir, 'uploads');
  }
  return path.resolve(process.cwd(), 'data', 'uploads');
}

/** Resolves and validates the per-user upload directory under the configured uploads root. */
export function getUserUploadDir(userId: string): string {
  const uploadsRoot = getUploadsRoot();
  const safeUserDir = userId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const resolved = path.resolve(uploadsRoot, safeUserDir);
  if (!resolved.startsWith(uploadsRoot + path.sep)) {
    throw new Error('Invalid upload path.');
  }
  return resolved;
}

/** Maps a validated portrait MIME type to a file extension. */
export function extForMime(mime: string): string {
  if (mime === 'image/png') return '.png';
  if (mime === 'image/webp') return '.webp';
  return '.jpg';
}

/** Verifies an asset storage path stays inside `userDir` after symlink resolution. */
export async function resolveVerifiedAssetPath(
  storagePath: string,
  userDir: string,
): Promise<string | null> {
  const resolvedPath = path.resolve(storagePath);
  if (!resolvedPath.startsWith(userDir + path.sep)) {
    return null;
  }
  try {
    const [realUserDir, realFilePath] = await Promise.all([
      fs.realpath(userDir),
      fs.realpath(resolvedPath),
    ]);
    if (!realFilePath.startsWith(realUserDir + path.sep)) {
      return null;
    }
    return realFilePath;
  } catch {
    return null;
  }
}

/** Unlinks verified asset files from disk and deletes their DB records. */
export async function removeStoredPhotoAssets(
  userId: string,
  userDir: string,
  photos: UploadedAsset[],
): Promise<void> {
  for (const photo of photos) {
    const safePath = await resolveVerifiedAssetPath(photo.storagePath, userDir);
    if (safePath) {
      await fs.unlink(safePath).catch(() => undefined);
    }
    assetsRepo.remove(photo.id, userId);
  }
}

/** Updates `photoConfig` on the user's Career Profile, optionally creating a profile if absent. */
export function syncProfilePhotoConfig(
  user: Pick<SafeUser, 'id' | 'name' | 'email'>,
  photo: { assetId: string | null; dataUrl: string | null },
  options?: { createIfMissing?: boolean; matchAssetId?: string },
): void {
  const existingRecord = profilesRepo.getByUserId(user.id);
  if (!existingRecord && !options?.createIfMissing) {
    return;
  }

  const currentProfile =
    existingRecord?.profile ??
    CareerProfileSchema.parse({
      personalDetails: { fullName: user.name, email: user.email },
    });

  if (options?.matchAssetId) {
    const currentAssetId = currentProfile.personalDetails.photoConfig.assetId;
    if (currentAssetId !== options.matchAssetId && currentAssetId) {
      return;
    }
  }

  profilesRepo.upsert(user.id, {
    ...currentProfile,
    personalDetails: {
      ...currentProfile.personalDetails,
      photoConfig: {
        ...currentProfile.personalDetails.photoConfig,
        assetId: photo.assetId,
        dataUrl: photo.dataUrl,
      },
    },
  });
}
