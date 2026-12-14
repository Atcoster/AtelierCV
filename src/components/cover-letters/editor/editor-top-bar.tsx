import { Link } from 'react-router';
import { ArrowLeft, FileDown, Redo2, Save, Undo2 } from 'lucide-react';
import type { CoverLetter } from '@/types';
import { Badge, Button } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { EditorSaveStatus, MobileEditorPane } from './types';

export interface EditorTopBarProps {
  letter: CoverLetter;
  saveStatus: EditorSaveStatus;
  mobilePane: MobileEditorPane;
  onMobilePaneChange: (pane: MobileEditorPane) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  exportingFormat: string | null;
  onExport: (format: 'pdf' | 'docx' | 'txt') => void;
  onSave: () => void;
}

/**
 * Top navigation, save status indicator, mobile pane switcher, and export/save actions.
 */
export function EditorTopBar({
  letter,
  saveStatus,
  mobilePane,
  onMobilePaneChange,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  exportingFormat,
  onExport,
  onSave,
}: EditorTopBarProps) {
  const { t } = useI18n();

  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
      <div className="flex items-start sm:items-center gap-3 min-w-0">
        <Link
          to="/cover-letters"
          aria-label={t('coverLetters.backToLetters')}
          className="inline-flex h-11 w-11 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </Link>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-[22px] font-semibold tracking-tight text-[var(--ink-primary)] truncate">
              {letter.title}
            </h1>
            <Badge
              tone={
                saveStatus === 'saved'
                  ? 'success'
                  : saveStatus === 'error'
                    ? 'danger'
                    : saveStatus === 'saving'
                      ? 'info'
                      : 'warning'
              }
            >
              {saveStatus === 'saved'
                ? t('common.saved')
                : saveStatus === 'saving'
                  ? t('common.saving')
                  : saveStatus === 'error'
                    ? t('errors.saveFailed')
                    : t('editor.unsavedChanges')}
            </Badge>
          </div>
          <p className="text-[12.5px] text-[var(--ink-secondary)]">
            {letter.roleTitle || t('coverLetters.roleLabel')}
            {letter.companyName ? ` · ${letter.companyName}` : ''}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <div className="grid grid-cols-2 w-full sm:w-auto lg:hidden rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-1">
          <button
            type="button"
            onClick={() => onMobilePaneChange('edit')}
            className={`w-full truncate rounded-md px-3 min-h-[44px] sm:min-h-[34px] text-[12.5px] font-medium ${
              mobilePane === 'edit'
                ? 'bg-[var(--bg-tile)] text-[var(--ink-primary)]'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            {t('coverLetters.editTextPane')}
          </button>
          <button
            type="button"
            onClick={() => onMobilePaneChange('preview')}
            className={`w-full truncate rounded-md px-3 min-h-[44px] sm:min-h-[34px] text-[12.5px] font-medium ${
              mobilePane === 'preview'
                ? 'bg-[var(--bg-tile)] text-[var(--ink-primary)]'
                : 'text-[var(--ink-secondary)]'
            }`}
          >
            {t('coverLetters.liveSheetPane')}
          </button>
        </div>

        <div className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-0.5">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('editor.undo')}
            disabled={!canUndo}
            onClick={onUndo}
            className="h-11 w-11 sm:h-7 sm:w-7"
          >
            <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('editor.redo')}
            disabled={!canRedo}
            onClick={onRedo}
            className="h-11 w-11 sm:h-7 sm:w-7"
          >
            <Redo2 className="h-3.5 w-3.5" aria-hidden="true" />
          </Button>
        </div>

        <Button
          variant="outline"
          size="sm"
          loading={exportingFormat === 'pdf'}
          onClick={() => onExport('pdf')}
          leftIcon={<FileDown className="h-3.5 w-3.5" aria-hidden="true" />}
          className="min-h-[44px] sm:min-h-[32px]"
        >
          {t('coverLetters.exportPdfShort')}
        </Button>
        <Button
          variant="outline"
          size="sm"
          loading={exportingFormat === 'docx'}
          onClick={() => onExport('docx')}
          leftIcon={<FileDown className="h-3.5 w-3.5" aria-hidden="true" />}
          className="min-h-[44px] sm:min-h-[32px]"
        >
          {t('coverLetters.exportDocxShort')}
        </Button>
        <Button
          variant="outline"
          size="sm"
          loading={exportingFormat === 'txt'}
          onClick={() => onExport('txt')}
          leftIcon={<FileDown className="h-3.5 w-3.5" aria-hidden="true" />}
          className="min-h-[44px] sm:min-h-[32px]"
        >
          {t('coverLetters.exportTxt')}
        </Button>
        <Button
          variant="primary"
          size="sm"
          loading={saveStatus === 'saving'}
          onClick={onSave}
          leftIcon={<Save className="h-3.5 w-3.5" aria-hidden="true" />}
          className="min-h-[44px] sm:min-h-[32px]"
        >
          {t('common.save')}
        </Button>
      </div>
    </div>
  );
}
