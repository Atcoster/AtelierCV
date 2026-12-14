import { Badge, Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { ATSReport } from '@/types';

export interface ATSMetricsCardProps {
  metrics: NonNullable<ATSReport['contentMetrics']>;
}

/**
 * 27-point content metrics grid plus clichés, repeated words, and weak verbs breakdown.
 */
export function ATSMetricsCard({ metrics }: ATSMetricsCardProps) {
  const { t } = useI18n();

  const metricTiles = [
    {
      label: t('checker.quantifiedPercent'),
      value: `${Math.round(metrics.quantifiedBulletPercent)}%`,
    },
    {
      label: t('checker.wordCount'),
      value: metrics.wordCount,
    },
    {
      label: t('checker.avgBulletWords'),
      value: metrics.avgBulletWords.toFixed(1),
    },
    {
      label: t('checker.bulletCount'),
      value: metrics.bulletCount,
    },
  ];

  const totalSignals =
    metrics.clichesFound.length +
    metrics.repeatedWords.length +
    metrics.weakVerbsFound.length;

  return (
    <Card surface="tile" padding="sm" className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-[13px] font-semibold text-[var(--ink-primary)]">
          {t('checker.metricsTitle')}
        </h4>
        {metrics.readabilityLabel && (
          <Badge tone="accent">{metrics.readabilityLabel}</Badge>
        )}
      </div>

      <div className="grid grid-cols-2 gap-1.5 tabular-nums">
        {metricTiles.map((tile) => (
          <div
            key={tile.label}
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2"
          >
            <span className="block truncate text-[11px] text-[var(--ink-muted)]">
              {tile.label}
            </span>
            <strong className="text-[14px] font-semibold text-[var(--ink-primary)]">
              {tile.value}
            </strong>
          </div>
        ))}
      </div>

      <details className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-2.5 py-2">
        <summary className="cursor-pointer select-none flex items-center justify-between gap-2 text-[12px] font-medium text-[var(--ink-primary)]">
          <span>{t('checker.writingSignalsSummary', { count: totalSignals })}</span>
          <Badge tone={totalSignals === 0 ? 'success' : 'warning'} className="tabular-nums">
            {totalSignals}
          </Badge>
        </summary>

        <div className="mt-2 space-y-2 pt-2 border-t border-[var(--border-hairline)]">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
              {t('checker.clichesFound')} ({metrics.clichesFound.length})
            </p>
            {metrics.clichesFound.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {metrics.clichesFound.map((c) => (
                  <Badge key={c} tone="warning">
                    {c}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-[12px] text-[var(--semantic-success)]">
                {t('checker.noCliches')}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
              {t('checker.repeatedWords')} ({metrics.repeatedWords.length})
            </p>
            {metrics.repeatedWords.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {metrics.repeatedWords.map((item) => (
                  <Badge key={item.word} tone="warning" className="tabular-nums">
                    {item.word} &times;{item.count}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-[12px] text-[var(--semantic-success)]">
                {t('checker.noRepeatedWords')}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
              {t('checker.weakVerbs')} ({metrics.weakVerbsFound.length})
            </p>
            {metrics.weakVerbsFound.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {metrics.weakVerbsFound.map((verb) => (
                  <Badge key={verb} tone="danger">
                    {verb}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-[12px] text-[var(--semantic-success)]">
                {t('checker.noWeakVerbs')}
              </p>
            )}
          </div>
        </div>
      </details>
    </Card>
  );
}
