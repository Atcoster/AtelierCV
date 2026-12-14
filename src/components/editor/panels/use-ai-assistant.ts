import * as React from 'react';
import { useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { AIAssistResponse, CareerProfile } from '@/types';
import { AI_EDITOR_ACTIONS } from '../types';
import {
  applyAiSuggestionPatch,
  READ_ONLY_AI_ACTIONS,
  resolveAiTargetContext,
} from './ai-apply-helpers';
import { extractSuggestionText, requestAiAssist } from './ai-assist-api';
import { useAiApplyMode } from './use-ai-apply-mode';
import { useAiAutopilotUndo } from './use-ai-autopilot-undo';

export interface UseAiAssistantParams {
  cvId: string;
  profile: CareerProfile;
  targetRole: string;
  targetCompany: string;
  jobAnalysisId: string | null;
  onEnsureSaved?: () => Promise<boolean>;
  onApplyProfilePatch: (nextProfile: CareerProfile) => void;
}

/**
 * State and request orchestration hook for the CV AI assistant panel.
 */
export function useAiAssistant({
  cvId,
  profile,
  targetRole,
  targetCompany,
  jobAnalysisId,
  onEnsureSaved,
  onApplyProfilePatch,
}: UseAiAssistantParams) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const { aiApplyMode, savingMode, handleToggleApplyMode } = useAiApplyMode();
  const undoState = useAiAutopilotUndo();

  const [selectedActionId, setSelectedActionId] = React.useState<string>(
    AI_EDITOR_ACTIONS[0]!.id,
  );
  const [targetKey, setTargetKey] = React.useState<string>('summary');
  const [customInput, setCustomInput] = React.useState<string>('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [response, setResponse] = React.useState<AIAssistResponse | null>(null);
  const [originalSnapshot, setOriginalSnapshot] = React.useState<string>('');
  const [activeSuggestionIdx, setActiveSuggestionIdx] = React.useState(0);
  const [editableDraft, setEditableDraft] = React.useState<string>('');

  const latestProfileRef = React.useRef(profile);
  React.useEffect(() => {
    latestProfileRef.current = profile;
  }, [profile]);

  const selectedAction =
    AI_EDITOR_ACTIONS.find((a) => a.id === selectedActionId) ?? AI_EDITOR_ACTIONS[0]!;

  const runAssist = async () => {
    setError(null);
    const ctx = resolveAiTargetContext(targetKey, profile, customInput, selectedAction.defaultSection);
    const capturedTargetKey = targetKey;
    const capturedActionId = selectedAction.id;
    setOriginalSnapshot(ctx.text || t('editor.aiEmptySection'));
    setLoading(true);

    try {
      if (onEnsureSaved) await onEnsureSaved();
      const assistRes = await requestAiAssist(
        cvId,
        {
          action: capturedActionId,
          task: selectedAction.task,
          cvId,
          jobAnalysisId: jobAnalysisId ?? undefined,
          section: ctx.section,
          itemId: ctx.itemId,
          inputText: ctx.text,
          targetRole: targetRole || undefined,
          targetCompany: targetCompany || undefined,
        },
        t('editor.aiGenerateFailed'),
      );
      const first = assistRes.suggestions[0];
      const topText = extractSuggestionText(first);

      if (aiApplyMode === 'autopilot' && first && topText.trim() && !READ_ONLY_AI_ACTIONS.has(capturedActionId)) {
        const appliedResult = applyAiSuggestionPatch(
          topText.trim(),
          capturedTargetKey,
          capturedActionId,
          latestProfileRef,
          onApplyProfilePatch,
          t,
        );
        const modelLabel =
          assistRes.mode === 'llm' ? assistRes.modelUsed : t('editor.aiLocalEngine');
        setResponse(null);
        setEditableDraft('');

        if (appliedResult.applied) {
          undoState.recordAutoApplied({
            title: appliedResult.title,
            description: appliedResult.description,
            modelLabel,
            appliedText: topText.trim(),
            warnings: assistRes.warnings,
            evidenceUsed: first.evidenceUsed,
            revert: appliedResult.revert,
          });
        } else {
          pushToast({
            tone: 'info',
            title: appliedResult.title,
            description: appliedResult.description,
          });
        }
        return;
      }

      setResponse(assistRes);
      setActiveSuggestionIdx(0);
      setEditableDraft(topText);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('editor.aiReachFailed'));
    } finally {
      setLoading(false);
    }
  };

  const handleSelectSuggestion = (idx: number) => {
    setActiveSuggestionIdx(idx);
    const picked = response?.suggestions[idx];
    if (picked) setEditableDraft(extractSuggestionText(picked));
  };

  const handleAccept = () => {
    const cleanText = editableDraft.trim();
    if (!cleanText) return;
    const result = applyAiSuggestionPatch(
      cleanText,
      targetKey,
      selectedAction.id,
      latestProfileRef,
      onApplyProfilePatch,
      t,
    );
    pushToast({
      tone: result.applied ? 'success' : 'info',
      title: result.title,
      description: result.description,
    });
    setResponse(null);
    setEditableDraft('');
  };

  const handleReject = () => {
    setResponse(null);
    setEditableDraft('');
    pushToast({
      tone: 'info',
      title: t('editor.aiDiscardedTitle'),
      description: t('editor.aiDiscardedDesc'),
    });
  };

  return {
    aiApplyMode,
    savingMode,
    handleToggleApplyMode,
    selectedActionId,
    setSelectedActionId,
    targetKey,
    setTargetKey,
    customInput,
    setCustomInput,
    loading,
    error,
    response,
    originalSnapshot,
    activeSuggestionIdx,
    editableDraft,
    setEditableDraft,
    ...undoState,
    runAssist,
    handleSelectSuggestion,
    handleAccept,
    handleReject,
  };
}
