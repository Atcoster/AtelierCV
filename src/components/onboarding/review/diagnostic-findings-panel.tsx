import * as React from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Info,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { Badge, Button, Card, Select } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import type { DiagnosticSeverity, ProfileDiagnostic } from '@/types';

const SEVERITY_CONFIG: Record<
  DiagnosticSeverity,
  {
    tone: 'danger' | 'warning' | 'info' | 'success';
    labelKey: string;
    icon: React.ReactNode;
  }
> = {
  error: {
    tone: 'danger',
    labelKey: 'create.severityError',
    icon: <AlertCircle className="h-4 w-4 text-[var(--semantic-danger)] shrink-0" aria-hidden="true" />,
  },
  warning: {
    tone: 'warning',
    labelKey: 'create.severityWarning',
    icon: <AlertTriangle className="h-4 w-4 text-[var(--semantic-warning)] shrink-0" aria-hidden="true" />,
  },
  info: {
    tone: 'info',
    labelKey: 'create.severityInfo',
    icon: <Info className="h-4 w-4 text-[var(--semantic-info)] shrink-0" aria-hidden="true" />,
  },
  success: {
    tone: 'success',
    labelKey: 'create.severitySuccess',
    icon: <CheckCircle2 className="h-4 w-4 text-[var(--semantic-success)] shrink-0" aria-hidden="true" />,
  },
};

export interface DiagnosticFindingsPanelProps {
  diagnostics: ProfileDiagnostic[];
  resolvedIds: Record<string, boolean>;
  severityFilter: 'all' | DiagnosticSeverity;
  saving: boolean;
  onSeverityFilterChange: (next: 'all' | DiagnosticSeverity) => void;
  onToggleResolved: (id: string) => void;
  onJumpToSection: (section: string) => void;
  onSaveAndContinue: () => void;
}

export function DiagnosticFindingsPanel({
  diagnostics,
  resolvedIds,
  severityFilter,
  saving,
  onSeverityFilterChange,
  onToggleResolved,
  onJumpToSection,
  onSaveAndContinue,
}: DiagnosticFindingsPanelProps) {
  const { t } = useI18n();
  const visibleDiagnostics = diagnostics.filter((d) =>
    severityFilter === 'all' ? true : d.severity === severityFilter,
  );
  const unresolvedCount = diagnostics.filter(
    (d) => d.severity !== 'success' && !resolvedIds[d.id],
  ).length;

  return (
    <aside className="lg:sticky lg:top-6 space-y-4">
      <Card surface="tray" padding="md" className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[var(--accent-fg)]" aria-hidden="true" />
              <h4 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">
                {t('create.diagnosticReviewTitle')}
              </h4>
            </div>
            <p className="mt-0.5 text-[12.5px] text-[var(--ink-secondary)]">
              {t('create.diagnosticReviewDesc')}
            </p>
          </div>
          <Badge tone={unresolvedCount > 0 ? 'warning' : 'success'} className="tabular-nums">
            {t('create.openCount', { count: unresolvedCount })}
          </Badge>
        </div>

        <Select
          label={t('create.filterFindingsLabel')}
          value={severityFilter}
          onChange={(e) => onSeverityFilterChange(e.target.value as 'all' | DiagnosticSeverity)}
          options={[
            { value: 'all', label: t('create.filterAllFindings', { count: diagnostics.length }) },
            { value: 'error', label: t('create.filterErrors') },
            { value: 'warning', label: t('create.filterWarnings') },
            { value: 'info', label: t('create.filterInfo') },
            { value: 'success', label: t('create.filterSuccess') },
          ]}
        />

        {visibleDiagnostics.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-4 text-center space-y-1.5">
            <Sparkles className="mx-auto h-5 w-5 text-[var(--accent-fg)]" aria-hidden="true" />
            <p className="text-[13px] font-semibold text-[var(--ink-primary)]">
              {t('create.noIssuesTitle')}
            </p>
            <p className="text-[12px] text-[var(--ink-muted)]">{t('create.noIssuesDesc')}</p>
          </div>
        ) : (
          <ul className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
            {visibleDiagnostics.map((item: ProfileDiagnostic) => {
              const cfg = SEVERITY_CONFIG[item.severity];
              const isResolved = Boolean(resolvedIds[item.id]);
              return (
                <li
                  key={item.id}
                  className={cn(
                    'rounded-xl border bg-[var(--bg-tile)] p-3.5 space-y-2',
                    isResolved
                      ? 'border-[var(--border-hairline)] opacity-70'
                      : 'border-[var(--border-strong)]',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-start gap-2 min-w-0">
                      <span className="mt-0.5">{cfg.icon}</span>
                      <div className="min-w-0">
                        <p className="text-[13px] font-semibold text-[var(--ink-primary)]">
                          {item.title}
                        </p>
                        <p className="text-[11px] uppercase tracking-[0.06em] text-[var(--ink-muted)]">
                          {item.section} &middot; {item.category}
                        </p>
                      </div>
                    </div>
                    <Badge tone={isResolved ? 'success' : cfg.tone}>
                      {isResolved ? t('create.badgeChecked') : t(cfg.labelKey)}
                    </Badge>
                  </div>

                  <p className="text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
                    {item.message}
                  </p>

                  {item.suggestion && (
                    <p className="rounded-lg bg-[var(--bg-tray)] px-2.5 py-1.5 text-[12px] text-[var(--ink-secondary)]">
                      <strong>{t('create.tipLabel')}:</strong> {item.suggestion}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onJumpToSection(item.section)}
                      className="text-[12px] font-medium text-[var(--accent-fg)] hover:underline min-h-[44px] sm:min-h-[32px]"
                    >
                      {t('create.jumpToSection', { section: item.section })}
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleResolved(item.id)}
                      className="text-[12px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] min-h-[44px] sm:min-h-[32px]"
                    >
                      {isResolved ? t('create.reopenDiagnostic') : t('create.markVerified')}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        <div className="pt-2 border-t border-[var(--border-hairline)]">
          <Button
            variant="primary"
            className="w-full"
            loading={saving}
            onClick={onSaveAndContinue}
            rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
          >
            {t('common.save')} &amp; {t('common.continue')}
          </Button>
        </div>
      </Card>
    </aside>
  );
}
