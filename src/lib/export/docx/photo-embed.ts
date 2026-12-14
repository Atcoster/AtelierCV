import fs from 'node:fs/promises';
import { ImageRun } from 'docx';
import type { CareerProfile, CVPhotoSettings } from '@/types';
import { assetsRepo } from '@/lib/db/repositories';
import {
  getUserUploadDir,
  resolveVerifiedAssetPath,
} from '@/server/api/assets/avatar/storage';

interface LoadedRasterPhoto {
  type: 'png' | 'jpg';
  data: Buffer;
  widthPx: number;
  heightPx: number;
}

function parsePngDimensions(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 24 || buf.toString('ascii', 1, 4) !== 'PNG') return null;
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);
  return width > 0 && height > 0 ? { width, height } : null;
}

function parseJpegDimensions(buf: Buffer): { width: number; height: number } | null {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return null;
  let offset = 2;
  while (offset + 8 < buf.length) {
    if (buf[offset] !== 0xff) break;
    const marker = buf[offset + 1]!;
    offset += 2;
    if (marker === 0xd8 || marker === 0xd9) continue;
    const segLen = buf.readUInt16BE(offset);
    if (segLen < 2 || offset + segLen > buf.length) break;
    if (marker >= 0xc0 && marker <= 0xc3) {
      const height = buf.readUInt16BE(offset + 3);
      const width = buf.readUInt16BE(offset + 5);
      return width > 0 && height > 0 ? { width, height } : null;
    }
    offset += segLen;
  }
  return null;
}

function readDimensions(type: 'png' | 'jpg', buf: Buffer, targetSizePx: number) {
  const natural = type === 'png' ? parsePngDimensions(buf) : parseJpegDimensions(buf);
  if (!natural) return { width: targetSizePx, height: targetSizePx };
  const scale = targetSizePx / Math.max(natural.width, natural.height);
  return {
    width: Math.max(24, Math.round(natural.width * scale)),
    height: Math.max(24, Math.round(natural.height * scale)),
  };
}

function extractAssetId(profile: CareerProfile): string | null {
  const photo = profile.personalDetails.photoConfig;
  if (photo.assetId) return photo.assetId;
  if (photo.dataUrl?.startsWith('/api/assets/avatar')) {
    try {
      return new URL(photo.dataUrl, 'http://127.0.0.1').searchParams.get('id');
    } catch {
      return null;
    }
  }
  return null;
}

function decodeBase64DataUrl(dataUrl: string, targetSizePx: number): LoadedRasterPhoto | null {
  const match = /^data:image\/(png|jpeg|jpg);base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl.trim());
  if (!match) return null;
  const type: 'png' | 'jpg' = match[1]!.toLowerCase() === 'png' ? 'png' : 'jpg';
  const data = Buffer.from(match[2]!, 'base64');
  if (data.length === 0) return null;
  const dims = readDimensions(type, data, targetSizePx);
  return { type, data, widthPx: dims.width, heightPx: dims.height };
}

/**
 * Safely resolves an embeddable PNG/JPEG profile photo ImageRun for Word DOCX.
 * Only permits inline PNG/JPEG data URLs or userId-owned avatar assets; WebP/SVG return null.
 */
export async function resolveDocxProfileImage({
  profile,
  photoSettings,
  userId,
}: {
  profile: CareerProfile;
  photoSettings: CVPhotoSettings;
  userId?: string;
}): Promise<ImageRun | null> {
  if (!photoSettings.enabled || photoSettings.frame === 'none') return null;

  const targetSizePx = Math.min(130, Math.max(54, photoSettings.sizePx || 88));
  const dataUrl = profile.personalDetails.photoConfig.dataUrl?.trim() ?? '';
  let loaded: LoadedRasterPhoto | null = dataUrl.startsWith('data:image/')
    ? decodeBase64DataUrl(dataUrl, targetSizePx)
    : null;

  if (!loaded && userId) {
    const assetId = extractAssetId(profile);
    if (assetId) {
      const asset = assetsRepo.getById(assetId, userId);
      const extType =
        asset?.mimeType === 'image/png'
          ? 'png'
          : asset?.mimeType === 'image/jpeg'
            ? 'jpg'
            : null;
      if (asset && asset.kind === 'profile-photo' && extType) {
        try {
          const userDir = getUserUploadDir(userId);
          const realPath = await resolveVerifiedAssetPath(asset.storagePath, userDir);
          if (realPath) {
            const buf = await fs.readFile(realPath);
            if (buf.length > 0) {
              const dims = readDimensions(extType, buf, targetSizePx);
              loaded = { type: extType, data: buf, widthPx: dims.width, heightPx: dims.height };
            }
          }
        } catch {
          return null;
        }
      }
    }
  }

  if (!loaded) return null;

  return new ImageRun({
    type: loaded.type,
    data: loaded.data,
    transformation: {
      width: loaded.widthPx,
      height: loaded.heightPx,
    },
  });
}
