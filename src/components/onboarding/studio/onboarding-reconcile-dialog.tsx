import { ImportReconciliationPanel } from '@/components/profile/import-reconciliation-panel';
import {
  useImportReconciliationState,
  type ImportReconciliationDecision,
} from '@/components/profile/import-reconciliation-state';
import { Button, Dialog, ErrorBanner } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile, ProfileSummary } from '@/types';
import type { ImportReviewMeta } from '../types';

export interface PendingReconcileState {
  imported: CareerProfile;
  meta: ImportReviewMeta;
  baseProfile: CareerProfile;
  forceNewProfileDefault: boolean;
}

export interface OnboardingReconcileDialogProps {
  pending: PendingReconcileState;
  savedProfiles: ProfileSummary[];
  activeProfileId: string | null;
  applying: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (decision: ImportReconciliationDecision) => Promise<void>;
}

export function OnboardingReconcileDialog({
  pending,
  savedProfiles,
  activeProfileId,
  applying,
  error,
  onClose,
  onConfirm,
}: OnboardingReconcileDialogProps) {
  const { t } = useI18n();
  const state = useImportReconciliationState({
    baseProfile: pending.baseProfile,
    activeProfileId,
    incomingProfile: pending.imported,
    savedProfiles,
    isLikelyScanned: pending.meta.isLikelyScanned,
    diagnostics: pending.meta.diagnostics,
    forceNewProfileDefault: pending.forceNewProfileDefault,
  });

  const activeSummary =
    savedProfiles.find((p) => p.id === activeProfileId) ??
    savedProfiles.find((p) => p.isActive);
  const activePersonName =
    activeSummary?.label.trim() ||
    pending.baseProfile.personalDetails.fullName.trim() ||
    activeSummary?.fullName.trim() ||
    t('common.unnamedPerson');

  return (
    <Dialog
      open
      onClose={() => !applying && onClose()}
      title={t('profile.reconcileDialogTitle')}
      description={t('profile.reconcileDialogDesc')}
      size="xl"
      closeDisabled={applying}
      footer={
        <>
          <Button variant="outline" disabled={applying} onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="primary"
            loading={applying}
            disabled={!state.canApply || applying}
            onClick={() => void onConfirm(state.buildDecision())}
          >
            {state.confirmButtonLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {error && <ErrorBanner message={error} />}
        <ImportReconciliationPanel
          state={state}
          activeName={activePersonName}
          incomingProfile={pending.imported}
          extractionMode={pending.meta.extractionMode}
          warnings={pending.meta.warnings}
          diagnostics={pending.meta.diagnostics}
          isLikelyScanned={pending.meta.isLikelyScanned}
        />
      </div>
    </Dialog>
  );
}
