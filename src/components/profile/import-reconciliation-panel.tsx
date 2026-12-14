import { AlertTriangle } from 'lucide-react';
import type { ProfileDiagnostic } from '@/types';
import { Badge, ErrorBanner } from '@/components/ui';
import { cn } from '@/lib/cn';
import { LOCALE_META, useI18n } from '@/lib/i18n';
import type { TextConflictPreview } from '@/lib/profile-import-guard';
import { ImportIdentityAlert } from './import-identity-alert';
import type { ImportReconciliationMode, ImportReconciliationState } from './import-reconciliation-state';

export interface ImportReconciliationPanelProps {
  state: ImportReconciliationState;
  activeName: string;
  incomingProfile: Parameters<typeof ImportIdentityAlert>[0]['incomingProfile'];
  extractionMode?: 'ai-enhanced' | 'smart-local';
  warnings?: string[];
  diagnostics?: ProfileDiagnostic[];
  isLikelyScanned?: boolean;
}

function ConflictChoiceGroup({
  title, name, conflict, value, onChange, keepLabel, incomingLabel, multiline,
}: {
  title: string; name: string; conflict: TextConflictPreview; value: 'keep' | 'incoming';
  onChange: (choice: 'keep' | 'incoming') => void; keepLabel: string; incomingLabel: string; multiline?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <p className="text-[12.5px] font-semibold text-[var(--ink-primary)]">{title}</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {([
          { id: 'keep', label: keepLabel, text: conflict.current },
          { id: 'incoming', label: incomingLabel, text: conflict.incoming },
        ] as const).map((opt) => {
          const inputId = `${name}-${opt.id}`;
          return (
            <label
              key={opt.id}
              htmlFor={inputId}
              aria-label={opt.label}
              className={cn(
                'flex items-start gap-2.5 rounded-lg border p-3 cursor-pointer transition-colors duration-150 min-h-[44px]',
                value === opt.id
                  ? 'border-[var(--accent)] bg-[var(--accent-tint)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-tile)] hover:border-[var(--border-strong)]',
              )}
            >
              <input id={inputId} type="radio" name={name} checked={value === opt.id} onChange={() => onChange(opt.id)} className="mt-0.5 accent-[var(--accent)]" />
              <span className="min-w-0 space-y-0.5">
                <span className="block text-[12px] font-semibold text-[var(--ink-primary)]">{opt.label}</span>
                <span className={cn('block text-[12px] text-[var(--ink-secondary)] break-words', multiline ? 'line-clamp-3' : 'line-clamp-2')}>{opt.text}</span>
              </span>
            </label>
          );
        })}
      </div>
    </div>
  );
}

