import type { ApplicationPipelineColumn, JobApplication } from '@/types';
import {
  getColumnDisplayLabel,
  resolveColumnIdForApp,
  type DraftColumn,
  type TranslateFn,
} from './column-helpers';

export function mapColumnsToDrafts(
  items: ApplicationPipelineColumn[],
  t: TranslateFn,
): DraftColumn[] {
  return items.map((col) => {
    const display = getColumnDisplayLabel(col, t);
    return { ...col, displayInput: display, originalDefaultLabel: display };
  });
}

export function toColumnPersistPayload(
  items: DraftColumn[],
): ApplicationPipelineColumn[] {
  return items.map((col, idx) => {
    const trimmed = col.displayInput.trim() || col.label;
    const renamedDefault = col.isDefault && trimmed !== col.originalDefaultLabel;
    return {
      id: col.id,
      label: renamedDefault ? trimmed : col.isDefault ? col.label : trimmed,
      tone: col.tone,
      isDefault: renamedDefault ? false : col.isDefault,
      order: idx,
    };
  });
}

export function computeColumnCounts(
  columns: ApplicationPipelineColumn[],
  applications: JobApplication[],
): Map<string, number> {
  const map = new Map<string, number>();
  for (const col of columns) map.set(col.id, 0);
  for (const app of applications) {
    const id = resolveColumnIdForApp(app.status, columns);
    map.set(id, (map.get(id) ?? 0) + 1);
  }
  return map;
}

export async function saveColumnsRequest(
  columns: ApplicationPipelineColumn[],
  t: TranslateFn,
): Promise<ApplicationPipelineColumn[]> {
  const res = await fetch('/api/applications/columns', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ columns }),
  });
  const data = (await res.json().catch(() => ({}))) as {
    columns?: ApplicationPipelineColumn[];
    error?: string;
  };
  if (!res.ok) {
    throw new Error(data.error || t('applications.columnSaveErrorFallback'));
  }
  return data.columns ?? columns;
}

export interface DeleteColumnResponse {
  columns?: ApplicationPipelineColumn[];
  movedCount?: number;
  movedToColumnId?: string;
  error?: string;
}

export async function deleteColumnRequest(
  columnId: string,
  moveToColumnId: string | undefined,
  t: TranslateFn,
): Promise<DeleteColumnResponse> {
  const res = await fetch('/api/applications/columns', {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ columnId, moveToColumnId }),
  });
  const data = (await res.json().catch(() => ({}))) as DeleteColumnResponse;
  if (!res.ok) {
    throw new Error(data.error || t('applications.columnDeleteErrorFallback'));
  }
  return data;
}

export function formatColumnRemovedDescription(
  deletedLabel: string,
  movedCount: number,
  targetLabel: string,
  t: TranslateFn,
): string {
  if (movedCount > 0) {
    return t('applications.columnRemovedToastDesc', {
      title: deletedLabel,
      count: movedCount,
      target: targetLabel,
    });
  }
  return t('applications.columnRemovedEmptyToastDesc', { title: deletedLabel });
}
