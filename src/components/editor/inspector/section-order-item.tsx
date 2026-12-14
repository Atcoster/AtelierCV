import { ArrowDown, ArrowUp, Columns2, Copy, GripVertical, Trash2 } from 'lucide-react';
import { Button, Switch } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import type { CVCustomSection } from '@/types';

export interface SectionOrderItemProps {
  sectionKey: string;
  sectionLabel: string;
  index: number;
  totalCount: number;
  isHidden: boolean;
  isDragged: boolean;
  isManualPageBreaks: boolean;
  hasManualBreak: boolean;
  columnPlacement?: 'main' | 'sidebar';
  customSection?: CVCustomSection;
  onDragStart: () => void;
  onDrop: () => void;
  onToggleVisibility: () => void;
  onMove: (delta: number) => void;
  onToggleColumn?: () => void;
  onToggleManualBreak: () => void;
  onDuplicateCustom: (sec: CVCustomSection) => void;
  onDeleteCustom: (id: string) => void;
}

/**
 * Single draggable section row in the inspector sections tab.
 */
export function SectionOrderItem({
  sectionLabel,
  index,
  totalCount,
  isHidden,
  isDragged,
  isManualPageBreaks,
  hasManualBreak,
  columnPlacement,
  customSection,
  onDragStart,
  onDrop,
  onToggleVisibility,
  onMove,
  onToggleColumn,
  onToggleManualBreak,
  onDuplicateCustom,
  onDeleteCustom,
}: SectionOrderItemProps) {
  const { t } = useI18n();

  return (
    <li
      draggable
      onDragStart={onDragStart}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
      className={cn(
        'rounded-xl border bg-[var(--bg-tile)] p-2.5 space-y-2',
        isDragged
          ? 'border-[var(--accent)] opacity-75'
          : 'border-[var(--border-hairline)]',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <GripVertical
            className="h-4 w-4 shrink-0 text-[var(--ink-muted)] cursor-grab"
            aria-hidden="true"
          />
          <span className="truncate text-[13px] font-medium text-[var(--ink-primary)]">
            {sectionLabel}
          </span>
        </div>
        <Switch
          checked={!isHidden}
          onCheckedChange={onToggleVisibility}
          aria-label={t('editor.toggleItemAria', { label: sectionLabel })}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-1.5 pt-1 border-t border-[var(--border-hairline)]">
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('editor.moveItemUpAria', { label: sectionLabel })}
            disabled={index === 0}
            onClick={() => onMove(-1)}
            className="h-11 w-11 sm:h-8 sm:w-8"
          >
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('editor.moveItemDownAria', { label: sectionLabel })}
            disabled={index === totalCount - 1}
            onClick={() => onMove(1)}
            className="h-11 w-11 sm:h-8 sm:w-8"
          >
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>

        <div className="flex flex-wrap items-center gap-1">
          {columnPlacement && onToggleColumn && (
            <button
              type="button"
              onClick={onToggleColumn}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-tray)] min-h-[44px] sm:min-h-[28px] px-2.5 sm:px-2 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--ink-primary)]"
              title={t('editor.rearrangeSubtitle')}
            >
              <Columns2 className="h-3 w-3 shrink-0 text-[var(--accent-fg)]" aria-hidden="true" />
              <span>
                {columnPlacement === 'sidebar'
                  ? t('editor.columnSidebar')
                  : t('editor.columnMain')}
              </span>
            </button>
          )}
          {isManualPageBreaks && index > 0 && (
            <button
              type="button"
              aria-pressed={hasManualBreak}
              onClick={onToggleManualBreak}
              className={cn(
                'inline-flex items-center rounded-md border min-h-[44px] sm:min-h-[28px] px-2.5 sm:px-2 py-1 text-[11px] font-medium',
                hasManualBreak
                  ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-fg)]'
                  : 'border-[var(--border-hairline)] text-[var(--ink-muted)]',
              )}
            >
              {hasManualBreak ? t('editor.pageBreakOn') : t('editor.addPageBreak')}
            </button>
          )}

          {customSection && (
            <>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('editor.duplicateCustomSection')}
                onClick={() => onDuplicateCustom(customSection)}
                className="h-11 w-11 sm:h-8 sm:w-8"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('editor.deleteCustomSection')}
                onClick={() => onDeleteCustom(customSection.id)}
                className="h-11 w-11 sm:h-8 sm:w-8"
              >
                <Trash2
                  className="h-3.5 w-3.5 text-[var(--semantic-danger)]"
                  aria-hidden="true"
                />
              </Button>
            </>
          )}
        </div>
      </div>
    </li>
  );
}
