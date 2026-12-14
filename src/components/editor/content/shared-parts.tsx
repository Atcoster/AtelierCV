import type * as React from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';

export interface ListItemCardHeaderProps {
  title?: string;
  titleNode?: React.ReactNode;
  badge?: React.ReactNode;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  disableMoveUp?: boolean;
  disableMoveDown?: boolean;
  moveUpLabel?: string;
  moveDownLabel?: string;
  extraActions?: React.ReactNode;
  onRemove: () => void;
  removeLabel: string;
}

export function ListItemCardHeader({
  title,
  titleNode,
  badge,
  onMoveUp,
  onMoveDown,
  disableMoveUp,
  disableMoveDown,
  moveUpLabel,
  moveDownLabel,
  extraActions,
  onRemove,
  removeLabel,
}: ListItemCardHeaderProps) {
  return (
    <div className="flex items-center justify-between gap-2">
      {titleNode ? (
        <div className="flex-1 min-w-0">{titleNode}</div>
      ) : (
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[12.5px] font-semibold text-[var(--ink-primary)] truncate">
            {title}
          </span>
          {badge}
        </div>
      )}
      <div className="flex items-center gap-1 shrink-0">
        {extraActions}
        {onMoveUp && (
          <Button
            variant="ghost"
            size="icon"
            data-touch-target="icon"
            aria-label={moveUpLabel}
            disabled={disableMoveUp}
            onClick={onMoveUp}
          >
            <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        )}
        {onMoveDown && (
          <Button
            variant="ghost"
            size="icon"
            data-touch-target="icon"
            aria-label={moveDownLabel}
            disabled={disableMoveDown}
            onClick={onMoveDown}
          >
            <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          data-touch-target="icon"
          aria-label={removeLabel}
          onClick={onRemove}
        >
          <Trash2 className="h-3.5 w-3.5 text-[var(--semantic-danger)]" aria-hidden="true" />
        </Button>
      </div>
    </div>
  );
}

export function SectionVisibilityButton({
  isHidden,
  onToggle,
  surface = 'tray',
}: {
  isHidden: boolean;
  onToggle: () => void;
  surface?: 'tray' | 'tile';
}) {
  const { t } = useI18n();
  return (
    <button
      type="button"
      onClick={onToggle}
      className={cn(
        'inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] shrink-0',
        surface === 'tile' ? 'bg-[var(--bg-tile)]' : 'bg-[var(--bg-tray)]',
      )}
    >
      {isHidden ? (
        <>
          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('editor.showSection')}</span>
        </>
      ) : (
        <>
          <Eye className="h-3.5 w-3.5 text-[var(--accent-fg)]" aria-hidden="true" />
          <span>{t('editor.hideSection')}</span>
        </>
      )}
    </button>
  );
}

export function SectionIntroVisibilityRow({
  subtitle,
  isHidden,
  onToggle,
}: {
  subtitle: string;
  isHidden: boolean;
  onToggle: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <p className="text-[12px] text-[var(--ink-secondary)]">{subtitle}</p>
      <SectionVisibilityButton isHidden={isHidden} onToggle={onToggle} />
    </div>
  );
}
