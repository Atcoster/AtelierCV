import { useNavigate } from 'react-router';
import {
  Briefcase,
  Camera,
  Copy,
  Languages,
  Minimize2,
  RotateCcw,
} from 'lucide-react';
import type { ActionMenuItem } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { MobileEditorPane, SaveStatus } from './types';
import { MobilePaneSwitcher } from './toolbar/mobile-pane-switcher';
import { ToolbarActions } from './toolbar/toolbar-actions';
import { ToolbarTitleSection } from './toolbar/toolbar-title-section';

export interface EditorToolbarProps {
  cvId: string;
  title: string;
  targetRole: string;
  targetCompany: string;
  saveStatus: SaveStatus;
  canUndo: boolean;
  canRedo: boolean;
  duplicating?: boolean;
  isTightened?: boolean;
  mobilePane: MobileEditorPane;
  onMobilePaneChange: (pane: MobileEditorPane) => void;
  onTitleChange: (nextTitle: string) => void;
  onUndo: () => void;
  onRedo: () => void;
  onOpenSaveSnapshot: () => void;
  onFitOnePage: () => void;
  onResetDensity?: () => void;
  onOpenSwitchTemplate: () => void;
  onOpenTranslateModal: () => void;
  onDuplicate: () => void;
  onOpenExport: () => void;
}

/**
 * Single-row studio toolbar for title, save state, undo/redo, template, overflow actions, and export.
 */
export function EditorToolbar({
  cvId,
  title,
  targetRole,
  targetCompany,
  saveStatus,
  canUndo,
  canRedo,
  duplicating = false,
  isTightened = false,
  mobilePane,
  onMobilePaneChange,
  onTitleChange,
  onUndo,
  onRedo,
  onOpenSaveSnapshot,
  onFitOnePage,
  onResetDensity,
  onOpenSwitchTemplate,
  onOpenTranslateModal,
  onDuplicate,
  onOpenExport,
}: EditorToolbarProps) {
  const navigate = useNavigate();
  const { t } = useI18n();

  const overflowItems: ActionMenuItem[] = [
    {
      id: 'career-tools',
      label: t('editor.openCareerToolsMenu'),
      icon: <Briefcase className="h-3.5 w-3.5" />,
      onSelect: () => navigate(`/tools?tab=quality-check&cvId=${encodeURIComponent(cvId)}`),
    },
    {
      id: 'fit-one-page',
      label: t('editor.fitOnePage'),
      icon: <Minimize2 className="h-3.5 w-3.5" />,
      onSelect: onFitOnePage,
    },
    ...(isTightened && onResetDensity
      ? [
          {
            id: 'reset-density',
            label: t('editor.resetDensity'),
            icon: <RotateCcw className="h-3.5 w-3.5" />,
            onSelect: onResetDensity,
          },
        ]
      : []),
    {
      id: 'translate',
      label: t('editor.translateMenuAction'),
      icon: <Languages className="h-3.5 w-3.5" />,
      onSelect: onOpenTranslateModal,
    },
    {
      id: 'snapshot',
      label: t('editor.snapshotButton'),
      icon: <Camera className="h-3.5 w-3.5" />,
      dividerBefore: true,
      onSelect: onOpenSaveSnapshot,
    },
    {
      id: 'duplicate',
      label: t('editor.duplicateButton'),
      icon: <Copy className="h-3.5 w-3.5" />,
      disabled: duplicating,
      onSelect: onDuplicate,
    },
  ];

  return (
    <header className="no-print shrink-0 border-b border-[var(--border-hairline)] bg-[var(--bg-tray)] pt-[env(safe-area-inset-top)]">
      <div className="flex items-center justify-between gap-2 px-3 sm:px-4 min-h-[48px] py-1.5">
        <ToolbarTitleSection
          title={title}
          targetRole={targetRole}
          targetCompany={targetCompany}
          saveStatus={saveStatus}
          onTitleChange={onTitleChange}
        />
        <ToolbarActions
          canUndo={canUndo}
          canRedo={canRedo}
          overflowItems={overflowItems}
          onUndo={onUndo}
          onRedo={onRedo}
          onOpenSwitchTemplate={onOpenSwitchTemplate}
          onOpenExport={onOpenExport}
        />
      </div>

      <MobilePaneSwitcher
        mobilePane={mobilePane}
        canUndo={canUndo}
        canRedo={canRedo}
        onMobilePaneChange={onMobilePaneChange}
        onUndo={onUndo}
        onRedo={onRedo}
        onOpenSwitchTemplate={onOpenSwitchTemplate}
      />
    </header>
  );
}
