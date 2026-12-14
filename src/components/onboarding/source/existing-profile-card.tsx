import { ArrowRight, CheckCircle2, RotateCw, UserCheck } from 'lucide-react';
import { Badge, Button, Card, EmptyState, ErrorBanner, Skeleton } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile } from '@/types';
import { hasSubstantialProfileData } from '../types';
import type { ExistingProfileRecord } from './import-file-helpers';

export interface ExistingProfileCardProps {
  loading: boolean;
  error: string | null;
  record: ExistingProfileRecord | null;
  onRefresh: () => void;
  onSwitchToUpload: () => void;
  onOpenScratchWizard: () => void;
  onEditSectionsFirst: (profile: CareerProfile) => void;
  onUseExisting: (profile: CareerProfile) => void;
}

export function ExistingProfileCard({
  loading,
  error,
  record,
  onRefresh,
  onSwitchToUpload,
  onOpenScratchWizard,
  onEditSectionsFirst,
  onUseExisting,
}: ExistingProfileCardProps) {
  const { t } = useI18n();

  return (
    <Card surface="tile" padding="md" className="space-y-3.5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h3 className="font-display text-[20px] font-semibold text-[var(--ink-primary)]">
            {t('create.masterProfileTitle')}
          </h3>
          <p className="text-[13px] text-[var(--ink-secondary)]">
            {t('create.masterProfileDesc')}
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onRefresh}
          disabled={loading}
          leftIcon={<RotateCw className="h-4 w-4" aria-hidden="true" />}
        >
          {t('common.refresh')}
        </Button>
      </div>

      {loading && (
        <div className="space-y-3">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-10 w-40" />
        </div>
      )}

      {!loading && error && (
        <ErrorBanner
          title={t('create.loadProfileErrorTitle')}
          message={error}
          onRetry={onRefresh}
        />
      )}

      {!loading && !error && record && !hasSubstantialProfileData(record.profile) && (
        <EmptyState
          icon={<UserCheck className="h-5 w-5" aria-hidden="true" />}
          title={t('create.emptyProfileTitle')}
          description={t('create.emptyProfileDesc')}
          action={
            <>
              <Button variant="primary" onClick={onSwitchToUpload}>
                {t('create.uploadExistingCvBtn')}
              </Button>
              <Button variant="outline" onClick={onOpenScratchWizard}>
                {t('create.sourceScratch')}
              </Button>
            </>
          }
        />
      )}

      {!loading && !error && record && hasSubstantialProfileData(record.profile) && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <CheckCircle2
                  className="h-4 w-4 text-[var(--semantic-success)]"
                  aria-hidden="true"
                />
                <p className="text-[15px] font-semibold text-[var(--ink-primary)]">
                  {record.profile.personalDetails.fullName || t('create.unnamedProfile')}
                </p>
              </div>
              {record.profile.headline && (
                <p className="mt-0.5 text-[13px] text-[var(--ink-secondary)]">
                  {record.profile.headline}
                </p>
              )}
            </div>
            <Badge tone="success" className="tabular-nums">
              {t('create.pctComplete', { pct: record.completenessScore })}
            </Badge>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[12px] text-[var(--ink-secondary)] tabular-nums">
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-3 py-2">
              <span className="block text-[11px] text-[var(--ink-muted)]">
                {t('create.statExperience')}
              </span>
              <strong className="text-[14px] text-[var(--ink-primary)]">
                {t('create.countRoles', { count: record.profile.workExperience.length })}
              </strong>
            </div>
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-3 py-2">
              <span className="block text-[11px] text-[var(--ink-muted)]">
                {t('create.statEducation')}
              </span>
              <strong className="text-[14px] text-[var(--ink-primary)]">
                {t('create.countEntries', { count: record.profile.education.length })}
              </strong>
            </div>
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-3 py-2">
              <span className="block text-[11px] text-[var(--ink-muted)]">
                {t('create.statSkills')}
              </span>
              <strong className="text-[14px] text-[var(--ink-primary)]">
                {t('create.countListed', { count: record.profile.skills.length })}
              </strong>
            </div>
            <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-3 py-2">
              <span className="block text-[11px] text-[var(--ink-muted)]">
                {t('create.statProjects')}
              </span>
              <strong className="text-[14px] text-[var(--ink-primary)]">
                {t('create.countItems', { count: record.profile.projects.length })}
              </strong>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2.5">
            <Button variant="outline" onClick={() => onEditSectionsFirst(record.profile)}>
              {t('create.editSectionsFirst')}
            </Button>
            <Button
              variant="primary"
              onClick={() => onUseExisting(record.profile)}
              rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
            >
              {t('create.continueWithProfile')}
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
}
