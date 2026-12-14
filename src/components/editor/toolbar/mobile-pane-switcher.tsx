import { LayoutTemplate, Redo2, Undo2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useRovingTabs } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { MobileEditorPane } from '../types';

export interface MobilePaneSwitcherProps {
  mobilePane: MobileEditorPane;
  canUndo: boolean;
  canRedo: boolean;
  onMobilePaneChange: (pane: MobileEditorPane) => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenSwitchTemplate: () => void;
}

/**
 * Tablet and mobile two-pane switcher (studio panel vs live preview) with quick mobile tools.
 */
export function MobilePaneSwitcher({
  mobilePane,
  canUndo,
  canRedo,
  onMobilePaneChange,
  onUndo,
  onRedo,
  onOpenSwitchTemplate,
}: MobilePaneSwitcherProps) {
  const { t } = useI18n();
  const onTabListKeyDown = useRovingTabs();

  return (
    <div className="flex items-stretch border-t border-[var(--border-hairline)] bg-[var(--bg-tile)] lg:hidden">
      <div
        role="tablist"
        aria-label={t('editor.workspacePanesAria')}
        tabIndex={-1}
        onKeyDown={onTabListKeyDown}
        className="flex-1 grid grid-cols-2 min-w-0"
      >
        {(
          [
            { id: 'content', label: t('editor.tabContent') },
            { id: 'preview', label: t('editor.previewPane') },
          ] as const
        ).map((pane) => {
          const active = mobilePane === pane.id;
          return (
            <button
              key={pane.id}
              type="button"
              role="tab"
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              onClick={() => onMobilePaneChange(pane.id)}
              className={cn(
                'min-h-[44px] text-[13px] font-semibold border-b-2 transition-colors duration-150',
                active
                  ? 'border-[var(--accent)] text-[var(--accent-fg)] bg-[var(--accent-tint)]/45'
                  : 'border-transparent text-[var(--ink-secondary)]',
              )}
            >
              {pane.label}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-0.5 px-1.5 border-l border-[var(--border-hairline)] sm:hidden shrink-0">
        <button
          type="button"
          aria-label={t('editor.undo')}
          disabled={!canUndo}
          onClick={onUndo}
          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] disabled:opacity-35"
        >
          <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={t('editor.redo')}
          disabled={!canRedo}
          onClick={onRedo}
          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] disabled:opacity-35"
        >
          <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          aria-label={t('editor.switchTemplate')}
          onClick={onOpenSwitchTemplate}
          className="inline-flex h-11 w-11 items-center justify-center rounded-md text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <LayoutTemplate className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
