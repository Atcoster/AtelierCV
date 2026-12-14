import fs from 'node:fs/promises';
import path from 'node:path';
import { getCurrentUser, verifyPrintToken } from '@/lib/auth';
import { assetsRepo } from '@/lib/db/repositories';
import { jsonError, jsonOk, withAuth } from '@/server/route-helpers';
import {
  getUserUploadDir,
  removeStoredPhotoAssets,
  resolveVerifiedAssetPath,
  syncProfilePhotoConfig,
} from './storage';
import { handleAvatarUpload } from './upload';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const requestedId = url.searchParams.get('id');
  const printToken = url.searchParams.get('token');

  let ownerUserId: string;
  let targetAssetId = requestedId;
  let verifiedTokenResourceId: string | null = null;

  if (printToken) {
    const payload = verifyPrintToken(printToken, {
      resourceType: 'avatar',
      ...(requestedId ? { resourceId: requestedId } : {}),
    });
    if (!payload) {
      return jsonError('Invalid or expired avatar print token.', 'UNAUTHORIZED', 401);
    }
    ownerUserId = payload.userId;
    verifiedTokenResourceId = payload.resourceId;
    targetAssetId = requestedId || payload.resourceId;
  } else {
    const user = await getCurrentUser();
    if (!user) {
      return jsonError('Authentication required.', 'UNAUTHORIZED', 401);
    }
    ownerUserId = user.id;
  }

  const asset = targetAssetId
    ? assetsRepo.getById(targetAssetId, ownerUserId)
    : assetsRepo.listByUser(ownerUserId).find((a) => a.kind === 'profile-photo') ?? null;

  if (!asset || asset.kind !== 'profile-photo') {
    return jsonError('Avatar image not found.', 'NOT_FOUND', 404);
  }

  if (verifiedTokenResourceId && asset.id !== verifiedTokenResourceId) {
    return jsonError('Forbidden asset token.', 'FORBIDDEN', 403);
  }

  const userDir = getUserUploadDir(ownerUserId);
  const resolvedPath = path.resolve(asset.storagePath);
  if (!resolvedPath.startsWith(userDir + path.sep)) {
    return jsonError('Forbidden asset path.', 'FORBIDDEN', 403);
  }

  const realFilePath = await resolveVerifiedAssetPath(asset.storagePath, userDir);
  if (!realFilePath) {
    return jsonError('Avatar file missing from storage.', 'NOT_FOUND', 404);
  }

  try {
    const fileBytes = await fs.readFile(realFilePath);
    return new Response(new Uint8Array(fileBytes), {
      status: 200,
      headers: {
        'Content-Type': asset.mimeType,
        'Content-Length': String(fileBytes.length),
        'Cache-Control': 'private, max-age=3600',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return jsonError('Avatar file missing from storage.', 'NOT_FOUND', 404);
  }
}

export async function POST(req: Request) {
  return withAuth((user) => handleAvatarUpload(req, user));
}

export async function DELETE(req: Request) {
  return withAuth(async (user) => {
    const url = new URL(req.url);
    const requestedAssetId = url.searchParams.get('assetId');
    const userDir = getUserUploadDir(user.id);
    const photos = assetsRepo.listByUser(user.id).filter((a) => a.kind === 'profile-photo');

    if (requestedAssetId) {
      const target = photos.find((a) => a.id === requestedAssetId);
      if (!target) {
        return jsonError('Avatar image not found.', 'NOT_FOUND', 404);
      }
      await removeStoredPhotoAssets(user.id, userDir, [target]);
      syncProfilePhotoConfig(
        user,
        { assetId: null, dataUrl: null },
        { matchAssetId: requestedAssetId },
      );
      return jsonOk({ ok: true, deletedAssetId: requestedAssetId });
    }

    await removeStoredPhotoAssets(user.id, userDir, photos);
    syncProfilePhotoConfig(user, { assetId: null, dataUrl: null });
    return jsonOk({ ok: true });
  });
}
