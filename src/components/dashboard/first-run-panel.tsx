import { Link, useNavigate } from 'react-router';
import { ArrowRight, FileUp, LayoutTemplate, PenLine, UserCheck } from 'lucide-react';
import { Button, Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export interface FirstRunPanelProps {
  hasSavedProfile?: boolean;
}

/**
 * Clean 0-CV first-run screen showing the 3-step studio flow and clear starting paths.
 */
export function FirstRunPanel({ hasSavedProfile = false }: FirstRunPanelProps) {
  const navigate = useNavigate();
  const { t } = useI18n();

  const steps = [
    { num: '01', label: t('dashboard.step1Label') },
    { num: '02', label: t('dashboard.step2Label') },
    { num: '03', label: t('dashboard.step3Label') },
  ];

  return (
    <Card surface="tile" padding="lg" className="max-w-2xl mx-auto space-y-5 text-center">
      <div className="space-y-2">
        <div className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-3 py-1.5 text-[12px] font-medium text-[var(--ink-secondary)]">
          {steps.map((step, idx) => (
            <span key={step.num} className="inline-flex items-center gap-1.5">
              {idx > 0 && <ArrowRight className="h-3 w-3 text-[var(--ink-muted)]" aria-hidden="true" />}
              <span className="font-mono text-[var(--accent-fg)]">{step.num}</span>
              <span>{step.label}</span>
            </span>
          ))}
        </div>

        <h2 className="font-display text-[22px] sm:text-[26px] font-semibold tracking-tight text-[var(--ink-primary)]">
          {t('dashboard.firstRunTitle')}
        </h2>
        <p className="text-[14px] leading-relaxed text-[var(--ink-secondary)]">
          {t('dashboard.firstRunDesc')}
        </p>
      </div>

      {hasSavedProfile && (
        <div className="flex justify-center">
          <Button
            variant="primary"
            size="lg"
            onClick={() => navigate('/create?source=existing')}
            leftIcon={<UserCheck className="h-4 w-4" aria-hidden="true" />}
          >
            {t('dashboard.firstRunUseProfileCta')}
          </Button>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
        <Button
          variant={hasSavedProfile ? 'outline' : 'primary'}
          size="lg"
          onClick={() => navigate('/create?source=upload')}
          leftIcon={<FileUp className="h-4 w-4" aria-hidden="true" />}
        >
          {t('dashboard.firstRunUploadCta')}
        </Button>
        <Button
          variant="outline"
          size="lg"
          onClick={() => navigate('/create?source=scratch')}
          leftIcon={<PenLine className="h-4 w-4" aria-hidden="true" />}
        >
          {t('dashboard.quickStartScratch')}
        </Button>
      </div>

      <div>
        <Link
          to="/templates"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:underline"
        >
          <LayoutTemplate className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t('dashboard.browseTemplatesLink')}</span>
        </Link>
      </div>
    </Card>
  );
}
