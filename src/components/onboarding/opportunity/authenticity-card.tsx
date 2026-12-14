import { AlertTriangle, CheckCircle2, ShieldCheck } from 'lucide-react';
import { Badge, Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { AuthenticityAssessment } from '@/types';

export interface AuthenticityCardProps {
  authenticity: AuthenticityAssessment;
}

export function AuthenticityCard({ authenticity }: AuthenticityCardProps) {
  const { t } = useI18n();

  return (
    <Card surface="tile" padding="md" className="space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-[var(--accent-fg)] shrink-0" aria-hidden="true" />
          <h3 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">
            {t('create.authenticityTitle')}
          </h3>
        </div>
        <div className="flex items-center gap-2">
          <span className="tabular-nums text-[13px] font-semibold text-[var(--ink-primary)]">
            {t('create.authenticityScore', { score: authenticity.score })}
          </span>
          <Badge
            tone={
              authenticity.riskLevel === 'low'
                ? 'success'
                : authenticity.riskLevel === 'moderate'
                  ? 'warning'
                  : 'danger'
            }
          >
            {authenticity.riskLevel === 'low'
              ? t('create.authenticityRiskLow')
              : authenticity.riskLevel === 'moderate'
                ? t('create.authenticityRiskModerate')
                : t('create.authenticityRiskElevated')}
          </Badge>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3 space-y-2">
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--semantic-success)]">
            {t('create.authenticityGreenFlags')}
          </p>
          {authenticity.greenFlags.length > 0 ? (
            <ul className="space-y-1.5 text-[12.5px] text-[var(--ink-secondary)]">
              {authenticity.greenFlags.map((flag, i) => (
                <li key={`${flag}-${i}`} className="flex items-start gap-2">
                  <CheckCircle2
                    className="h-3.5 w-3.5 text-[var(--semantic-success)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{flag}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[12px] text-[var(--ink-muted)]">
              {t('create.authenticityNoGreenFlags')}
            </p>
          )}
        </div>

        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3 space-y-2">
          <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-[var(--semantic-warning)]">
            {t('create.authenticityRedFlags')}
          </p>
          {authenticity.redFlags.length > 0 ? (
            <ul className="space-y-1.5 text-[12.5px] text-[var(--ink-secondary)]">
              {authenticity.redFlags.map((flag, i) => (
                <li key={`${flag}-${i}`} className="flex items-start gap-2">
                  <AlertTriangle
                    className="h-3.5 w-3.5 text-[var(--semantic-warning)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <span>{flag}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-[12px] text-[var(--ink-muted)]">
              {t('create.authenticityNoRedFlags')}
            </p>
          )}
        </div>
      </div>

      <p className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-3 py-2 text-[12px] text-[var(--ink-muted)]">
        <strong className="text-[var(--ink-secondary)]">
          {t('create.authenticityDisclaimerLabel')}:
        </strong>{' '}
        {authenticity.disclaimer}
      </p>
    </Card>
  );
}
