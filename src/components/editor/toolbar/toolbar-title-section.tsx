import * as React from 'react';
import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { Tooltip } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { SaveStatus } from '../types';
import { SaveStatusBadge } from './save-status-badge';

export interface ToolbarTitleSectionProps {
  title: string;
  targetRole: string;
  targetCompany: string;
  saveStatus: SaveStatus;
  onTitleChange: (nextTitle: string) => void;
}

/**
 * Left toolbar section with back navigation, inline-editable CV title, and save status.
 */
export function ToolbarTitleSection({
  title,
  targetRole,
  targetCompany,
  saveStatus,
  onTitleChange,
}: ToolbarTitleSectionProps) {
  const { t } = useI18n();
  const [editingTitle, setEditingTitle] = React.useState(false);
  const [draftTitle, setDraftTitle] = React.useState(title);

  React.useEffect(() => {
    setDraftTitle(title);
  }, [title]);

  const commitTitle = () => {
    setEditingTitle(false);
    const trimmed = draftTitle.trim();
    if (trimmed && trimmed !== title) {
      onTitleChange(trimmed);
    } else {
      setDraftTitle(title);
    }
  };

  const contextSuffix =
    targetRole || targetCompany
      ? ` — ${targetRole}${targetRole && targetCompany ? ' · ' : ''}${targetCompany}`
      : '';

  return (
    <div className="flex items-center gap-2 min-w-0 flex-1">
      <Tooltip content={t('editor.backToCvs')} side="bottom" align="left">
        <Link
          to="/cvs"
          aria-label={t('editor.backToCvs')}
          className="inline-flex h-11 w-11 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </Link>
      </Tooltip>

      <div className="flex items-center gap-2 min-w-0 flex-1">
        {editingTitle ? (
          <input
            type="text"
            autoFocus
            data-local-undo="true"
            aria-label={t('editor.cvDocumentTitleAria')}
            value={draftTitle}
            onChange={(e) => setDraftTitle(e.target.value)}
            onBlur={commitTitle}
            onKeyDown={(e) => {
              if (e.key === 'Enter') commitTitle();
              if (e.key === 'Escape') {
                setDraftTitle(title);
                setEditingTitle(false);
              }
            }}
            className="w-full max-w-xs sm:max-w-sm rounded-lg border border-[var(--accent)] bg-[var(--bg-tile)] px-2.5 py-1 text-[16px] sm:text-[14px] font-semibold text-[var(--ink-primary)] focus:outline-none"
          />
        ) : (
          <h1 className="min-w-0 font-display text-[15px] sm:text-[16px] font-semibold text-[var(--ink-primary)]">
            <button
              type="button"
              onClick={() => setEditingTitle(true)}
              title={`${title}${contextSuffix}`}
              className="flex items-center max-w-full rounded-md px-1.5 py-0.5 min-h-[44px] sm:min-h-0 text-left hover:bg-[var(--bg-tile)] truncate"
            >
              <span className="truncate">{title}</span>
            </button>
          </h1>
        )}

        <div className="shrink-0">
          <SaveStatusBadge saveStatus={saveStatus} />
        </div>
      </div>
    </div>
  );
}
