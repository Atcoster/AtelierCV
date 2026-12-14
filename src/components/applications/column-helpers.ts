import type { ApplicationColumnTone, ApplicationPipelineColumn } from '@/types';

export const MAX_PIPELINE_COLUMNS = 12;

export const BUILT_IN_STATUS_LABEL_KEYS: Record<string, string> = {
  saved: 'applications.statusSaved',
  tailoring: 'applications.statusTailoring',
  applied: 'applications.statusApplied',
  screening: 'applications.statusScreening',
  interviewing: 'applications.statusInterviewing',
  offer: 'applications.statusOffer',
  archived: 'applications.statusArchived',
  rejected: 'applications.statusRejected',
};

const LEGACY_STATUS_FALLBACK_COLUMN: Record<string, string> = {
  tailoring: 'saved',
  screening: 'applied',
  rejected: 'archived',
};

export const COLUMN_TONE_ORDER: ApplicationColumnTone[] = [
  'neutral',
  'accent',
  'info',
  'warning',
  'success',
  'danger',
];

export const COLUMN_TONE_DOT_CLASSES: Record<ApplicationColumnTone, string> = {
  neutral: 'bg-[var(--ink-muted)]',
  accent: 'bg-[var(--accent)]',
  info: 'bg-[var(--semantic-info)]',
  warning: 'bg-[var(--semantic-warning)]',
  success: 'bg-[var(--semantic-success)]',
  danger: 'bg-[var(--semantic-danger)]',
};

export const COLUMN_TONE_LABEL_KEYS: Record<ApplicationColumnTone, string> = {
  neutral: 'applications.columnToneNeutral',
  accent: 'applications.columnToneAccent',
  info: 'applications.columnToneInfo',
  warning: 'applications.columnToneWarning',
  success: 'applications.columnToneSuccess',
  danger: 'applications.columnToneDanger',
};

export interface DraftColumn extends ApplicationPipelineColumn {
  displayInput: string;
  originalDefaultLabel: string;
}

export type TranslateFn = (
  key: string,
  params?: Record<string, string | number>,
) => string;

export function getColumnDisplayLabel(
  col: Pick<ApplicationPipelineColumn, 'id' | 'label' | 'isDefault'>,
  t: TranslateFn,
): string {
  if (col.isDefault) {
    const key = BUILT_IN_STATUS_LABEL_KEYS[col.id];
    if (key) return t(key);
  }
  return col.label;
}

export function getStatusDisplayLabel(
  status: string,
  columns: ApplicationPipelineColumn[],
  t: TranslateFn,
): string {
  const matchedCol = columns.find((col) => col.id === status);
  if (matchedCol) {
    return getColumnDisplayLabel(matchedCol, t);
  }
  const builtInKey = BUILT_IN_STATUS_LABEL_KEYS[status];
  if (builtInKey) {
    return t(builtInKey);
  }
  return status;
}

export function getStatusTone(
  status: string,
  columns: ApplicationPipelineColumn[],
): ApplicationColumnTone {
  const matchedCol = columns.find((col) => col.id === status);
  if (matchedCol) return matchedCol.tone;
  switch (status) {
    case 'tailoring':
      return 'info';
    case 'applied':
      return 'accent';
    case 'screening':
    case 'interviewing':
      return 'warning';
    case 'offer':
      return 'success';
    case 'rejected':
      return 'danger';
    default:
      return 'neutral';
  }
}

export function resolveColumnIdForApp(
  appStatus: string,
  columns: ApplicationPipelineColumn[],
): string {
  if (columns.some((col) => col.id === appStatus)) {
    return appStatus;
  }
  const fallback = LEGACY_STATUS_FALLBACK_COLUMN[appStatus];
  if (fallback && columns.some((col) => col.id === fallback)) {
    return fallback;
  }
  return columns[0]?.id ?? 'saved';
}

export function slugifyColumnId(label: string, existingIds: Set<string>): string {
  const normalized = label
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);

  const base = normalized && /^[a-z0-9]/.test(normalized) ? normalized : 'stage';
  if (!existingIds.has(base)) return base;

  let suffix = 2;
  while (existingIds.has(`${base}-${suffix}`.slice(0, 48))) {
    suffix += 1;
  }
  return `${base}-${suffix}`.slice(0, 48);
}

export function buildStageOptionsForStatus(
  appStatus: string,
  columns: ApplicationPipelineColumn[],
  t: TranslateFn,
): Array<{ value: string; label: string }> {
  const opts = columns.map((col) => ({
    value: col.id,
    label: getColumnDisplayLabel(col, t),
  }));
  if (appStatus && !opts.some((opt) => opt.value === appStatus)) {
    opts.push({
      value: appStatus,
      label: getStatusDisplayLabel(appStatus, columns, t),
    });
  }
  return opts;
}
