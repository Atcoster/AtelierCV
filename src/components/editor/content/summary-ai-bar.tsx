import * as React from 'react';
import { Check, Sparkles, X } from 'lucide-react';
import { Button, useToast } from '@/components/ui';
import { buildCoachProfileSnapshot } from '@/components/profile/smart-coach-utils';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile } from '@/types';

export interface SummaryAiBarProps {
  cvId?: string;
  profile: CareerProfile;
  onProfileChange: (nextProfile: CareerProfile) => void;
}

/**
 * Inline 1-click AI polish & headline suggestions bar inside the Summary editor section.
 */
export function SummaryAiBar({
  cvId,
  profile,
  onProfileChange,
}: SummaryAiBarProps) {
  const { locale, t } = useI18n();
  const { pushToast } = useToast();
  const [busyMode, setBusyMode] = React.useState<'summary' | 'headline' | null>(null);
  const [candidates, setCandidates] = React.useState<{
    kind: 'summary' | 'headline';
    items: string[];
  } | null>(null);

  const handleSuggestSummary = async () => {
    if (!cvId || busyMode) return;
    setBusyMode('summary');
    try {
      const res = await fetch(`/api/cvs/${cvId}/ai-assist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'improve_summary',
          section: 'summary',
          inputText: profile.summary,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        suggestions?: Array<{ text?: string }>;
      };
      if (!res.ok) throw new Error(data.error || t('editor.aiGenerateFailed'));
      const items = (data.suggestions ?? [])
        .map((s) => s.text?.trim() ?? '')
        .filter(Boolean)
        .slice(0, 2);
      if (items.length === 0) throw new Error(t('editor.aiGenerateFailed'));
      setCandidates({ kind: 'summary', items });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: t('errors.generic'),
        description: err instanceof Error ? err.message : t('editor.aiGenerateFailed'),
      });
    } finally {
      setBusyMode(null);
    }
  };

  const handleSuggestHeadline = async () => {
    if (busyMode) return;
    setBusyMode('headline');
    try {
      const res = await fetch('/api/profile/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'draft-summary',
          locale,
          existingSummary: profile.summary.slice(0, 1200),
          profileSnapshot: buildCoachProfileSnapshot(profile),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        suggestedHeadline?: string;
        suggestions?: string[];
      };
      if (!res.ok) throw new Error(data.error || t('errors.generic'));
      const items = [data.suggestedHeadline?.trim() ?? '', ...(data.suggestions ?? [])]
        .filter(Boolean)
        .slice(0, 2);
      if (items.length === 0) throw new Error(t('editor.aiGenerateFailed'));
      setCandidates({ kind: 'headline', items });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: t('errors.generic'),
        description: err instanceof Error ? err.message : t('errors.generic'),
      });
    } finally {
      setBusyMode(null);
    }
  };

  return (
    <div className="space-y-2 pt-1">
      <div className="flex flex-wrap items-center gap-1.5">
        {cvId && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            loading={busyMode === 'summary'}
            disabled={busyMode !== null && busyMode !== 'summary'}
            leftIcon={<Sparkles className="h-3.5 w-3.5 text-[var(--accent-fg)]" aria-hidden="true" />}
            onClick={() => void handleSuggestSummary()}
          >
            {t('editor.inlinePolishSummaryBtn')}
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          loading={busyMode === 'headline'}
          disabled={busyMode !== null && busyMode !== 'headline'}
          leftIcon={<Sparkles className="h-3.5 w-3.5 text-[var(--accent-fg)]" aria-hidden="true" />}
          onClick={() => void handleSuggestHeadline()}
        >
          {t('editor.inlineSuggestHeadlineBtn')}
        </Button>
      </div>

      {candidates && (
        <div className="rounded-lg border border-[var(--border-strong)] bg-[var(--bg-tray)] p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-semibold text-[var(--accent-fg)]">
              {candidates.kind === 'headline'
                ? t('editor.inlineHeadlinePickTitle')
                : t('editor.inlineSummaryPickTitle')}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t('editor.dismiss')}
              onClick={() => setCandidates(null)}
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </Button>
          </div>
          {candidates.items.map((text, idx) => (
            <div
              key={idx}
              className="flex items-start justify-between gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-2 text-[12px]"
            >
              <p className="text-[var(--ink-primary)] leading-snug flex-1 min-w-0">{text}</p>
              <Button
                type="button"
                variant="primary"
                size="sm"
                leftIcon={<Check className="h-3 w-3" aria-hidden="true" />}
                onClick={() => {
                  onProfileChange(
                    candidates.kind === 'headline'
                      ? { ...profile, headline: text.slice(0, 140) }
                      : { ...profile, summary: text },
                  );
                  setCandidates(null);
                }}
              >
                {t('editor.inlineApplyPickBtn')}
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
