import { History, Sparkles } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import type { CVDocument } from '@/types';
import { AIAssistantPanel } from '../ai-assistant-panel';
import type { EditorSnapshotState, LeftSidebarTab } from '../types/editor-types';
import { VersionsSyncPanel } from '../versions-sync-panel';
import type { CVMetaState } from './types';

export interface EditorStudioAiPaneProps {
  cvId: string;
  present: EditorSnapshotState;
  cvMeta: CVMetaState;
  activeMode: 'ai' | 'versions';
  snapshotTrigger: number;
  onModeChange: (tab: LeftSidebarTab) => void;
  onUpdateSnapshot: (
    updater: (cur: EditorSnapshotState) => EditorSnapshotState,
  ) => void;
  onEnsureSaved: () => Promise<boolean>;
  onApplyRemoteCv: (remoteCv: CVDocument) => void;
}

/**
 * Combined AI Assistant + Version History sub-pane with a compact top pill switch.
 */
export function EditorStudioAiPane({
  cvId,
  present,
  cvMeta,
  activeMode,
  snapshotTrigger,
  onModeChange,
  onUpdateSnapshot,
  onEnsureSaved,
  onApplyRemoteCv,
}: EditorStudioAiPaneProps) {
  const { t } = useI18n();

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1">
        {(
          [
            { id: 'ai', label: t('editor.tabAssistant'), icon: <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> },
            { id: 'versions', label: t('editor.versions'), icon: <History className="h-3.5 w-3.5" aria-hidden="true" /> },
          ] as const
        ).map((item) => {
          const selected = activeMode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={selected}
              onClick={() => onModeChange(item.id)}
              className={cn(
                'inline-flex items-center justify-center gap-1.5 rounded-md h-8 text-[12px] font-medium transition-colors duration-150',
                selected
                  ? 'bg-[var(--bg-tile)] text-[var(--accent-fg)] shadow-[var(--shadow-tile)] border border-[var(--border-hairline)] font-semibold'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] border border-transparent',
              )}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {activeMode === 'ai' ? (
        <AIAssistantPanel
          cvId={cvId}
          profile={present.profileSnapshot}
          targetRole={present.targetRole}
          targetCompany={present.targetCompany}
          jobAnalysisId={cvMeta.jobAnalysisId}
          onEnsureSaved={onEnsureSaved}
          onApplyProfilePatch={(nextProfile) =>
            onUpdateSnapshot((cur) => ({ ...cur, profileSnapshot: nextProfile }))
          }
        />
      ) : (
        <VersionsSyncPanel
          cvId={cvId}
          snapshotTriggerCount={snapshotTrigger}
          onEnsureSaved={onEnsureSaved}
          onRestored={onApplyRemoteCv}
          onSynced={onApplyRemoteCv}
        />
      )}
    </div>
  );
}
