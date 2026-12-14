import * as React from 'react';
import { Save } from 'lucide-react';
import type { CareerProfile, CustomCVTemplate } from '@/types';
import { getLocalizedSampleProfile } from '@/lib/templates';
import { useI18n } from '@/lib/i18n';
import { Button, Dialog, ErrorBanner } from '@/components/ui';
import { AiStudioComposer } from './ai-studio-composer';
import { AiStudioPreviewStage } from './ai-studio-stage';
import { AiStudioTweaksPanel } from './ai-studio-tweaks';
import { useAiTemplateStudio } from './use-ai-template-studio';

export interface AiTemplateStudioModalProps {
  open: boolean;
  onClose: () => void;
  userProfile: CareerProfile | null;
  hasRealProfileContent: boolean;
  highlightClone?: boolean;
  onSaved: (template: CustomCVTemplate) => void;
  onSavedAndUse: (template: CustomCVTemplate) => void | Promise<void>;
}

export function AiTemplateStudioModal({
  open,
  onClose,
  userProfile,
  hasRealProfileContent,
  highlightClone = false,
  onSaved,
  onSavedAndUse,
}: AiTemplateStudioModalProps) {
  const { locale, t } = useI18n();
  const studio = useAiTemplateStudio({ open, onClose, onSaved, onSavedAndUse });

  const localizedSampleProfile = React.useMemo(
    () => getLocalizedSampleProfile(locale),
    [locale],
  );
  const previewProfile =
    hasRealProfileContent && userProfile ? userProfile : localizedSampleProfile;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('templates.aiStudio.title')}
      description={t('templates.aiStudio.description')}
      size="xl"
      closeDisabled={studio.savingMode !== null}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={studio.savingMode !== null}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="secondary"
            disabled={!studio.draft || studio.generating || studio.polishing}
            loading={studio.savingMode === 'save'}
            onClick={() => void studio.handleSave(false)}
            leftIcon={<Save className="h-4 w-4" aria-hidden="true" />}
          >
            {t('templates.aiStudio.saveToMyTemplates')}
          </Button>
          <Button
            variant="primary"
            disabled={!studio.draft || studio.generating || studio.polishing}
            loading={studio.savingMode === 'use'}
            onClick={() => void studio.handleSave(true)}
          >
            {t('templates.aiStudio.saveLocallyAndUse')}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {studio.error && (
          <ErrorBanner
            message={studio.error}
            onRetry={
              studio.lastPrompt
                ? () =>
                    void studio.generatePreview(
                      studio.lastPrompt!.prompt,
                      studio.lastPrompt!.role,
                    )
                : () => studio.setError(null)
            }
            retryLabel={
              studio.lastPrompt ? t('common.retry') : t('templates.aiStudio.dismiss')
            }
          />
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,350px)_minmax(0,1fr)] gap-4 items-start">
          <div className="space-y-2.5 min-w-0">
            <AiStudioComposer
              prompt={studio.prompt}
              onPromptChange={studio.setPrompt}
              lastPromptPrompt={studio.lastPrompt?.prompt ?? null}
              referenceImages={studio.referenceImages}
              onReferenceImagesChange={studio.handleReferenceImagesChange}
              hasDraft={Boolean(studio.draft)}
              generating={studio.generating}
              polishing={studio.polishing}
              savingMode={studio.savingMode}
              busy={studio.busy}
              isVariationActive={
                studio.activeVersionIdx > 0 && Boolean(studio.versions[0]?.isExactClone)
              }
              onSelectExactClone={() => studio.selectVersion(0)}
              onDeepPolish={() => void studio.handleDeepPolish()}
              onSubmit={studio.handleFormSubmit}
              highlightClone={highlightClone}
            />

            <AiStudioTweaksPanel
              draft={studio.draft}
              templateName={studio.templateName}
              onTemplateNameChange={studio.setTemplateName}
              paletteGroup={studio.paletteGroup}
              onPaletteGroupChange={studio.setPaletteGroup}
              activePalette={studio.activePalette}
              onSelectPalette={studio.handlePaletteSelect}
              onCustomColorChange={studio.handleCustomColorChange}
              activeFontPairId={studio.activeFontPairId}
              quickFontPairings={studio.quickFontPairings}
              onFontPairChange={studio.handleFontPairChange}
              onSingleFontChange={studio.handleSingleFontChange}
              busy={studio.busy}
            />
          </div>

          <AiStudioPreviewStage
            draft={studio.draft}
            templateName={studio.templateName}
            generating={studio.generating}
            isImageClone={studio.referenceImages.length > 0}
            cloneStage={studio.cloneStage}
            density={studio.density}
            onDensityChange={studio.handleDensityChange}
            busy={studio.busy}
            hasRealProfileContent={hasRealProfileContent}
            previewProfile={previewProfile}
            versions={studio.versions}
            activeVersionIdx={studio.activeVersionIdx}
            onSelectVersion={studio.selectVersion}
          />
        </div>
      </div>
    </Dialog>
  );
}
