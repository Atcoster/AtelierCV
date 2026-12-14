import * as React from 'react';
import type { CareerProfile, ProfileSummary } from '@/types';
import { useI18n } from '@/lib/i18n';
import type { ImportReviewMeta, ProfileSourceMode } from '../types';
import { pasteCvTextApi, uploadCvFileApi, validateCvFile } from './import-file-helpers';
import { useExistingProfileLoader } from './use-existing-profile';

export interface UseProfileSourceStateArgs {
  initialMode?: ProfileSourceMode;
  profile: CareerProfile;
  savedProfiles?: ProfileSummary[];
  activeProfileId?: string | null;
  onImportComplete: (imported: CareerProfile, meta: ImportReviewMeta) => void | Promise<void>;
}

export function useProfileSourceState({
  initialMode,
  profile,
  savedProfiles,
  activeProfileId,
  onImportComplete,
}: UseProfileSourceStateArgs) {
  const { t } = useI18n();
  const normalizedInitialMode: ProfileSourceMode =
    initialMode === 'linkedin' ? 'upload' : (initialMode ?? 'upload');
  const [selectedMode, setSelectedMode] = React.useState<ProfileSourceMode>(normalizedInitialMode);
  const [wizardOpen, setWizardOpen] = React.useState(normalizedInitialMode === 'scratch');

  const [cvInputMode, setCvInputMode] = React.useState<'file' | 'paste'>('file');
  const [cvText, setCvText] = React.useState('');
  const [dragActive, setDragActive] = React.useState(false);
  const [cvFile, setCvFile] = React.useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = React.useState(0);
  const [uploadStageLabel, setUploadStageLabel] = React.useState('');
  const [cvLoading, setCvLoading] = React.useState(false);
  const [cvError, setCvError] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const existing = useExistingProfileLoader(selectedMode, activeProfileId);

  const activeSummary = React.useMemo(
    () =>
      savedProfiles?.find((item) => item.id === activeProfileId) ??
      savedProfiles?.find((item) => item.isActive) ??
      null,
    [savedProfiles, activeProfileId],
  );

  const activePersonName =
    activeSummary?.label.trim() ||
    activeSummary?.fullName.trim() ||
    profile.personalDetails.fullName.trim() ||
    t('common.unnamedPerson');

  const checkFile = (file: File) =>
    validateCvFile(file, {
      invalid: t('create.invalidCvFileError'),
      empty: t('create.fileEmptyError'),
      tooLarge: t('create.fileTooLargeError'),
    });

  const handleFileSelected = (file: File) => {
    const err = checkFile(file);
    if (err) {
      setCvError(err);
      return;
    }
    setCvError(null);
    setCvFile(file);
    void handleCvUpload(file);
  };

  const handleCvUpload = async (fileToUpload?: File) => {
    const target = fileToUpload ?? cvFile;
    if (!target) {
      setCvError(t('create.chooseCvFileFirst'));
      return;
    }
    const validationErr = checkFile(target);
    if (validationErr) {
      setCvError(validationErr);
      return;
    }

    setCvError(null);
    setCvLoading(true);
    setUploadProgress(22);
    setUploadStageLabel(t('create.stageUploading'));
    const timer = window.setTimeout(() => {
      setUploadProgress(64);
      setUploadStageLabel(t('create.stageExtracting'));
    }, 280);

    try {
      const data = await uploadCvFileApi(target, t('create.extractDocError'));
      window.clearTimeout(timer);
      setUploadProgress(100);
      setUploadStageLabel(t('create.stageDiagnostics'));
      const isZip = target.name.toLowerCase().endsWith('.zip');
      await onImportComplete(data.profile, {
        sourceLabel: isZip
          ? t('create.sourceLabelLinkedinZip', { name: target.name })
          : t('create.sourceLabelUploadedCv', { name: target.name }),
        rawTextLength: data.rawTextLength,
        isLikelyScanned: data.isLikelyScanned,
        extractionMode: data.extractionMode,
        warnings: data.warnings ?? [],
        diagnostics: data.diagnostics ?? data.profile.diagnostics ?? [],
      });
    } catch (err) {
      window.clearTimeout(timer);
      setCvError(err instanceof Error ? err.message : t('create.uploadFailedError'));
    } finally {
      setCvLoading(false);
    }
  };

  const handleCvPaste = async () => {
    const trimmed = cvText.trim();
    if (trimmed.length < 20) {
      setCvError(t('create.pasteCvMinLengthError'));
      return;
    }
    setCvError(null);
    setCvLoading(true);
    setUploadProgress(45);
    setUploadStageLabel(t('create.stageExtracting'));
    try {
      const data = await pasteCvTextApi(trimmed, t('create.extractPastedCvError'));
      setUploadProgress(100);
      await onImportComplete(data.profile, {
        sourceLabel: t('create.sourceLabelPastedCv'),
        rawTextLength: data.rawTextLength,
        extractionMode: data.extractionMode,
        warnings: data.warnings ?? [],
        diagnostics: data.diagnostics ?? data.profile.diagnostics ?? [],
      });
    } catch (err) {
      setCvError(err instanceof Error ? err.message : t('create.extractPastedCvError'));
    } finally {
      setCvLoading(false);
    }
  };

  return {
    selectedMode,
    setSelectedMode,
    wizardOpen,
    setWizardOpen,
    cvInputMode,
    setCvInputMode,
    cvText,
    setCvText,
    dragActive,
    setDragActive,
    cvFile,
    uploadProgress,
    uploadStageLabel,
    cvLoading,
    cvError,
    setCvError,
    fileInputRef,
    activePersonName,
    handleFileSelected,
    handleCvUpload,
    handleCvPaste,
    ...existing,
  };
}
