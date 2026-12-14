import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import type { SafeUser } from '@/types';
import { assetsRepo } from '@/lib/db/repositories';
import { MAX_UPLOAD_BYTES, sanitizeFileName, validateUpload } from '@/lib/security';
import { enforceRateLimit, jsonError, jsonOk } from '@/server/route-helpers';
import {
  extForMime,
  getUserUploadDir,
  removeStoredPhotoAssets,
  syncProfilePhotoConfig,
} from './storage';

/** Handles authenticated multipart avatar image upload, cleanup, and profile sync. */
export async function handleAvatarUpload(req: Request, user: SafeUser): Promise<Response> {
  const limited = enforceRateLimit(`assets:avatar:${user.id}`, {
    windowMs: 60_000,
    maxRequests: 20,
  });
  if (limited) return limited;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return jsonError('Expected multipart form data with a "file" field.', 'INVALID_FORM_DATA', 400);
  }

  const file = formData.get('file');
  if (!(file instanceof File)) {
    return jsonError('No image file provided.', 'MISSING_FILE', 400);
  }
  if (file.size === 0) {
    return jsonError('Uploaded image file is empty.', 'EMPTY_FILE', 400);
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return jsonError('Image exceeds the 10 MB upload limit.', 'FILE_TOO_LARGE', 413);
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const safeName = sanitizeFileName(file.name || 'avatar.jpg');
  const check = validateUpload({
    fileName: safeName,
    mimeType: file.type || '',
    buffer,
    allowedKinds: ['profile-photo'],
  });
  if (!check.valid) {
    return jsonError(check.error ?? 'Invalid portrait image.', 'INVALID_UPLOAD', 400);
  }

  const userDir = getUserUploadDir(user.id);
  await fs.mkdir(userDir, { recursive: true });

  const assetId = crypto.randomUUID();
  const storagePath = path.resolve(userDir, `${assetId}${extForMime(check.detectedMimeType)}`);
  if (!storagePath.startsWith(userDir + path.sep)) {
    return jsonError('Forbidden upload path.', 'FORBIDDEN', 403);
  }

  await fs.writeFile(storagePath, buffer);

  const asset = assetsRepo.create(user.id, {
    id: assetId,
    kind: 'profile-photo',
    originalName: check.sanitizedFileName,
    mimeType: check.detectedMimeType,
    sizeBytes: check.sizeBytes,
    sha256: check.sha256,
    storagePath,
  });

  // Clean up superseded portrait files & DB rows so orphaned images don't accumulate on disk
  const priorPhotos = assetsRepo
    .listByUser(user.id)
    .filter((a) => a.kind === 'profile-photo' && a.id !== asset.id);
  await removeStoredPhotoAssets(user.id, userDir, priorPhotos);

  const avatarUrl = `/api/assets/avatar?id=${encodeURIComponent(asset.id)}`;
  syncProfilePhotoConfig(
    user,
    { assetId: asset.id, dataUrl: avatarUrl },
    { createIfMissing: true },
  );

  return jsonOk({ asset, url: avatarUrl }, 201);
}
