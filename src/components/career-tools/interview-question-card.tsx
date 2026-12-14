import * as React from 'react';
import { Award, Check, ChevronDown } from 'lucide-react';
import { Badge, Button, Card, useToast, type BadgeTone } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { InterviewQuestionItem, ToolsStudioContext } from './types';

const DIFFICULTY_TONE: Record<InterviewQuestionItem['difficulty'], BadgeTone> = {
  core: 'neutral',
  deep: 'info',
  trap: 'warning',
};

export interface InterviewQuestionCardProps {
  q: InterviewQuestionItem;
  categoryLabel: string;
  practiced: boolean;
  hideStar: boolean;
  context: ToolsStudioContext;
  onTogglePracticed: () => void;
}

export function InterviewQuestionCard({
  q,
  categoryLabel,
  practiced,
  hideStar,
  context,
  onTogglePracticed,
}: InterviewQuestionCardProps) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);

  const handleSaveAchievement = async () => {
    if (saving || saved) return;
    setSaving(true);
    try {
      const ok = await context.addKeyAchievement({
        title: q.question.slice(0, 120),
        description: [q.starOutline.action, q.starOutline.result].filter(Boolean).join(' '),
        metric: q.keyMetricsToMention[0],
      });
      if (ok) {
        setSaved(true);
        pushToast({ title: t('tools.interviewSavedAchievementToast'), tone: 'success' });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card surface="tile" padding="sm" className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone="accent">{categoryLabel}</Badge>
        <Badge tone={DIFFICULTY_TONE[q.difficulty]}>{q.difficulty}</Badge>
        <Badge tone="neutral">{t('tools.interviewGroundedIn')} {q.groundedInRole}</Badge>
        <label className="ml-auto inline-flex items-center gap-1.5 min-h-[44px] sm:min-h-[32px] px-1.5 rounded-lg text-[12.5px] font-medium text-[var(--ink-secondary)] cursor-pointer select-none">
          <input type="checkbox" checked={practiced} onChange={onTogglePracticed} className="h-4 w-4 accent-[var(--accent)] rounded cursor-pointer" />
          <span>{t('tools.interviewMarkPracticed')}</span>
        </label>
      </div>
      <h3 className="text-[14.5px] font-semibold text-[var(--ink-primary)] select-text">{q.question}</h3>
      <p className="text-[12.5px] text-[var(--ink-secondary)]">{q.whyAsked}</p>
      {!hideStar && (
        <details open className="group rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)]">
          <summary className="flex items-center justify-between gap-2 px-3 py-1.5 min-h-[44px] sm:min-h-[32px] text-[12px] font-semibold text-[var(--ink-primary)] cursor-pointer select-none list-none">
            <span>STAR</span>
            <ChevronDown className="h-3.5 w-3.5 text-[var(--ink-muted)] transition-transform duration-150 group-open:rotate-180" aria-hidden="true" />
          </summary>
          <div className="space-y-2 px-3 pb-2.5 pt-2 text-[12.5px] border-t border-[var(--border-hairline)]">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div><strong className="text-[var(--ink-primary)]">{t('tools.starSituation')} </strong><span className="text-[var(--ink-secondary)]">{q.starOutline.situation}</span></div>
              <div><strong className="text-[var(--ink-primary)]">{t('tools.starTask')} </strong><span className="text-[var(--ink-secondary)]">{q.starOutline.task}</span></div>
              <div><strong className="text-[var(--ink-primary)]">{t('tools.starAction')} </strong><span className="text-[var(--ink-secondary)]">{q.starOutline.action}</span></div>
              <div><strong className="text-[var(--ink-primary)]">{t('tools.starResult')} </strong><span className="text-[var(--ink-secondary)]">{q.starOutline.result}</span></div>
            </div>
            {context.profile && (
              <div className="flex justify-end">
                <Button
                  type="button"
                  variant={saved ? 'secondary' : 'outline'}
                  size="sm"
                  loading={saving}
                  disabled={saving || saved}
                  onClick={() => void handleSaveAchievement()}
                  leftIcon={saved ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <Award className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  {saved ? t('tools.interviewSavedAchievementToast') : t('tools.interviewSaveAchievement')}
                </Button>
              </div>
            )}
          </div>
        </details>
      )}
      {q.keyMetricsToMention.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 text-[11.5px]">
          <span className="text-[var(--ink-muted)] font-medium">{t('tools.interviewMetricsHint')}</span>
          {q.keyMetricsToMention.map((metric, idx) => <Badge key={idx} tone="neutral">{metric}</Badge>)}
        </div>
      )}
    </Card>
  );
}

export function InterviewTipsGrid({
  questionsToAsk,
  gapDefenseTips,
}: {
  questionsToAsk?: string[];
  gapDefenseTips?: string[];
}) {
  const { t } = useI18n();
  if (!questionsToAsk?.length && !gapDefenseTips?.length) return null;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
      {Boolean(questionsToAsk?.length) && (
        <Card surface="tray" padding="sm" className="space-y-1.5">
          <h3 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">{t('tools.interviewAskTitle')}</h3>
          <ul className="list-disc pl-4 space-y-1 text-[12.5px] text-[var(--ink-secondary)]">
            {questionsToAsk?.map((item, i) => <li key={i}>{item}</li>)}
          </ul>
        </Card>
      )}
      {Boolean(gapDefenseTips?.length) && (
        <Card surface="tray" padding="sm" className="space-y-1.5">
          <h3 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">{t('tools.interviewGapDefenseTitle')}</h3>
          <ul className="list-disc pl-4 space-y-1 text-[12.5px] text-[var(--ink-secondary)]">
            {gapDefenseTips?.map((tip, i) => <li key={i}>{tip}</li>)}
          </ul>
        </Card>
      )}
    </div>
  );
}
