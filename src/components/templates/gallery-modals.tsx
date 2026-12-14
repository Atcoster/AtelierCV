import type {
  CareerProfile,
  CustomCVTemplate,
  TemplateMetadata,
} from '@/types';
import { useI18n } from '@/lib/i18n';
import { ConfirmDialog } from '@/components/ui';
import { AiTemplateStudioModal } from './ai-template-studio-modal';
import { TemplateCompareModal } from './template-compare-modal';
import { TemplatePreviewModal } from './template-preview-modal';
import { customTemplateToMetadata } from './template-shared';
import { UseTemplateModal } from './use-template-modal';
import type { UseTemplateTarget } from './use-templates-gallery';

export interface TemplatesGalleryModalsProps {
  initialProfile: CareerProfile | null;
  hasRealContent: boolean;
  activeCardProfile: CareerProfile;
  favoriteIds: string[];
  customTemplates: CustomCVTemplate[];
  compareTemplates: TemplateMetadata[];
  aiStudioOpen: boolean;
  onCloseAiStudio: () => void;
  onCustomSaved: (created: CustomCVTemplate) => void;
  onCustomSavedAndUse: (created: CustomCVTemplate, asMetadata: TemplateMetadata) => void;
  deleteTarget: CustomCVTemplate | null;
  deletingCustom: boolean;
  onCloseDelete: () => void;
  onConfirmDelete: () => void;
  previewTarget: TemplateMetadata | null;
  onClosePreview: () => void;
  onToggleFavorite: (templateId: string) => void;
  onSelectUseFromPreview: (target: UseTemplateTarget) => void;
  compareOpen: boolean;
  onCloseCompare: () => void;
  onRemoveFromCompare: (id: string) => void;
  onUseFromCompare: (tpl: TemplateMetadata) => void;
  useTarget: UseTemplateTarget | null;
  onCloseUse: () => void;
}

export function TemplatesGalleryModals(props: TemplatesGalleryModalsProps) {
  const { t } = useI18n();

  return (
    <>
      <AiTemplateStudioModal
        open={props.aiStudioOpen}
        onClose={props.onCloseAiStudio}
        userProfile={props.initialProfile}
        hasRealProfileContent={props.hasRealContent}
        onSaved={props.onCustomSaved}
        onSavedAndUse={(created) =>
          props.onCustomSavedAndUse(created, customTemplateToMetadata(created, t))
        }
      />

      <ConfirmDialog
        open={Boolean(props.deleteTarget)}
        onClose={props.onCloseDelete}
        onConfirm={props.onConfirmDelete}
        title={t('templates.deleteCustomDialogTitle')}
        description={
          props.deleteTarget
            ? t('templates.deleteCustomDialogDesc', { name: props.deleteTarget.name })
            : ''
        }
        confirmLabel={t('templates.deleteTemplateConfirm')}
        cancelLabel={t('common.cancel')}
        destructive={true}
        loading={props.deletingCustom}
      />

      <TemplatePreviewModal
        template={props.previewTarget}
        open={Boolean(props.previewTarget)}
        onClose={props.onClosePreview}
        userProfile={props.initialProfile}
        hasRealProfileContent={props.hasRealContent}
        isFavorite={props.previewTarget ? props.favoriteIds.includes(props.previewTarget.id) : false}
        onToggleFavorite={props.onToggleFavorite}
        onUseTemplate={(tpl, paperFormat, customDesign) => {
          const isCustom = props.customTemplates.some((c) => c.id === tpl.id);
          props.onSelectUseFromPreview({
            template: tpl,
            paperFormat,
            customDesign: customDesign ?? tpl.defaultDesign,
            isCustomTemplate: isCustom,
          });
        }}
      />

      <TemplateCompareModal
        templates={props.compareTemplates}
        open={props.compareOpen}
        onClose={props.onCloseCompare}
        previewProfile={props.activeCardProfile}
        onRemoveFromCompare={props.onRemoveFromCompare}
        onUseTemplate={props.onUseFromCompare}
      />

      <UseTemplateModal
        template={props.useTarget?.template ?? null}
        open={Boolean(props.useTarget)}
        onClose={props.onCloseUse}
        userProfile={props.initialProfile}
        hasRealProfileContent={props.hasRealContent}
        initialPaperFormat={props.useTarget?.paperFormat ?? 'A4'}
        initialDesignOverride={props.useTarget?.customDesign}
        isCustomTemplate={Boolean(props.useTarget?.isCustomTemplate)}
      />
    </>
  );
}
