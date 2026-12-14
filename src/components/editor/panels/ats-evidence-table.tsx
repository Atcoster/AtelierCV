import { Badge, Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { EvidenceRow } from './ats-helpers';

export interface ATSEvidenceTableProps {
  rows: EvidenceRow[];
}

/**
 * Job requirement to CV evidence verification matrix table.
 */
export function ATSEvidenceTable({ rows }: ATSEvidenceTableProps) {
  const { t } = useI18n();

  if (rows.length === 0) return null;

  return (
    <Card surface="tile" padding="sm" className="space-y-2.5">
      <h4 className="text-[13px] font-semibold text-[var(--ink-primary)]">
        {t('checker.evidenceSectionTitle')}
      </h4>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse text-[12px]">
          <thead>
            <tr className="border-b border-[var(--border-hairline)] text-[var(--ink-muted)]">
              <th className="py-1.5 pr-2 font-medium">{t('checker.requirementHeader')}</th>
              <th className="py-1.5 font-medium text-right">{t('checker.evidenceHeader')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-hairline)]">
            {rows.map((row, idx) => (
              <tr key={idx}>
                <td className="py-2 pr-2 align-top text-[var(--ink-primary)] break-words [overflow-wrap:anywhere]">
                  <span className="block break-words">{row.label}</span>
                  {row.evidence && (
                    <span className="block text-[11px] text-[var(--ink-muted)] mt-0.5 break-words">
                      {row.evidence}
                    </span>
                  )}
                </td>
                <td className="py-2 align-top text-right whitespace-normal sm:whitespace-nowrap">
                  <Badge
                    className="whitespace-normal text-center leading-tight max-w-full"
                    tone={
                      row.status === 'verified'
                        ? 'success'
                        : row.status === 'partial'
                          ? 'warning'
                          : 'neutral'
                    }
                  >
                    {row.status === 'verified'
                      ? t('checker.statusVerified')
                      : row.status === 'partial'
                        ? t('checker.statusPartial')
                        : t('checker.statusUnconfirmed')}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}
