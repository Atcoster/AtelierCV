import { AlertTriangle, ArrowLeft, Plus } from 'lucide-react';
import { Badge, Button, ErrorBanner } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile } from '@/types';
import type { ImportReviewMeta } from '../types';

export interface ReviewHeaderBannersProps {
  profile: CareerProfile;
  meta: ImportReviewMeta;
  saveError: string | null;
  onBackClick: () => void;
  onCombineSource?: () => void;
  onRetrySave: () => void;
}

export function ReviewHeaderBanners({
  profile,
  meta,
  saveError,
  onBackClick,
  onCombineSource,
  onRetrySave,
}: ReviewHeaderBannersProps) {
  const { t } = useI18n();

  return (
    <>
      <div className="flex flex-col gap-2.5 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-3.5 py-2.5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="accent">{meta.sourceLabel}</Badge>
              {meta.mergedWithExisting && (
                <Badge tone="success">{t('create.badgeMerged')}</Badge>
              )}
              {meta.extractionMode && (
                <Badge tone="neutral">
                  {meta.extractionMode === 'ai-enhanced'
                    ? t('create.badgeAiStructured')
                    : t('create.badgeSmartLocal')}
                </Badge>
              )}
              {typeof meta.rawTextLength === 'number' && (
                <span className="text-[12px] text-[var(--ink-muted)] tabular-nums">
                  {t('create.charsParsed', { count: meta.rawTextLength.toLocaleString() })}
                </span>
              )}
            </div>
            <h3 className="font-display text-[18px] font-semibold text-[var(--ink-primary)]">
              {t('create.step3Title')}
            </h3>
            <p className="text-[12.5px] text-[var(--ink-secondary)]">
              {t('create.step3Desc')}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onCombineSource && (
              <Button
                variant="outline"
                size="sm"
                onClick={onCombineSource}
                leftIcon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {t('create.combineAnotherSource')}
              </Button>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={onBackClick}
              leftIcon={<ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />}
            >
              {t('common.back')}
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--border-hairline)] pt-2 text-[12px] tabular-nums">
          <span className="text-[var(--ink-muted)] mr-1">{t('create.autoFilledLabel')}</span>
          <Badge tone={profile.personalDetails.fullName ? 'success' : 'neutral'}>
            {profile.personalDetails.fullName ? t('create.contactReady') : t('create.nameMissing')}
          </Badge>
          {profile.summary.trim().length > 0 && (
            <Badge tone="success">{t('create.chipSummary')}</Badge>
          )}
          <Badge tone="neutral">
            {t('create.chipRoles', { count: profile.workExperience.length })}
          </Badge>
          <Badge tone="neutral">
            {t('create.chipEducation', { count: profile.education.length })}
          </Badge>
          <Badge tone="neutral">
            {t('create.chipSkills', { count: profile.skills.length })}
          </Badge>
          {profile.projects.length > 0 && (
            <Badge tone="neutral">
              {t('create.chipProjects', { count: profile.projects.length })}
            </Badge>
          )}
          {profile.certifications.length > 0 && (
            <Badge tone="neutral">
              {t('create.chipCertifications', { count: profile.certifications.length })}
            </Badge>
          )}
          {profile.languages.length > 0 && (
            <Badge tone="neutral">
              {t('create.chipLanguages', { count: profile.languages.length })}
            </Badge>
          )}
          {profile.volunteer.length > 0 && (
            <Badge tone="neutral">
              {t('create.chipVolunteer', { count: profile.volunteer.length })}
            </Badge>
          )}
          {profile.additionalSections.length > 0 && (
            <Badge tone="neutral">
              {t('create.chipExtraSections', { count: profile.additionalSections.length })}
            </Badge>
          )}
          {(profile.interests?.length ?? 0) > 0 && (
            <Badge tone="neutral">
              {t('create.chipInterests', { count: profile.interests!.length })}
            </Badge>
          )}
        </div>
      </div>

      {meta.isLikelyScanned && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[var(--semantic-warning)]/40 bg-[var(--semantic-warning-bg)] p-4"
        >
          <AlertTriangle
            className="h-5 w-5 shrink-0 text-[var(--semantic-warning)] mt-0.5"
            aria-hidden="true"
          />
          <div className="space-y-1 text-[13px]">
            <p className="font-semibold text-[var(--ink-primary)]">
              {t('create.scannedPdfTitle')}
            </p>
            <p className="text-[var(--ink-secondary)]">{t('create.scannedPdfDesc')}</p>
          </div>
        </div>
      )}

      {meta.warnings.length > 0 && (
        <div className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-tray)] p-4 space-y-1.5">
          <p className="text-[13px] font-semibold text-[var(--ink-primary)]">
            {t('create.importNotesTitle')}
          </p>
          <ul className="list-disc pl-5 text-[13px] text-[var(--ink-secondary)] space-y-1">
            {meta.warnings.map((w, idx) => (
              <li key={idx}>{w}</li>
            ))}
          </ul>
        </div>
      )}

      {saveError && (
        <ErrorBanner
          title={t('create.saveProfileErrorTitle')}
          message={saveError}
          onRetry={onRetrySave}
        />
      )}
    </>
  );
}
