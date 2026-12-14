import * as React from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, Plus, XCircle } from 'lucide-react';
import { Badge, Button, Card, type BadgeTone } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { normalizeSkillCanonical } from '@/lib/profile-match-keys';
import { buildSkillsGapMarkdown, downloadMarkdown } from './markdown-export';
import { ResultHeaderBar, ScoreBar, StatPill } from './tool-metrics-primitives';
import type { SkillsGapEvidenceItem, SkillsGapResult } from './types';

export type GapStatus = 'verified' | 'partial' | 'missing';

export interface GapColumnData {
  status: GapStatus;
  title: string;
  empty: string;
  tone: BadgeTone;
  items: SkillsGapEvidenceItem[];
}

const STATUS_ICON: Record<GapStatus, React.ReactNode> = {
  verified: <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[var(--semantic-success)] mt-0.5" aria-hidden="true" />,
  partial: <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[var(--semantic-warning)] mt-0.5" aria-hidden="true" />,
  missing: <XCircle className="h-3.5 w-3.5 shrink-0 text-[var(--semantic-danger)] mt-0.5" aria-hidden="true" />,
};

export function SkillsGapEvidenceGrid({
  columns,
  existingSkillKeys,
  canMutate,
  addingSkill,
  onAddSkill,
}: {
  columns: GapColumnData[];
  existingSkillKeys: Set<string>;
  canMutate: boolean;
  addingSkill: string | null;
  onAddSkill: (skill: string) => void;
}) {
  const { t } = useI18n();

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
      {columns.map((col) => (
        <Card key={col.status} surface="tile" padding="sm" className="space-y-2 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">{col.title}</h3>
            <Badge tone={col.tone} className="tabular-nums">{col.items.length}</Badge>
          </div>
          {col.status === 'missing' && col.items.length > 0 && (
            <p className="text-[11.5px] text-[var(--ink-muted)]">{t('tools.skillHonestyHint')}</p>
          )}
          {col.items.length === 0 ? (
            <p className="text-[12.5px] text-[var(--ink-muted)]">{col.empty}</p>
          ) : (
            <ul className="space-y-1.5">
              {col.items.map((item) => {
                const showAdd = col.status !== 'verified' && !existingSkillKeys.has(normalizeSkillCanonical(item.skill).key);
                return (
                  <li key={`${col.status}-${item.skill}`} className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2 space-y-1">
                    <div className="flex items-start justify-between gap-1.5">
                      <span className="inline-flex items-start gap-1.5 text-[12.5px] font-medium text-[var(--ink-primary)] min-w-0">
                        {STATUS_ICON[col.status]}
                        <span className="break-words">{item.skill}</span>
                      </span>
                      <Badge tone={item.tier === 'must-have' ? 'accent' : 'neutral'} className="shrink-0">
                        {item.tier === 'must-have' ? t('create.importanceMustHave') : t('create.importanceNiceToHave')}
                      </Badge>
                    </div>
                    {item.evidenceSource && (
                      <p className="text-[11.5px] text-[var(--ink-muted)]">{t('tools.gapEvidencePrefix')} {item.evidenceSource}</p>
                    )}
                    {showAdd && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={!canMutate || Boolean(addingSkill)}
                        loading={addingSkill === item.skill}
                        onClick={() => onAddSkill(item.skill)}
                        leftIcon={<Plus className="h-3 w-3" aria-hidden="true" />}
                      >
                        {col.status === 'partial' ? t('tools.addSkillBtn') : t('tools.addSkillHonestBtn')}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      ))}
    </div>
  );
}

export function SkillsGapScoreSummaryCard({
  result,
  canMutate,
  missingPartialCount,
  addingAll,
  onAddAllPartial,
  onTailorCv,
}: {
  result: SkillsGapResult;
  canMutate: boolean;
  missingPartialCount: number;
  addingAll: boolean;
  onAddAllPartial: () => void;
  onTailorCv: () => void;
}) {
  const { t } = useI18n();
  return (
    <Card surface="tray" padding="sm" className="space-y-2.5">
      <ResultHeaderBar
        modeLabel={t('tools.gapCoverageBadge', { pct: result.coveragePercent })}
        modeTone={result.weightedScore >= 75 ? 'success' : 'accent'}
        onExportMarkdown={() => downloadMarkdown(buildSkillsGapMarkdown(result), result.targetRole || 'skills-gap', 'skills-gap')}
        extraActions={
          <div className="inline-flex flex-wrap items-center gap-1.5">
            {canMutate && missingPartialCount > 0 && (
              <Button type="button" variant="primary" size="sm" loading={addingAll} disabled={addingAll} onClick={onAddAllPartial} leftIcon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}>
                {t('tools.gapAddAllPartial', { count: missingPartialCount })}
              </Button>
            )}
            <Button type="button" variant="outline" size="sm" onClick={onTailorCv} rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}>
              {t('tools.gapTailorCvBtn')}
            </Button>
          </div>
        }
      />
      <ScoreBar label={`${result.targetRole || t('tools.gapTargetFallback')} · ${t('tools.gapWeightedFit')}`} score={result.weightedScore} tone={result.weightedScore >= 75 ? 'success' : result.weightedScore >= 50 ? 'warning' : 'danger'} />
      <div className="flex flex-wrap items-center gap-2">
        <StatPill label={t('tools.gapMustHave')} value={`${result.mustHaveStats.verified}/${result.mustHaveStats.total}`} tone={result.mustHaveStats.missing === 0 ? 'success' : 'accent'} />
        <StatPill label={t('tools.gapNiceToHave')} value={`${result.niceToHaveStats.verified}/${result.niceToHaveStats.total}`} tone="neutral" />
      </div>
    </Card>
  );
}
