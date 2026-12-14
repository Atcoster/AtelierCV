import crypto from 'node:crypto';
import {
  UploadedAssetKindSchema,
  type UploadedAsset,
  type UploadedAssetKind,
} from '@/types';
import { getDb } from '../client';
import { type DbRow, nowIso, num, str } from './helpers';

function mapAssetRow(row: DbRow): UploadedAsset {
  const kindParsed = UploadedAssetKindSchema.safeParse(str(row.kind, 'other'));
  return {
    id: str(row.id),
    userId: str(row.user_id),
    kind: kindParsed.success ? kindParsed.data : 'other',
    originalName: str(row.original_name),
    mimeType: str(row.mime_type),
    sizeBytes: num(row.size_bytes, 0),
    sha256: str(row.sha256),
    storagePath: str(row.storage_path),
    createdAt: str(row.created_at),
  };
}

export const assetsRepo = {
  listByUser(userId: string): UploadedAsset[] {
    const db = getDb();
    const rows = db
      .prepare('SELECT * FROM uploaded_assets WHERE user_id = ? ORDER BY created_at DESC')
      .all(userId) as DbRow[];
    return rows.map(mapAssetRow);
  },

  getById(id: string, userId: string): UploadedAsset | null {
    const db = getDb();
    const row = db
      .prepare('SELECT * FROM uploaded_assets WHERE id = ? AND user_id = ?')
      .get(id, userId) as DbRow | undefined;
    return row ? mapAssetRow(row) : null;
  },

  create(
    userId: string,
    input: {
      id?: string;
      kind: UploadedAssetKind;
      originalName: string;
      mimeType: string;
      sizeBytes: number;
      sha256: string;
      storagePath: string;
    },
  ): UploadedAsset {
    const db = getDb();
    const id = input.id ?? crypto.randomUUID();
    const now = nowIso();
    const kind = UploadedAssetKindSchema.parse(input.kind);

    db.prepare(
      `INSERT INTO uploaded_assets (
        id, user_id, kind, original_name, mime_type, size_bytes, sha256, storage_path, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      id,
      userId,
      kind,
      input.originalName,
      input.mimeType,
      input.sizeBytes,
      input.sha256,
      input.storagePath,
      now,
    );

    return this.getById(id, userId)!;
  },

  remove(id: string, userId: string): boolean {
    const db = getDb();
    const res = db
      .prepare('DELETE FROM uploaded_assets WHERE id = ? AND user_id = ?')
      .run(id, userId);
    return Number(res.changes) > 0;
  },
};
