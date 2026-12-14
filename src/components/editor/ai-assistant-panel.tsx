import { Card, ErrorBanner, Skeleton } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile } from '@/types';
import { AiAutoAppliedCard, AiUndoToast } from './panels/ai-auto-applied-card';
import { AiControlsCard } from './panels/ai-controls-card';
import { AiReviewCard } from './panels/ai-review-card';
import { useAiAssistant } from './panels/use-ai-assistant';

export interface AIAssistantPanelProps {
  cvId: string;
  profile: CareerProfile;
  targetRole: string;
  targetCompany: string;
  jobAnalysisId: string | null;
  onEnsureSaved?: () => Promise<boolean>;
  onApplyProfilePatch: (nextProfile: CareerProfile) => void;
}

/**
 * Sidebar AI writing assistant panel with review and autopilot edit modes.
 */
export function AIAssistantPanel(props: AIAssistantPanelProps) {
  const { t } = useI18n();
  const state = useAiAssistant(props);

  return (
    <div className="space-y-4">
      <AiControlsCard
        profile={props.profile}
        aiApplyMode={state.aiApplyMode}
        savingMode={state.savingMode}
        selectedActionId={state.selectedActionId}
        targetKey={state.targetKey}
        customInput={state.customInput}
        loading={state.loading}
        hasResponse={Boolean(state.response)}
        onToggleApplyMode={(mode) => void state.handleToggleApplyMode(mode)}
        onActionChange={state.setSelectedActionId}
        onTargetChange={state.setTargetKey}
        onCustomInputChange={state.setCustomInput}
        onRunAssist={() => void state.runAssist()}
      />

      {state.error && (
        <ErrorBanner
          title={t('errors.generic')}
          message={state.error}
          onRetry={() => void state.runAssist()}
        />
      )}

      {state.loading && (
        <Card surface="tile" padding="md" className="space-y-3">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </Card>
      )}

      {!state.loading && !state.response && state.lastAutoApplied && (
        <AiAutoAppliedCard
          record={state.lastAutoApplied}
          onUndo={state.handleUndoAutoApplied}
        />
      )}

      {!state.loading && state.response && (
        <AiReviewCard
          response={state.response}
          originalSnapshot={state.originalSnapshot}
          activeSuggestionIdx={state.activeSuggestionIdx}
          editableDraft={state.editableDraft}
          onSelectSuggestion={state.handleSelectSuggestion}
          onEditableDraftChange={state.setEditableDraft}
          onReject={state.handleReject}
          onRegenerate={() => void state.runAssist()}
          onAccept={state.handleAccept}
        />
      )}

      {state.undoToastOpen && state.lastAutoApplied && (
        <AiUndoToast
          record={state.lastAutoApplied}
          onUndo={state.handleUndoAutoApplied}
          onDismiss={() => state.setUndoToastOpen(false)}
        />
      )}
    </div>
  );
}
