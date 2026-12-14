import { ConfirmDialog } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type {
  ApplicationPipelineColumn,
  CoverLetter,
  CVDocument,
  JobAnalysis,
  JobApplication,
} from '@/types';
import { ApplicationDossierDrawer } from './application-dossier-drawer';
import { ColumnManagerModal } from './column-manager-modal';
import type { ApplicationDossierDraft } from './dossier-helpers';

interface ApplicationsOverlaysProps {
  drawerOpen: boolean;
  onCloseDrawer: () => void;
  editingApp: JobApplication | null;
  drawerInitialDraft: Partial<ApplicationDossierDraft> | undefined;
  drawerPartialNotice: boolean;
  sortedColumns: ApplicationPipelineColumn[];
  cvs: CVDocument[];
  coverLetters: CoverLetter[];
  analyses: JobAnalysis[];
  onSaved: (app: JobApplication, created: boolean) => void;
  onRequestDelete: (app: JobApplication) => void;
  columnModalOpen: boolean;
  onCloseColumnModal: () => void;
  applications: JobApplication[];
  columnModalFocusAdd: boolean;
  onColumnsUpdated: (columns: ApplicationPipelineColumn[]) => void;
  deleteTarget: JobApplication | null;
  onCloseDelete: () => void;
  onConfirmDelete: () => void;
  deleting: boolean;
}

export function ApplicationsOverlays({
  drawerOpen,
  onCloseDrawer,
  editingApp,
  drawerInitialDraft,
  drawerPartialNotice,
  sortedColumns,
  cvs,
  coverLetters,
  analyses,
  onSaved,
  onRequestDelete,
  columnModalOpen,
  onCloseColumnModal,
  applications,
  columnModalFocusAdd,
  onColumnsUpdated,
  deleteTarget,
  onCloseDelete,
  onConfirmDelete,
  deleting,
}: ApplicationsOverlaysProps) {
  const { t } = useI18n();

  return (
    <>
      <ApplicationDossierDrawer
        open={drawerOpen}
        onClose={onCloseDrawer}
        application={editingApp}
        initialDraft={drawerInitialDraft}
        initialPartialNotice={drawerPartialNotice}
        columns={sortedColumns}
        cvs={cvs}
        coverLetters={coverLetters}
        analyses={analyses}
        onSaved={onSaved}
        onRequestDelete={onRequestDelete}
      />

      <ColumnManagerModal
        open={columnModalOpen}
        onClose={onCloseColumnModal}
        columns={sortedColumns}
        applications={applications}
        initialFocusAdd={columnModalFocusAdd}
        onColumnsUpdated={onColumnsUpdated}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={onCloseDelete}
        onConfirm={onConfirmDelete}
        title={t('applications.confirmDeleteTitle')}
        description={
          deleteTarget
            ? t('applications.confirmDeleteDesc', {
                role: deleteTarget.roleTitle,
                company: deleteTarget.companyName,
              })
            : ''
        }
        confirmLabel={t('applications.confirmDeleteButton')}
        cancelLabel={t('common.cancel')}
        destructive
        loading={deleting}
      />
    </>
  );
}
