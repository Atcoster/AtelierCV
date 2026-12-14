import { Badge, Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { JobAnalysis } from '@/types';

export interface RankedRequirementsCardProps {
  jobAnalysis: JobAnalysis;
}

export function RankedRequirementsCard({ jobAnalysis }: RankedRequirementsCardProps) {
  const { t } = useI18n();
  const payload = jobAnalysis.analysis;

  const localizeImportance = (importance: string) => {
    const normalized = importance.toLowerCase();
    if (normalized === 'must-have') return t('create.importanceMustHave');
    if (normalized === 'nice-to-have') return t('create.importanceNiceToHave');
    return importance;
  };

  return (
    <Card surface="tile" padding="md" className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">
            {t('create.rankedRequirementsTitle')}
          </h3>
          <p className="text-[12.5px] text-[var(--ink-secondary)]">
            {jobAnalysis.companyName
              ? t('create.roleAtCompany', {
                  role: jobAnalysis.jobTitle || t('create.targetRoleFallback'),
                  company: jobAnalysis.companyName,
                })
              : jobAnalysis.jobTitle || t('create.targetRoleFallback')}
          </p>
        </div>
        {payload.seniority && <Badge tone="accent">{payload.seniority}</Badge>}
      </div>

      {payload.requirements.length > 0 ? (
        <ul className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {payload.requirements.slice(0, 12).map((req, idx) => (
            <li
              key={`${req.label}-${idx}`}
              className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-3 py-2 text-[13px]"
            >
              <span className="font-medium text-[var(--ink-primary)] truncate">{req.label}</span>
              <div className="flex items-center gap-1.5 shrink-0">
                <Badge tone={req.importance === 'must-have' ? 'warning' : 'neutral'}>
                  {localizeImportance(req.importance)}
                </Badge>
                {req.matchedInProfile !== undefined && (
                  <Badge tone={req.matchedInProfile ? 'success' : 'neutral'}>
                    {req.matchedInProfile
                      ? t('create.matchedInProfile')
                      : t('create.skillGap')}
                  </Badge>
                )}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="space-y-2">
          {payload.mustHaveSkills.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {payload.mustHaveSkills.map((skill) => (
                <Badge key={skill} tone="accent">
                  {skill}
                </Badge>
              ))}
            </div>
          )}
          {payload.niceToHaveSkills.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {payload.niceToHaveSkills.map((skill) => (
                <Badge key={skill} tone="neutral">
                  {skill}
                </Badge>
              ))}
            </div>
          )}
        </div>
      )}

      {payload.tailoringStrategy && (
        <p className="rounded-lg bg-[var(--bg-tray)] px-3 py-2 text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
          <strong>{t('create.strategyLabel')}:</strong> {payload.tailoringStrategy}
        </p>
      )}
    </Card>
  );
}
