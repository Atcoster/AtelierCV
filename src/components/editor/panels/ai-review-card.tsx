import { AlertTriangle, Check, RefreshCw, ShieldCheck, X } from 'lucide-react';
import { Badge, Button, Card, Textarea } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { AIAssistResponse } from '@/types';

export interface AiReviewCardProps {
  response: AIAssistResponse;
  originalSnapshot: string;
  activeSuggestionIdx: number;
  editableDraft: string;
  onSelectSuggestion: (idx: number) => void;
  onEditableDraftChange: (val: string) => void;
  onReject: () => void;
  onRegenerate: () => void;
  onAccept: () => void;
}

/**
 * Review comparison card showing original passage, AI alternatives, editable draft, and actions.
 */
export function AiReviewCard({
  response,
  originalSnapshot,
  activeSuggestionIdx,
  editableDraft,
  onSelectSuggestion,
  onEditableDraftChange,
  onReject,
  onRegenerate,
  onAccept,
}: AiReviewCardProps) {
  const { t } = useI18n();
  const activeSuggestion = response.suggestions[activeSuggestionIdx];

  return (
    <div className="space-y-3 @container">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge tone="neutral">
          {response.mode === 'llm' ? response.modelUsed : t('editor.aiLocalEngine')}
        </Badge>
        {response.suggestions.length > 1 && (
          <div className="flex items-center gap-1">
            {response.suggestions.map((sug, idx) => (
              <button
                key={sug.id}
                type="button"
                onClick={() => onSelectSuggestion(idx)}
                className={
                  idx === activeSuggestionIdx
                    ? 'rounded-md bg-[var(--accent)] px-2 py-1 text-[11px] font-semibold text-white'
                    : 'rounded-md border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-2 py-1 text-[11px] font-medium text-[var(--ink-secondary)]'
                }
              >
                {t('editor.aiOptionLabel')} {idx + 1}
              </button>
            ))}
          </div>
        )}
      </div>

      {response.warnings.length > 0 && (
        <div className="rounded-lg border border-[var(--semantic-warning)]/35 bg-[var(--semantic-warning-bg)] p-3 text-[12px] text-[var(--ink-primary)] space-y-1">
          <div className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle className="h-3.5 w-3.5 text-[var(--semantic-warning)]" aria-hidden="true" />
            <span>{t('editor.aiVerificationNote')}</span>
          </div>
          {response.warnings.map((w, i) => (
            <p key={i}>{w}</p>
          ))}
        </div>
      )}

      <Card surface="tile" padding="sm" className="space-y-3">
        <div>
          <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
            {t('editor.aiOriginalHeading')}
          </span>
          <p className="mt-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2.5 text-[12.5px] leading-relaxed text-[var(--ink-secondary)] whitespace-pre-wrap">
            {originalSnapshot}
          </p>
        </div>

        {activeSuggestion && (
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--accent-fg)]">
                {t('editor.aiSuggestionHeading')} ({activeSuggestion.label})
              </span>
            </div>
            <p className="mt-1 rounded-lg border border-[var(--accent)]/25 bg-[var(--accent-tint)]/60 p-2.5 text-[12.5px] leading-relaxed text-[var(--ink-primary)] whitespace-pre-wrap">
              {activeSuggestion.bullets && activeSuggestion.bullets.length > 0
                ? activeSuggestion.bullets.join('\n')
                : activeSuggestion.text}
            </p>

            {activeSuggestion.rationale && (
              <p className="mt-1.5 text-[12px] text-[var(--ink-secondary)]">
                <strong>{t('editor.aiWhyLabel')}</strong> {activeSuggestion.rationale}
              </p>
            )}

            {activeSuggestion.evidenceUsed.length > 0 && (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--semantic-success)]" aria-hidden="true" />
                {activeSuggestion.evidenceUsed.map((ev, i) => (
                  <Badge key={i} tone="success">
                    {ev}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        )}

        <div>
          <Textarea
            label={t('editor.aiEditableFinalLabel')}
            rows={4}
            value={editableDraft}
            onChange={(e) => onEditableDraftChange(e.target.value)}
            hint={t('editor.aiEditableFinalHint')}
          />
        </div>

        <div className="grid grid-cols-1 @[300px]:grid-cols-3 gap-2 pt-1">
          <Button
            variant="outline"
            size="sm"
            onClick={onReject}
            leftIcon={<X className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('editor.aiRejectBtn')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={onRegenerate}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('editor.aiRegenerateBtn')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={onAccept}
            disabled={!editableDraft.trim()}
            leftIcon={<Check className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('editor.aiAcceptBtn')}
          </Button>
        </div>
      </Card>
    </div>
  );
}
