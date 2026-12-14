import * as React from 'react';
import {
  CareerProfileSchema,
  type CareerProfile,
  type ProfileSummary,
} from '@/types';
import { useI18n } from '@/lib/i18n';
import { tryBuildEmptyProfileDecision } from '@/lib/profile-import-guard';
import {
  useImportReconciliationState,
  type ImportReconciliationDecision,
} from '../import-reconciliation-state';
import {
  requestCvImportFromFile,
  requestCvImportFromText,
  validateImportFile,
  type ImportPreviewState,
} from './import-modal-helpers';

export interface UseImportProfileModalArgs {
  open: boolean;
  incomingPreview?: ImportPreviewState | null;
  currentProfile: CareerProfile | null;
  savedProfiles: ProfileSummary[];
  activeProfileId: string | null;
  onClose: () => void;
  onApplyImportedProfile: (decision: ImportReconciliationDecision) => Promise<void>;
}

export function useImportProfileModal({
  open,
  incomingPreview,
  currentProfile,
  savedProfiles,
  activeProfileId,
  onClose,
  onApplyImportedProfile,
}: UseImportProfileModalArgs) {
  const { t } = useI18n();
  const [cvSubMode, setCvSubMode] = React.useState<'file' | 'text'>('file');
  const [cvFile, setCvFile] = React.useState<File | null>(null);
  const [cvText, setCvText] = React.useState('');
  const [cvDragActive, setCvDragActive] = React.useState(false);

  const [importing, setImporting] = React.useState(false);
  const [applying, setApplying] = React.useState(false);
  const [importError, setImportError] = React.useState<string | null>(null);
  const [preview, setPreview] = React.useState<ImportPreviewState | null>(null);

  const baseProfile = React.useMemo(
    () => currentProfile ?? CareerProfileSchema.parse({}),
    [currentProfile],
  );
  const incomingProfile = preview?.profile ?? baseProfile;
  const reconcileState = useImportReconciliationState({
    baseProfile,
    activeProfileId,
    incomingProfile,
    savedProfiles,
    isLikelyScanned: preview?.isLikelyScanned,
    diagnostics: preview?.diagnostics,
  });

  const activeSummary =
    savedProfiles.find((p) => p.id === activeProfileId) ?? savedProfiles.find((p) => p.isActive);
  const activePersonName =
    activeSummary?.label.trim() ||
    baseProfile.personalDetails.fullName.trim() ||
    activeSummary?.fullName.trim() ||
    t('common.unnamedPerson');

  React.useEffect(() => {
    if (open) {
      setImportError(null);
      setPreview(incomingPreview ?? null);
      setApplying(false);
    }
  }, [open, incomingPreview]);

  const applyOrPreview = async (nextPreview: ImportPreviewState) => {
    const autoDecision = tryBuildEmptyProfileDecision(
      baseProfile,
      nextPreview.profile,
      activePersonName,
      {
        activeProfileId: activeProfileId ?? undefined,
        savedProfiles,
        isLikelyScanned: nextPreview.isLikelyScanned,
        diagnostics: nextPreview.diagnostics,
      },
    );
    if (autoDecision) {
      await onApplyImportedProfile(autoDecision);
      onClose();
      return;
    }
    setPreview(nextPreview);
  };

  const handleImportCv = async (overrideFile?: File) => {
    if (importing) return;
    setImportError(null);

    if (cvSubMode === 'text' && !overrideFile) {
      if (cvText.trim().length < 20) {
        setImportError(t('profile.importPasteCvMinError'));
        return;
      }
      setImporting(true);
      try {
        await applyOrPreview(await requestCvImportFromText(cvText, t));
      } catch (err) {
        setImportError(err instanceof Error ? err.message : t('profile.importCvFailed'));
      } finally {
        setImporting(false);
      }
      return;
    }

    const activeFile = overrideFile ?? cvFile;
    if (!activeFile) return;

    const validationErr = validateImportFile(activeFile, t);
    if (validationErr) {
      setImportError(validationErr);
      return;
    }

    setImporting(true);
    try {
      await applyOrPreview(await requestCvImportFromFile(activeFile, t));
    } catch (err) {
      setImportError(err instanceof Error ? err.message : t('profile.importCvFailed'));
    } finally {
      setImporting(false);
    }
  };

  const handleConfirmApply = async () => {
    if (!preview || applying || !reconcileState.canApply) return;
    setApplying(true);
    setImportError(null);
    try {
      await onApplyImportedProfile(reconcileState.buildDecision());
      onClose();
    } catch (err) {
      setImportError(err instanceof Error ? err.message : t('profile.saveFailedError'));
    } finally {
      setApplying(false);
    }
  };

  const resetPreview = () => {
    setPreview(null);
    setImportError(null);
  };

  return {
    cvSubMode,
    setCvSubMode,
    cvFile,
    setCvFile,
    cvText,
    setCvText,
    cvDragActive,
    setCvDragActive,
    importing,
    applying,
    importError,
    setImportError,
    preview,
    reconcileState,
    activePersonName,
    handleImportCv,
    handleConfirmApply,
    resetPreview,
  };
}
