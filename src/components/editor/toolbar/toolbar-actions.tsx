import {
  Download,
  LayoutTemplate,
  Redo2,
  Undo2,
} from 'lucide-react';
import {
  ActionMenu,
  type ActionMenuItem,
  Button,
  Tooltip,
} from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export interface ToolbarActionsProps {
  canUndo: boolean;
  canRedo: boolean;
  overflowItems: ActionMenuItem[];
  onUndo: () => void;
  onRedo: () => void;
  onOpenSwitchTemplate: () => void;
  onOpenExport: () => void;
}

/**
 * Right editor toolbar controls for undo/redo, template switching, overflow actions, and export.
 */
export function ToolbarActions({
  canUndo,
  canRedo,
  overflowItems,
  onUndo,
  onRedo,
  onOpenSwitchTemplate,
  onOpenExport,
}: ToolbarActionsProps) {
  const { t } = useI18n();

  return (
    <div className="flex items-center justify-end gap-1.5 shrink-0">
      <div className="hidden sm:inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-0.5">
        <Tooltip content={`${t('editor.undo')} (Ctrl+Z)`} side="bottom">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('editor.undo')}
            disabled={!canUndo}
            onClick={onUndo}
            className="h-9 w-9 sm:min-h-[28px] sm:min-w-[28px] sm:h-7 sm:w-7"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </Tooltip>
        <Tooltip content={`${t('editor.redo')} (Ctrl+Shift+Z)`} side="bottom">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('editor.redo')}
            disabled={!canRedo}
            onClick={onRedo}
            className="h-9 w-9 sm:min-h-[28px] sm:min-w-[28px] sm:h-7 sm:w-7"
          >
            <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </Tooltip>
      </div>

      <span className="hidden sm:inline-flex">
        <Tooltip content={t('editor.switchTemplate')} side="bottom">
          <Button
            variant="outline"
            size="sm"
            aria-label={t('editor.switchTemplate')}
            onClick={onOpenSwitchTemplate}
            leftIcon={<LayoutTemplate className="h-3.5 w-3.5" aria-hidden="true" />}
            className="px-2.5 text-[12px] gap-1.5 sm:min-h-[32px] sm:h-8"
          >
            <span>{t('editor.switchTemplate')}</span>
          </Button>
        </Tooltip>
      </span>

      <ActionMenu size="sm" label={t('common.moreActions')} items={overflowItems} />

      <Button
        variant="primary"
        size="sm"
        onClick={onOpenExport}
        leftIcon={<Download className="h-3.5 w-3.5" aria-hidden="true" />}
        className="px-3 text-[12px] gap-1.5 min-h-[44px] sm:min-h-[32px] sm:h-8"
      >
        {t('editor.exportButton')}
      </Button>
    </div>
  );
}
