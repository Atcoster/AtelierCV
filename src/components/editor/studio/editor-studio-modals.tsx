import { PhotoStudioModal } from '@/components/cv-renderer';
import { useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { ExportPreviewModal } from '../export-preview-modal';
import { SwitchTemplateModal } from '../switch-template-modal';
import { TranslateCvModal } from '../modals/translate-cv-modal';
import type { EditorSnapshotState } from '../types/editor-types';

export interface EditorStudioModalsProps {
  cvId: string;
  present: EditorSnapshotState;
  photoStudioOpen: boolean;
  exportOpen: boolean;
  switchTemplateOpen: boolean;
  translateOpen: boolean;
  onClosePhotoStudio: () => void;
  onCloseExport: () => void;
  onCloseSwitchTemplate: () => void;
  onCloseTranslate: () => void;
  onUpdateSnapshot: (
    updater: (cur: EditorSnapshotState) => EditorSnapshotState,
  ) => void;
  onEnsureSaved: () => Promise<boolean>;
}

export function EditorStudioModals({
  cvId,
  present,
  photoStudioOpen,
  exportOpen,
  switchTemplateOpen,
  translateOpen,
  onClosePhotoStudio,
  onCloseExport,
  onCloseSwitchTemplate,
  onCloseTranslate,
  onUpdateSnapshot,
  onEnsureSaved,
}: EditorStudioModalsProps) {
  const { t } = useI18n();
  const { pushToast } = useToast();

  return (
    <>
      <PhotoStudioModal
        open={photoStudioOpen}
        onClose={onClosePhotoStudio}
        photoConfig={present.profileSnapshot.personalDetails.photoConfig}
        photoSettings={present.designConfig.photoSettings}
        onSave={({ photoConfig, photoSettings }) => {
          onUpdateSnapshot((cur) => ({
            ...cur,
            profileSnapshot: {
              ...cur.profileSnapshot,
              personalDetails: {
                ...cur.profileSnapshot.personalDetails,
                photoConfig,
              },
            },
            designConfig: {
              ...cur.designConfig,
              photoSettings: photoSettings ?? cur.designConfig.photoSettings,
            },
          }));
          onClosePhotoStudio();
        }}
      />

      <ExportPreviewModal
        open={exportOpen}
        onClose={onCloseExport}
        cvId={cvId}
        cvTitle={present.title}
        profile={present.profileSnapshot}
        design={present.designConfig}
        onDesignChange={(nextDesign) =>
          onUpdateSnapshot((cur) => ({ ...cur, designConfig: nextDesign }))
        }
        onEnsureSaved={onEnsureSaved}
      />

      <SwitchTemplateModal
        open={switchTemplateOpen}
        onClose={onCloseSwitchTemplate}
        profile={present.profileSnapshot}
        currentDesign={present.designConfig}
        onSelectTemplate={(templateId, nextDesign) => {
          onUpdateSnapshot((cur) => ({
            ...cur,
            templateId,
            designConfig: nextDesign,
          }));
          pushToast({
            tone: 'success',
            title: t('editor.templateSwitchedTitle'),
            description: t('editor.templateSwitchedDesc'),
          });
        }}
      />

      <TranslateCvModal
        open={translateOpen}
        onClose={onCloseTranslate}
        cvId={cvId}
        currentLocale={present.designConfig.documentLocale ?? 'en'}
        onEnsureSaved={onEnsureSaved}
      />
    </>
  );
}
