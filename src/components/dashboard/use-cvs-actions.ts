import * as React from 'react';
import { useNavigate } from 'react-router';
import type { CVDocument } from '@/types';
import { useToast } from '@/components/ui';
import {
  ACTIVE_PROFILE_CHANGED_EVENT,
  notifyActiveProfileChanged,
} from '@/components/layout/profile-switcher';
import { useI18n } from '@/lib/i18n';
import { triggerExportDownload } from './formatters';

export interface UseCvsControlledState {
  cvs: CVDocument[];
  setCvs: React.Dispatch<React.SetStateAction<CVDocument[]>>;
  loading?: boolean;
  loadError?: string | null;
  onReload?: () => Promise<void> | void;
}

export function useCvsActions(
  onDeletedId: (id: string) => void,
  controlled?: UseCvsControlledState,
) {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { pushToast } = useToast();

  const [internalCvs, setInternalCvs] = React.useState<CVDocument[]>([]);
  const [internalLoading, setInternalLoading] = React.useState(!controlled);
  const [internalLoadError, setInternalLoadError] = React.useState<string | null>(null);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<CVDocument | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const isControlled = Boolean(controlled);
  const cvs = controlled ? controlled.cvs : internalCvs;
  const setCvs = controlled ? controlled.setCvs : setInternalCvs;
  const loading = controlled ? (controlled.loading ?? false) : internalLoading;
  const loadError = controlled ? (controlled.loadError ?? null) : internalLoadError;

  const loadInternalCvs = React.useCallback(async () => {
    setInternalLoading(true);
    setInternalLoadError(null);
    try {
      const res = await fetch('/api/cvs');
      const data = (await res.json().catch(() => ({}))) as
        | { cvs?: CVDocument[]; error?: string }
        | CVDocument[];
      if (!res.ok) {
        throw new Error(
          (!Array.isArray(data) && data.error) || t('cvs.loadErrorFallback'),
        );
      }
      setInternalCvs(Array.isArray(data) ? data : (data.cvs ?? []));
    } catch (err) {
      setInternalLoadError(err instanceof Error ? err.message : t('errors.loadFailed'));
    } finally {
      setInternalLoading(false);
    }
  }, [t]);

  React.useEffect(() => {
    if (isControlled) return;
    void loadInternalCvs();
    const onProfileChanged = () => void loadInternalCvs();
    window.addEventListener(ACTIVE_PROFILE_CHANGED_EVENT, onProfileChanged);
    return () => window.removeEventListener(ACTIVE_PROFILE_CHANGED_EVENT, onProfileChanged);
  }, [isControlled, loadInternalCvs]);

  const loadCvs = React.useCallback(async () => {
    if (controlled?.onReload) {
      await controlled.onReload();
      return;
    }
    if (!isControlled) {
      await loadInternalCvs();
    }
  }, [controlled, isControlled, loadInternalCvs]);

  const handleDuplicate = async (cv: CVDocument) => {
    if (busyId) return;
    setBusyId(cv.id);
    try {
      const res = await fetch(`/api/cvs/${cv.id}/duplicate`, { method: 'POST' });
      const data = (await res.json().catch(() => ({}))) as { cv?: CVDocument; error?: string };
      if (!res.ok) throw new Error(data.error || t('cvs.duplicateErrorFallback'));
      const duplicated = data.cv ?? (data as unknown as CVDocument);
      setCvs((prev) => [duplicated, ...prev]);
      pushToast({
        title: t('cvs.cvDuplicatedTitle'),
        description: t('cvs.cvDuplicatedDesc', { title: duplicated.title }),
        tone: 'success',
      });
    } catch (err) {
      pushToast({
        title: t('cvs.duplicateFailedTitle'),
        description: err instanceof Error ? err.message : t('cvs.duplicateErrorFallback'),
        tone: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleExport = async (cv: CVDocument, format: 'pdf' | 'docx') => {
    if (busyId) return;
    setBusyId(cv.id);
    try {
      const safeTitle = cv.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48) || 'cv';
      await triggerExportDownload(
        `/api/cvs/${cv.id}/export?format=${format}`,
        `${safeTitle}.${format}`,
        { method: 'POST' },
      );
      pushToast({
        title: t('cvs.formatExportedTitle', { format: format.toUpperCase() }),
        description: t('cvs.formatExportedDesc', { title: cv.title }),
        tone: 'success',
      });
    } catch (err) {
      pushToast({
        title: t('cvs.exportFailedTitle'),
        description:
          err instanceof Error
            ? err.message
            : t('cvs.exportFormatFallback', { format: format.toUpperCase() }),
        tone: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/cvs/${deleteTarget.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || t('cvs.deleteErrorFallback'));
      }
      setCvs((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      onDeletedId(deleteTarget.id);
      pushToast({
        title: t('cvs.cvDeletedTitle'),
        description: t('cvs.cvDeletedDesc', { title: deleteTarget.title }),
        tone: 'success',
      });
      setDeleteTarget(null);
    } catch (err) {
      pushToast({
        title: t('cvs.deleteFailedTitle'),
        description: err instanceof Error ? err.message : t('cvs.deleteErrorFallback'),
        tone: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleOpenPersonProfile = async (cvId: string, profileId: string) => {
    if (busyId) return;
    setBusyId(cvId);
    try {
      const res = await fetch(`/api/profiles/${profileId}/activate`, { method: 'POST' });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || t('errors.loadFailed'));
      }
      notifyActiveProfileChanged(profileId);
      navigate('/profile');
    } catch (err) {
      pushToast({
        title: t('errors.loadFailed'),
        description: err instanceof Error ? err.message : t('errors.generic'),
        tone: 'error',
      });
    } finally {
      setBusyId(null);
    }
  };

  return {
    cvs,
    loading,
    loadError,
    busyId,
    deleteTarget,
    setDeleteTarget,
    deleting,
    loadCvs,
    handleDuplicate,
    handleExport,
    handleDelete,
    handleOpenPersonProfile,
  };
}
