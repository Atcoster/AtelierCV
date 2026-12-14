import { AlertTriangle, Info, ShieldAlert, ShieldCheck, UserPlus, Users } from 'lucide-react';
import type { CareerProfile } from '@/types';
import { Badge, Button } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import type { IdentityReasonCode, ImportIdentityAssessment, ImportMergePreview } from '@/lib/profile-import-guard';
import { extractLinkedInSlug } from '@/lib/profile-match-keys';

export interface ImportIdentityAlertProps {
  identity: ImportIdentityAssessment;
  effectiveBase: CareerProfile;
  incomingProfile: CareerProfile;
  activeName: string;
  richnessComparison: ImportMergePreview['richnessComparison'];
  retargetedName: string | null;
  retargeting: boolean;
  mismatchUnlocked: boolean;
  onSwitchTarget: (profileId: string) => void;
  onSelectCreateNew: () => void;
  onUnlockMismatch: () => void;
}

const REASON_KEYS: Record<Exclude<IdentityReasonCode, 'matched_other_profile'>, string> = {
  name_diff: 'profile.reconcileReasonNameDiff',
  email_diff: 'profile.reconcileReasonEmailDiff',
  phone_diff: 'profile.reconcileReasonPhoneDiff',
  linkedin_diff: 'profile.reconcileReasonLinkedinDiff',
  no_career_overlap: 'profile.reconcileReasonNoCareerOverlap',
  missing_incoming_identity: 'profile.reconcileReasonMissingIdentity',
  scanned_pdf: 'profile.reconcileReasonScannedPdf',
};

function formatCompanies(profile: CareerProfile): string {
  return profile.workExperience
    .map((w) => w.company.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join(', ');
}

function PersonSnapshotCard({
  label,
  profile,
  notDetected,
}: {
  label: string;
  profile: CareerProfile;
  notDetected: string;
}) {
  const { personalDetails } = profile;
  const slug = extractLinkedInSlug(personalDetails);
  const companies = formatCompanies(profile);
  return (
    <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-3 space-y-1.5 min-w-0">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">{label}</p>
      <p className="text-[13.5px] font-semibold text-[var(--ink-primary)] truncate">
        {personalDetails.fullName.trim() || notDetected}
      </p>
      <dl className="space-y-0.5 text-[12px] text-[var(--ink-secondary)]">
        {personalDetails.email.trim() && <dd className="truncate">{personalDetails.email.trim()}</dd>}
        {personalDetails.phone.trim() && <dd className="truncate tabular-nums">{personalDetails.phone.trim()}</dd>}
        {(slug || personalDetails.linkedinUrl.trim()) && (
          <dd className="truncate text-[var(--accent-fg)]">in/{slug || personalDetails.linkedinUrl.trim()}</dd>
        )}
        {companies && <dd className="truncate text-[var(--ink-muted)]">{companies}</dd>}
      </dl>
    </div>
  );
}

export function ImportIdentityAlert({
  identity, effectiveBase, incomingProfile, activeName, richnessComparison,
  retargetedName, retargeting, mismatchUnlocked, onSwitchTarget, onSelectCreateNew, onUnlockMismatch,
}: ImportIdentityAlertProps) {
  const { t } = useI18n();
  const importedName = incomingProfile.personalDetails.fullName.trim() || t('common.unnamedPerson');
  const matched = identity.matchedOtherProfile;
  const matchedName = matched?.label.trim() || matched?.fullName.trim() || t('common.unnamedPerson');

  const bannerStyles = identity.verdict === 'mismatch'
    ? 'border-[var(--semantic-danger)]/40 bg-[var(--semantic-danger-bg)]'
    : identity.verdict === 'uncertain'
      ? 'border-[var(--semantic-warning)]/40 bg-[var(--semantic-warning-bg)]'
      : 'border-[var(--semantic-success)]/35 bg-[var(--semantic-success-bg)]';

  const BannerIcon = identity.verdict === 'mismatch' ? ShieldAlert : identity.verdict === 'uncertain' ? AlertTriangle : ShieldCheck;
  const iconColor = identity.verdict === 'mismatch'
    ? 'text-[var(--semantic-danger)]'
    : identity.verdict === 'uncertain'
      ? 'text-[var(--semantic-warning)]'
      : 'text-[var(--semantic-success)]';

  const title = identity.verdict === 'mismatch'
    ? t('profile.reconcileMismatchTitle')
    : identity.verdict === 'uncertain'
      ? t('profile.reconcileUncertainTitle')
      : t('profile.reconcileSameTitle');

  const desc = identity.verdict === 'mismatch'
    ? t('profile.reconcileMismatchDesc', { activeName, importedName })
    : identity.verdict === 'uncertain'
      ? t('profile.reconcileUncertainDesc')
      : richnessComparison === 'richer'
        ? t('profile.reconcileSameRicherDesc')
        : richnessComparison === 'shorter'
          ? t('profile.reconcileSameShorterDesc')
          : t('profile.reconcileSameSimilarDesc');

  const showActions = identity.verdict === 'mismatch' || Boolean(matched);

  return (
    <div className="space-y-3">
      {retargetedName && (
        <div className="flex items-center gap-2.5 rounded-xl border border-[var(--semantic-info)]/35 bg-[var(--semantic-info-bg)] px-3.5 py-2.5 text-[13px] text-[var(--ink-primary)]">
          <Info className="h-4 w-4 shrink-0 text-[var(--semantic-info)]" aria-hidden="true" />
          <span>{t('profile.reconcileRetargetedNotice', { name: retargetedName })}</span>
        </div>
      )}

      <div className={cn('rounded-xl border p-4 space-y-3', bannerStyles)}>
        <div className="flex items-start gap-3">
          <BannerIcon className={cn('h-5 w-5 shrink-0 mt-0.5', iconColor)} aria-hidden="true" />
          <div className="min-w-0 space-y-1">
            <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">{title}</h3>
            <p className="text-[13px] leading-relaxed text-[var(--ink-secondary)]">{desc}</p>
          </div>
        </div>

        {identity.verdict !== 'same' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <PersonSnapshotCard label={t('profile.reconcileCurrentLabel')} profile={effectiveBase} notDetected={t('profile.notDetected')} />
              <PersonSnapshotCard label={t('profile.reconcileIncomingLabel')} profile={incomingProfile} notDetected={t('profile.notDetected')} />
            </div>

            {identity.reasons.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {identity.reasons.map((code) => (
                  <Badge key={code} tone={code === 'matched_other_profile' ? 'accent' : identity.verdict === 'mismatch' ? 'danger' : 'warning'}>
                    {code === 'matched_other_profile'
                      ? t('profile.reconcileReasonMatchedOther', { name: matchedName })
                      : t(REASON_KEYS[code])}
                  </Badge>
                ))}
              </div>
            )}
          </>
        )}

        {showActions && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {matched && (
              <Button variant="primary" size="sm" loading={retargeting} onClick={() => onSwitchTarget(matched.id)} leftIcon={<Users className="h-3.5 w-3.5" aria-hidden="true" />}>
                {t('profile.reconcileSwitchTargetBtn', { name: matchedName })}
              </Button>
            )}
            <Button variant={matched ? 'secondary' : 'primary'} size="sm" onClick={onSelectCreateNew} leftIcon={<UserPlus className="h-3.5 w-3.5" aria-hidden="true" />}>
              {t('profile.reconcileCreateNewBtn', { name: importedName })}
            </Button>
            {identity.verdict === 'mismatch' && !mismatchUnlocked && (
              <Button variant="outline" size="sm" onClick={onUnlockMismatch}>
                {t('profile.reconcileOverrideSameBtn')}
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
