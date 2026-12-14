import { Check, Eye, Sparkles } from 'lucide-react';
import type { CustomCoverLetterTemplate } from '@/types';
import { Button, Dialog } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import {
  getLocalizedCoverLetterLayoutLabel,
  getLocalizedCoverLetterToneLabel,
} from '@/lib/templates/cover-letter-templates';
import { TemplateStudioFormPane } from './template-studio/template-studio-form-pane';
import { TemplateStudioPreviewPane } from './template-studio/template-studio-preview-pane';
import { useTemplateStudio } from './template-studio/use-template-studio';

export interface CoverLetterTemplateModalProps {
  open: boolean;
  onClose: () => void;
  onCreated: (template: CustomCoverLetterTemplate) => void;
}

/**
 * AI Template Studio dialog for designing, previewing, and saving custom cover letter styles.
 */
export function CoverLetterTemplateModal({
  open,
  onClose,
  onCreated,
}: CoverLetterTemplateModalProps) {
  const { t } = useI18n();
  const studio = useTemplateStudio({ open, onClose, onCreated });

  const localizedLayoutLabel = getLocalizedCoverLetterLayoutLabel(
    studio.liveDraft.layoutStyle,
    studio.locale,
  );
  const localizedToneLabel = getLocalizedCoverLetterToneLabel(
    studio.liveDraft.tone,
    studio.locale,
  );

  return (
    <Dialog
      open={open}
      onClose={() => !studio.busyAction && onClose()}
      title={t('coverLetters.studioModalTitle')}
      description={t('coverLetters.studioModalDesc')}
      size="xl"
      closeDisabled={Boolean(studio.busyAction)}
      footer={
        <>
          <Button
            variant="outline"
            disabled={Boolean(studio.busyAction)}
            onClick={onClose}
          >
            {t('common.cancel')}
          </Button>
          {studio.aiPreview ? (
            <Button
              type="button"
              variant="primary"
              loading={studio.busyAction === 'save'}
              disabled={Boolean(studio.busyAction) && studio.busyAction !== 'save'}
              onClick={studio.handleSavePreviewed}
              leftIcon={<Check className="h-4 w-4" aria-hidden="true" />}
            >
              {t('coverLetters.savePreviewedButton')}
            </Button>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                loading={studio.busyAction === 'preview'}
                disabled={Boolean(studio.busyAction) && studio.busyAction !== 'preview'}
                onClick={studio.handlePreviewOnly}
                leftIcon={<Eye className="h-4 w-4" aria-hidden="true" />}
              >
                {t('coverLetters.previewFirstButton')}
              </Button>
              <Button
                type="submit"
                form="ai-cl-template-form"
                variant="primary"
                loading={studio.busyAction === 'generate-save'}
                disabled={
                  Boolean(studio.busyAction) && studio.busyAction !== 'generate-save'
                }
                leftIcon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
              >
                {t('coverLetters.generateAndSaveButton')}
              </Button>
            </>
          )}
        </>
      }
    >
      <form
        id="ai-cl-template-form"
        onSubmit={studio.handleGenerateAndSave}
        className="grid grid-cols-1 lg:grid-cols-12 gap-5"
      >
        <TemplateStudioFormPane
          error={studio.error}
          prompt={studio.prompt}
          targetRole={studio.targetRole}
          toneOverride={studio.toneOverride}
          aiPreview={studio.aiPreview}
          onPromptChange={studio.setPrompt}
          onTargetRoleChange={studio.setTargetRole}
          onToneOverrideChange={studio.setToneOverride}
          onSelectVibeChip={studio.applyVibeChip}
        />

        <TemplateStudioPreviewPane
          hasAiPreview={Boolean(studio.aiPreview)}
          liveDraft={studio.liveDraft}
          livePreviewSpec={studio.livePreviewSpec}
          localizedLayoutLabel={localizedLayoutLabel}
          localizedToneLabel={localizedToneLabel}
        />
      </form>
    </Dialog>
  );
}
