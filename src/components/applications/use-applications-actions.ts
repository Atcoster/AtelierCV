import * as React from 'react';
import type { ApplicationPipelineColumn, JobApplication } from '@/types';
import { useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { deleteApplicationRequest } from './applications-api';
import { extractVacancyUrlRequest } from './dossier-api';
import {
  isSafeHttpUrl,
  mergeExtractedNotes,
  type ApplicationDossierDraft,
} from './dossier-helpers';

interface UseApplicationsActionsOptions {
  sortedColumns: ApplicationPipelineColumn[];
  setApplications: React.Dispatch<React.SetStateAction<JobApplication[]>>;
}

export function useApplicationsActions({
  sortedColumns,
  setApplications,
}: UseApplicationsActionsOptions) {
  const { locale, t } = useI18n();
  const { pushToast } = useToast();

  const [quickUrl, setQuickUrl] = React.useState('');
  const [quickUrlError, setQuickUrlError] = React.useState<string | undefined>(undefined);
  const [quickExtracting, setQuickExtracting] = React.useState(false);

  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingApp, setEditingApp] = React.useState<JobApplication | null>(null);
  const [drawerInitialDraft, setDrawerInitialDraft] = React.useState<
    Partial<ApplicationDossierDraft> | undefined
  >(undefined);
  const [drawerPartialNotice, setDrawerPartialNotice] = React.useState(false);

  const [columnModalOpen, setColumnModalOpen] = React.useState(false);
  const [columnModalFocusAdd, setColumnModalFocusAdd] = React.useState(false);
  const [deleteTarget, setDeleteTarget] = React.useState<JobApplication | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const openCreateDrawer = (
    defaultStatus?: string,
    draftOverrides?: Partial<ApplicationDossierDraft>,
    partial = false,
  ) => {
    setEditingApp(null);
    setDrawerInitialDraft({
      status: defaultStatus ?? sortedColumns[0]?.id ?? 'saved',
      ...draftOverrides,
    });
    setDrawerPartialNotice(partial);
    setDrawerOpen(true);
  };

  const openEditDrawer = (app: JobApplication) => {
    setEditingApp(app);
    setDrawerInitialDraft(undefined);
    setDrawerPartialNotice(false);
    setDrawerOpen(true);
  };

  const openColumnManager = (focusAdd = false) => {
    setColumnModalFocusAdd(focusAdd);
    setColumnModalOpen(true);
  };

  const handleQuickExtractSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = quickUrl.trim();
    if (!isSafeHttpUrl(trimmed)) {
      setQuickUrlError(t('applications.urlRequiredErr'));
      return;
    }
    setQuickUrlError(undefined);
    setQuickExtracting(true);
    try {
      const resData = await extractVacancyUrlRequest(trimmed, locale, t);
      const extracted = resData.extracted;
      openCreateDrawer(
        sortedColumns[0]?.id ?? 'saved',
        {
          companyName: extracted?.companyName?.trim() ?? '',
          roleTitle: extracted?.roleTitle?.trim() ?? '',
          location: extracted?.location?.trim() ?? '',
          salaryRange: extracted?.salaryRange?.trim() ?? '',
          jobUrl: extracted?.jobUrl?.trim() || trimmed,
          notes: mergeExtractedNotes(extracted),
        },
        Boolean(resData.partial),
      );
      setQuickUrl('');
      pushToast(
        resData.partial
          ? {
              title: t('applications.extractPartialTitle'),
              description: t('applications.extractPartialNotice'),
              tone: 'warning',
            }
          : {
              title: t('applications.extractSuccessTitle'),
              description: t('applications.extractSuccessDesc'),
              tone: 'success',
            },
      );
    } catch (err) {
      pushToast({
        title: t('applications.extractFailedTitle'),
        description:
          err instanceof Error ? err.message : t('applications.extractFailedFallback'),
        tone: 'error',
      });
    } finally {
      setQuickExtracting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await deleteApplicationRequest(deleteTarget.id, t);
      setApplications((prev) => prev.filter((a) => a.id !== deleteTarget.id));
      if (editingApp?.id === deleteTarget.id) {
        setDrawerOpen(false);
        setEditingApp(null);
      }
      pushToast({
        title: t('applications.removedToastTitle'),
        description: t('applications.removedToastDesc', {
          role: deleteTarget.roleTitle,
          company: deleteTarget.companyName,
        }),
        tone: 'success',
      });
      setDeleteTarget(null);
    } catch (err) {
      pushToast({
        title: t('applications.deleteFailedTitle'),
        description:
          err instanceof Error ? err.message : t('applications.deleteErrorFallback'),
        tone: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  return {
    quickUrl,
    setQuickUrl,
    quickUrlError,
    setQuickUrlError,
    quickExtracting,
    drawerOpen,
    setDrawerOpen,
    editingApp,
    drawerInitialDraft,
    drawerPartialNotice,
    columnModalOpen,
    setColumnModalOpen,
    columnModalFocusAdd,
    deleteTarget,
    setDeleteTarget,
    deleting,
    openCreateDrawer,
    openEditDrawer,
    openColumnManager,
    handleQuickExtractSubmit,
    handleConfirmDelete,
  };
}
