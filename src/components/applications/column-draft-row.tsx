import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react';
import type { ApplicationColumnTone } from '@/types';
import { Badge } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import {
  COLUMN_TONE_DOT_CLASSES,
  COLUMN_TONE_LABEL_KEYS,
  COLUMN_TONE_ORDER,
  type DraftColumn,
} from './column-helpers';

export interface ColumnDraftRowProps {
  column: DraftColumn;
  index: number;
  totalCount: number;
  cardCount: number;
  disabled: boolean;
  onUpdateLabel: (id: string, value: string) => void;
  onUpdateTone: (id: string, tone: ApplicationColumnTone) => void;
  onMove: (index: number, direction: -1 | 1) => void;
  onRequestDelete: (column: DraftColumn) => void;
}

export function ColumnDraftRow({
  column,
  index,
  totalCount,
  cardCount,
  disabled,
  onUpdateLabel,
  onUpdateTone,
  onMove,
  onRequestDelete,
}: ColumnDraftRowProps) {
  const { t } = useI18n();
  const labelText = column.displayInput.trim() || column.label;

  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-3">
      <div className="flex items-center gap-2 flex-1 min-w-0">
        <span
          className={cn(
            'h-3 w-3 shrink-0 rounded-full',
            COLUMN_TONE_DOT_CLASSES[column.tone],
          )}
          aria-hidden="true"
        />
        <input
          type="text"
          aria-label={t('applications.columnNameLabel')}
          value={column.displayInput}
          maxLength={60}
          disabled={disabled}
          onChange={(e) => onUpdateLabel(column.id, e.target.value)}
          className="min-w-0 flex-1 min-h-[44px] sm:min-h-[36px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-2.5 py-1.5 text-[16px] sm:text-[13.5px] font-medium text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus:border-[var(--accent)] focus:outline-none"
        />
        <Badge tone="neutral" className="shrink-0 tabular-nums text-[11px]">
          {t('applications.columnAppsCount', { count: cardCount })}
        </Badge>
        <Badge
          tone={column.isDefault ? 'neutral' : 'accent'}
          className="hidden sm:inline-flex shrink-0 text-[11px]"
        >
          {column.isDefault
            ? t('applications.builtInBadge')
            : t('applications.customBadge')}
        </Badge>
      </div>

      <div className="flex items-center justify-between sm:justify-end gap-1.5 shrink-0">
        <select
          aria-label={t('applications.columnToneLabel')}
          value={column.tone}
          disabled={disabled}
          onChange={(e) =>
            onUpdateTone(column.id, e.target.value as ApplicationColumnTone)
          }
          className="min-h-[44px] sm:min-h-[36px] rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-2 py-1 text-[16px] sm:text-[12px] text-[var(--ink-primary)] focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus:border-[var(--accent)] focus:outline-none"
        >
          {COLUMN_TONE_ORDER.map((tone) => (
            <option key={tone} value={tone} className="bg-[var(--bg-elevated)] text-[var(--ink-primary)]">
              {t(COLUMN_TONE_LABEL_KEYS[tone])}
            </option>
          ))}
        </select>

        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            aria-label={t('applications.moveUpAria', { title: labelText })}
            disabled={index === 0 || disabled}
            onClick={() => onMove(index, -1)}
            className="inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:bg-[var(--bg-tray)] hover:text-[var(--ink-primary)] disabled:opacity-40 disabled:pointer-events-none"
          >
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={t('applications.moveDownAria', { title: labelText })}
            disabled={index === totalCount - 1 || disabled}
            onClick={() => onMove(index, 1)}
            className="inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--ink-secondary)] hover:bg-[var(--bg-tray)] hover:text-[var(--ink-primary)] disabled:opacity-40 disabled:pointer-events-none"
          >
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label={t('applications.removeColumnAria', { title: labelText })}
            disabled={totalCount <= 1 || disabled}
            onClick={() => onRequestDelete(column)}
            className="inline-flex h-11 w-11 sm:h-9 sm:w-9 items-center justify-center rounded-lg border border-[var(--border-hairline)] text-[var(--ink-muted)] hover:border-[var(--semantic-danger)]/40 hover:bg-[var(--semantic-danger-bg)] hover:text-[var(--semantic-danger)] disabled:opacity-40 disabled:pointer-events-none"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