export function ImportReconciliationPanel({
  state, activeName, incomingProfile, extractionMode, warnings = [], isLikelyScanned,
}: ImportReconciliationPanelProps) {
  const { t, locale } = useI18n();
  const { preview, identity } = state;
  const mismatchLocked = identity.verdict === 'mismatch' && !state.mismatchUnlocked;

  const diffChips = [
    { count: preview.addedRoles, key: 'profile.reconcileDiffAddedRoles', tone: 'accent' as const },
    { count: preview.enrichedRoles, key: 'profile.reconcileDiffEnrichedRoles', tone: 'info' as const },
    { count: preview.addedEducation, key: 'profile.reconcileDiffAddedEducation', tone: 'accent' as const },
    { count: preview.addedSkills, key: 'profile.reconcileDiffAddedSkills', tone: 'accent' as const },
    { count: preview.addedProjects, key: 'profile.reconcileDiffAddedProjects', tone: 'accent' as const },
    { count: preview.addedCertifications, key: 'profile.reconcileDiffAddedCerts', tone: 'accent' as const },
    { count: preview.addedLanguages, key: 'profile.reconcileDiffAddedLanguages', tone: 'accent' as const },
    { count: preview.addedHighlights, key: 'profile.reconcileDiffAddedHighlights', tone: 'success' as const },
  ].filter((c) => c.count > 0);

  const lossItems = [
    preview.replaceLoss.lostRoles > 0 && t('create.chipRoles', { count: preview.replaceLoss.lostRoles }),
    preview.replaceLoss.lostSkills > 0 && t('create.chipSkills', { count: preview.replaceLoss.lostSkills }),
    preview.replaceLoss.lostEducation > 0 && t('create.chipEducation', { count: preview.replaceLoss.lostEducation }),
    preview.replaceLoss.lostProjects > 0 && t('create.chipProjects', { count: preview.replaceLoss.lostProjects }),
    preview.replaceLoss.lostCertifications > 0 && t('create.chipCertifications', { count: preview.replaceLoss.lostCertifications }),
    preview.replaceLoss.lostLanguages > 0 && t('create.chipLanguages', { count: preview.replaceLoss.lostLanguages }),
    preview.replaceLoss.lostHighlights > 0 && t('profile.reconcileDiffAddedHighlights', { count: preview.replaceLoss.lostHighlights }).replace(/^\+/, ''),
    isLikelyScanned && t('profile.reconcileReasonScannedPdf'),
  ].filter((v): v is string => Boolean(v));

  const formattedLosses = lossItems.length > 0
    ? new Intl.ListFormat(LOCALE_META[locale].bcp47, { style: 'long', type: 'conjunction' }).format(lossItems)
    : t('profile.reconcileReasonScannedPdf');

  const modeOptions: Array<{ id: ImportReconciliationMode; title: string; desc: string; disabled: boolean }> = [
    { id: 'merge', title: t('profile.mergeModeSmartTitle'), desc: t('profile.mergeModeSmartDesc'), disabled: mismatchLocked },
    { id: 'replace', title: t('profile.mergeModeReplaceTitle'), desc: t('profile.mergeModeReplaceDesc'), disabled: mismatchLocked },
    { id: 'new-profile', title: t('profile.importModeNewProfile'), desc: t('profile.importModeNewProfileDesc'), disabled: false },
  ];

  return (
    <div className="space-y-4">
      <ImportIdentityAlert
        identity={identity}
        effectiveBase={state.effectiveBase}
        incomingProfile={incomingProfile}
        activeName={activeName}
        richnessComparison={preview.richnessComparison}
        retargetedName={state.retargetedName}
        retargeting={state.retargeting}
        mismatchUnlocked={state.mismatchUnlocked}
        onSwitchTarget={(id) => void state.handleRetargetProfile(id)}
        onSelectCreateNew={() => state.setMode('new-profile')}
        onUnlockMismatch={state.unlockMismatch}
      />

      {state.retargetError && <ErrorBanner message={state.retargetError} />}
      {isLikelyScanned && <ErrorBanner title={t('profile.importScannedTitle')} message={t('profile.importScannedDesc')} />}

      {warnings.length > 0 && (
        <div className="rounded-xl border border-[var(--semantic-warning)]/35 bg-[var(--semantic-warning-bg)] p-3.5 text-[13px] text-[var(--ink-primary)] space-y-1">
          {warnings.map((w, idx) => (
            <p key={idx} className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--semantic-warning)] mt-0.5" aria-hidden="true" />
              <span>{w}</span>
            </p>
          ))}
        </div>
      )}

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-[13px] font-semibold text-[var(--ink-primary)]">{t('profile.reconcileDiffTitle')}</h4>
          {extractionMode && (
            <Badge tone="neutral">{extractionMode === 'ai-enhanced' ? t('create.badgeAiStructured') : t('create.badgeSmartLocal')}</Badge>
          )}
        </div>
        {diffChips.length > 0 ? (
          <div className="flex flex-wrap gap-1.5">
            {diffChips.map((chip) => (
              <Badge key={chip.key} tone={chip.tone} className="tabular-nums">{t(chip.key, { count: chip.count })}</Badge>
            ))}
          </div>
        ) : (
          <p className="text-[12.5px] text-[var(--ink-secondary)]">{t('profile.reconcileDiffNoNewItems')}</p>
        )}
      </div>

      {state.mode === 'merge' && (preview.headlineConflict || preview.summaryConflict) && (
        <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3.5 space-y-3">
          <h4 className="text-[13px] font-semibold text-[var(--ink-primary)]">{t('profile.reconcileConflictsTitle')}</h4>
          {preview.headlineConflict && (
            <ConflictChoiceGroup title={t('profile.reconcileConflictHeadline')} name="reconcileHeadline" conflict={preview.headlineConflict} value={state.headlineChoice} onChange={state.setHeadlineChoice} keepLabel={t('profile.reconcileKeepCurrent')} incomingLabel={t('profile.reconcileUseIncoming')} />
          )}
          {preview.summaryConflict && (
            <ConflictChoiceGroup title={t('profile.reconcileConflictSummary')} name="reconcileSummary" conflict={preview.summaryConflict} value={state.summaryChoice} onChange={state.setSummaryChoice} keepLabel={t('profile.reconcileKeepCurrent')} incomingLabel={t('profile.reconcileUseIncoming')} multiline />
          )}
        </div>
      )}

      <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3.5 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[13px] font-semibold text-[var(--ink-primary)]">{t('profile.mergeModeQuestion')}</p>
          {mismatchLocked && <Badge tone="danger">{t('profile.reconcileMismatchTitle')}</Badge>}
        </div>
        <div className="flex flex-col gap-2 text-[13px]">
          {modeOptions.map((opt) => (
            <label key={opt.id} className={cn('flex items-start gap-2.5 rounded-lg px-2 py-1.5 min-h-[38px]', opt.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:bg-[var(--bg-tile)]')}>
              <input type="radio" name="reconcileMode" checked={state.mode === opt.id} disabled={opt.disabled} onChange={() => state.setMode(opt.id)} className="mt-1 accent-[var(--accent)]" />
              <span><strong>{opt.title}</strong> — {opt.desc}</span>
            </label>
          ))}
        </div>
      </div>

      {state.mode === 'replace' && (preview.replaceLoss.hasLoss || Boolean(isLikelyScanned)) && (
        <div role="alert" className="rounded-xl border border-[var(--semantic-danger)]/40 bg-[var(--semantic-danger-bg)] p-3.5 space-y-2.5">
          <div className="space-y-1">
            <p className="text-[13px] font-semibold text-[var(--semantic-danger)]">{t('profile.reconcileReplaceWarningTitle')}</p>
            <p className="text-[12.5px] text-[var(--ink-secondary)]">{t('profile.reconcileReplaceWarningDesc', { losses: formattedLosses })}</p>
          </div>
          <label className="flex items-start gap-2.5 cursor-pointer text-[13px] font-medium text-[var(--ink-primary)] min-h-[38px]">
            <input type="checkbox" checked={state.replaceConfirmed} onChange={(e) => state.setReplaceConfirmed(e.target.checked)} className="mt-1 accent-[var(--semantic-danger-solid)]" />
            <span>{t('profile.reconcileReplaceConfirmLabel')}</span>
          </label>
        </div>
      )}
    </div>
  );
}
