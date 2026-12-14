import type { CoverLetter, CustomCoverLetterTemplate } from '@/types';
import { ConfirmDialog } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CoverLetterTemplate } from '@/lib/templates/cover-letter-templates';
import { CoverLetterPreviewModal } from '../cover-letter-preview-modal';
import { CoverLetterTemplateModal } from '../cover-letter-template-modal';

export interface CoverLettersModalsProps {
  previewTemplate: CoverLetterTemplate | null;
  onClosePreview: () => void;
  onUsePreviewTemplate: (template: CoverLetterTemplate, accentColor: string) => void;
  templateModalOpen: boolean;
  onCloseTemplateModal: () => void;
  onTemplateCreated: (template: CustomCoverLetterTemplate) => void;
  deleteTarget: CoverLetter | null;
  deleting: boolean;
  onCloseDelete: () => void;
  onConfirmDelete: () => void;
  deleteTemplateTarget: CustomCoverLetterTemplate | null;
  deletingTemplate: boolean;
  onCloseDeleteTemplate: () => void;
  onConfirmDeleteTemplate: () => void;
}

/**
 * Preview, AI Template Studio, and destructive confirmation dialogs for CoverLettersListClient.
 */
export function CoverLettersModals({
  previewTemplate,
  onClosePreview,
  onUsePreviewTemplate,
  templateModalOpen,
  onCloseTemplateModal,
  onTemplateCreated,
  deleteTarget,
  deleting,
  onCloseDelete,
  onConfirmDelete,
  deleteTemplateTarget,
  deletingTemplate,
  onCloseDeleteTemplate,
  onConfirmDeleteTemplate,
}: CoverLettersModalsProps) {
  const { t } = useI18n();

  return (
    <>
      <CoverLetterPreviewModal
        template={previewTemplate}
        open={Boolean(previewTemplate)}
        onClose={onClosePreview}
        onUseTemplate={onUsePreviewTemplate}
      />

      <CoverLetterTemplateModal
        open={templateModalOpen}
        onClose={onCloseTemplateModal}
        onCreated={onTemplateCreated}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={onCloseDelete}
        onConfirm={onConfirmDelete}
        title={t('coverLetters.deleteConfirmTitle')}
        description={
          deleteTarget
            ? t('coverLetters.deleteConfirmDesc', { title: deleteTarget.title })
            : ''
        }
        confirmLabel={t('coverLetters.deleteConfirmButton')}
        destructive
        loading={deleting}
      />

      <ConfirmDialog
        open={Boolean(deleteTemplateTarget)}
        onClose={onCloseDeleteTemplate}
        onConfirm={onConfirmDeleteTemplate}
        title={t('coverLetters.deleteTemplateConfirmTitle')}
        description={
          deleteTemplateTarget
            ? t('coverLetters.deleteTemplateConfirmDesc', {
                name: deleteTemplateTarget.name,
              })
            : ''
        }
        confirmLabel={t('coverLetters.deleteTemplateConfirmButton')}
        destructive
        loading={deletingTemplate}
      />
    </>
  );
}
