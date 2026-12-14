import * as React from 'react';
import { ArrowUpRight, Star } from 'lucide-react';
import type { CareerProfile, CVDesignConfig, PaperFormat, TemplateMetadata } from '@/types';
import { getLocalizedSampleProfile } from '@/lib/templates';
import { Button, Dialog } from '@/components/ui';
import { mmToPx } from '@/components/cv-renderer';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { getLocalizedPaletteName, getLocalizedTemplateTagline, getTemplateGalleryCopy } from './template-i18n';
import { computePreviewDesign, useStageAvailableWidth } from './template-preview-helpers';
import { TemplatePreviewRail } from './template-preview-rail';
import { TemplatePreviewStage, TemplatePreviewToolbar } from './template-preview-stage';
import { useTemplatePreviewState } from './use-template-preview-state';

export interface TemplatePreviewModalProps {
  template: TemplateMetadata | null;
  open: boolean;
  onClose: () => void;
  userProfile: CareerProfile | null;
  hasRealProfileContent: boolean;
  isFavorite: boolean;
  onToggleFavorite: (templateId: string) => void;
  onUseTemplate: (
    template: TemplateMetadata,
    paperFormat: PaperFormat,
    customDesign?: CVDesignConfig,
  ) => void;
}

export function TemplatePreviewModal({
  template,
  open,
  onClose,
  userProfile,
  hasRealProfileContent,
  isFavorite,
  onToggleFavorite,
  onUseTemplate,
}: TemplatePreviewModalProps) {
  const { locale, t } = useI18n();
  const copy = getTemplateGalleryCopy(locale);
  const stageRef = React.useRef<HTMLDivElement>(null);

  const state = useTemplatePreviewState(open, template, hasRealProfileContent);
  const stageAvailableWidth = useStageAvailableWidth(open, Boolean(template), stageRef);
  const localizedSampleProfile = React.useMemo(
    () => getLocalizedSampleProfile(locale),
    [locale],
  );

  if (!template) return null;

  const activeProfile =
    state.contentMode === 'user' && userProfile ? userProfile : localizedSampleProfile;

  const computed = computePreviewDesign({
    template,
    locale,
    paperFormat: state.paperFormat,
    paletteId: state.paletteId,
    customPrimary: state.customPrimary,
    customAccent: state.customAccent,
    hasCustomColorOverride: state.hasCustomColorOverride,
    fontPairId: state.fontPairId,
    previewIcons: state.previewIcons,
    previewPhoto: state.previewPhoto,
  });

  const activePaletteLabel = state.hasCustomColorOverride
    ? t('templates.paletteGroups.customLabel')
    : computed.selectedPalette
      ? getLocalizedPaletteName(computed.selectedPalette.id, computed.selectedPalette.label, locale)
      : copy.templateDefault;

  const scale = Math.max(
    0.25,
    Math.min(1, stageAvailableWidth / mmToPx(computed.paperSize.widthMm)),
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={template.name}
      description={getLocalizedTemplateTagline(template, locale)}
      size="xl"
      footer={
        <>
          <Button
            variant="outline"
            onClick={() => onToggleFavorite(template.id)}
            leftIcon={
              <Star
                className={cn(
                  'h-4 w-4',
                  isFavorite && 'fill-current text-[var(--semantic-warning)]',
                )}
                aria-hidden="true"
              />
            }
          >
            {isFavorite ? copy.savedInFavorites : copy.saveFavorite}
          </Button>
          <Button
            variant="primary"
            onClick={() => onUseTemplate(template, state.paperFormat, computed.previewDesign)}
            rightIcon={<ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
          >
            {copy.useThisTemplate}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <TemplatePreviewToolbar
          contentMode={state.contentMode}
          onContentModeChange={state.setContentMode}
          hasRealProfileContent={hasRealProfileContent}
          paperFormat={state.paperFormat}
          onPaperFormatChange={state.setPaperFormat}
        />

        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_292px] gap-5 items-start">
          <TemplatePreviewStage
            stageRef={stageRef}
            profile={activeProfile}
            design={computed.previewDesign}
            scale={scale}
          />
          <TemplatePreviewRail
            template={template}
            nextColors={computed.nextColors}
            nextTypography={computed.nextTypography}
            paletteId={state.paletteId}
            paletteGroup={state.paletteGroup}
            onPaletteGroupChange={state.setPaletteGroup}
            hasCustomColorOverride={state.hasCustomColorOverride}
            activePaletteLabel={activePaletteLabel}
            onSelectDefaultPalette={state.selectDefaultPalette}
            onSelectPalette={(pal) => state.selectPalette(pal, computed.isDarkTemplate)}
            onCustomColorChange={(field, hex) =>
              state.updateCustomColor(field, hex, computed.presetColors)
            }
            fontPairId={state.fontPairId}
            onFontPairChange={state.setFontPairId}
            showLiveStyling={computed.showLiveStyling}
            hasTemplateIcons={computed.hasTemplateIcons}
            hasTemplatePortrait={computed.hasTemplatePortrait}
            previewIcons={state.previewIcons}
            onPreviewIconsChange={state.setPreviewIcons}
            previewPhoto={state.previewPhoto}
            onPreviewPhotoChange={state.setPreviewPhoto}
          />
        </div>
      </div>
    </Dialog>
  );
}
