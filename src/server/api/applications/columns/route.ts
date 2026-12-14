import { z } from 'zod';
import {
  ApplicationPipelineColumnSchema,
  ApplicationStatusSchema,
} from '@/types';
import { withTransaction } from '@/lib/db/client';
import { applicationColumnsRepo, applicationsRepo } from '@/lib/db/repositories';
import { jsonError, jsonOk, parseJsonBody, withAuth } from '@/server/route-helpers';

const SaveColumnsSchema = z.object({
  columns: z
    .array(ApplicationPipelineColumnSchema)
    .min(1, 'At least one column is required.')
    .max(12, 'A maximum of 12 columns is allowed.'),
});

const DeleteColumnSchema = z.object({
  columnId: ApplicationStatusSchema,
  moveToColumnId: ApplicationStatusSchema.optional(),
});

export async function GET() {
  return withAuth((user) => {
    const columns = applicationColumnsRepo.getForUser(user.id);
    return jsonOk({ columns });
  });
}

export async function PUT(req: Request) {
  return withAuth(async (user) => {
    const body = await parseJsonBody(req, SaveColumnsSchema);
    if (!body.ok) return body.response;

    try {
      const columns = applicationColumnsRepo.saveForUser(user.id, body.data.columns);
      return jsonOk({ columns });
    } catch (err) {
      return jsonError(
        err instanceof Error ? err.message : 'Failed to save pipeline columns.',
        'VALIDATION_ERROR',
        400,
      );
    }
  });
}

export async function DELETE(req: Request) {
  return withAuth(async (user) => {
    const body = await parseJsonBody(req, DeleteColumnSchema);
    if (!body.ok) return body.response;

    const { columnId, moveToColumnId } = body.data;
    const existingColumns = applicationColumnsRepo.getForUser(user.id);

    if (!existingColumns.some((col) => col.id === columnId)) {
      return jsonError('Pipeline column not found.', 'NOT_FOUND', 404);
    }

    if (existingColumns.length <= 1) {
      return jsonError(
        'Cannot delete the last remaining pipeline column.',
        'LAST_COLUMN_REQUIRED',
        400,
      );
    }

    const remaining = existingColumns.filter((col) => col.id !== columnId);
    let targetColumnId = remaining[0]!.id;

    if (moveToColumnId) {
      if (moveToColumnId === columnId) {
        return jsonError(
          'Destination column cannot be the column being deleted.',
          'INVALID_TARGET_COLUMN',
          400,
        );
      }
      if (!remaining.some((col) => col.id === moveToColumnId)) {
        return jsonError(
          'Destination column does not exist.',
          'INVALID_TARGET_COLUMN',
          400,
        );
      }
      targetColumnId = moveToColumnId;
    }

    const LEGACY_ALIASES_BY_COLUMN: Record<string, string[]> = {
      saved: ['tailoring'],
      applied: ['screening'],
      archived: ['rejected'],
    };

    const result = withTransaction(() => {
      const sourceStatuses = [columnId, ...(LEGACY_ALIASES_BY_COLUMN[columnId] ?? [])];
      const movedCount = applicationsRepo.reassignStatus(user.id, sourceStatuses, targetColumnId);
      const columns = applicationColumnsRepo.saveForUser(user.id, remaining);
      return { columns, movedCount, movedToColumnId: targetColumnId };
    });

    return jsonOk(result);
  });
}
