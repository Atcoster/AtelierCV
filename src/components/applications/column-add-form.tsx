import type * as React from 'react';
import { Plus } from 'lucide-react';
import type { ApplicationColumnTone } from '@/types';
import { Button, Input } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import {
  COLUMN_TONE_DOT_CLASSES,
  COLUMN_TONE_LABEL_KEYS,
  COLUMN_TONE_ORDER,
  MAX_PIPELINE_COLUMNS,
} from './column-helpers';

export interface ColumnAddFormProps {
  addInputRef: React.RefObject<HTMLInputElement | null>;
  newName: string;
  newTone: ApplicationColumnTone;
  addError?: string;
  draftCount: number;
  disabled: boolean;
  onChangeName: (value: string) => void;
  onChangeTone: (tone: ApplicationColumnTone) => void;
  onSubmit: (event: React.FormEvent) => void;
}

export function ColumnAddForm({
  addInputRef,
  newName,
  newTone,
  addError,
  draftCount,
  disabled,
  onChangeName,
  onChangeTone,
  onSubmit,
}: ColumnAddFormProps) {
  const { t } = useI18n();
  const limitReached = draftCount >= MAX_PIPELINE_COLUMNS;

  return (
    <form
      onSubmit={onSubmit}
      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 space-y-3.5"
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
          {t('applications.addColumnHeading')}
        </h3>
        {limitReached && (
          <span className="text-[12px] font-medium text-[var(--semantic-warning)]">
            {t('applications.columnLimitReached')}
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3 items-end">
        <Input
          ref={addInputRef}
          label={t('applications.columnNameLabel')}
          placeholder={t('applications.columnNamePlaceholder')}
          value={newName}
          maxLength={60}
          disabled={disabled || limitReached}
          onChange={(e) => onChangeName(e.target.value)}
          error={addError}
        />
        <Button
          type="submit"
          variant="secondary"
          disabled={disabled || limitReached}
          leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
          className="w-full sm:w-auto"
        >
          {t('applications.addColumnSubmit')}
        </Button>
      </div>

      <div className="space-y-1.5">
        <span className="block text-[12px] font-medium text-[var(--ink-secondary)]">
          {t('applications.columnToneLabel')}
        </span>
        <div className="flex flex-wrap gap-1.5">
          {COLUMN_TONE_ORDER.map((tone) => {
            const selected = newTone === tone;
            return (
              <button
                key={tone}
                type="button"
                onClick={() => onChangeTone(tone)}
                aria-pressed={selected}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg border px-2.5 min-h-[44px] sm:min-h-[34px] text-[12px] font-medium transition-colors duration-150',
                  selected
                    ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--ink-primary)]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-tile)] text-[var(--ink-secondary)] hover:border-[var(--border-strong)]',
                )}
              >
                <span
                  className={cn(
                    'h-2.5 w-2.5 rounded-full',
                    COLUMN_TONE_DOT_CLASSES[tone],
                  )}
                  aria-hidden="true"
                />
                <span>{t(COLUMN_TONE_LABEL_KEYS[tone])}</span>
              </button>
            );
          })}
        </div>
      </div>
    </form>
  );
}
