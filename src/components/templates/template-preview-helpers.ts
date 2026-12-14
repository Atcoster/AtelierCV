import * as React from 'react';
import type { CVDesignConfig, TemplateMetadata } from '@/types';
import type { AppLocale } from '@/lib/i18n';
import {
  applyPaletteToDesignColors,
  getColorPaletteById,
  isDarkBackgroundColor,
} from '@/lib/templates';
import { getPaperSize } from './template-shared';
import { PREVIEW_FONT_PAIRINGS } from './template-preview-fonts';

export { PREVIEW_FONT_PAIRINGS };

export function useStageAvailableWidth(
  open: boolean,
  hasTemplate: boolean,
  stageRef: React.RefObject<HTMLDivElement | null>,
): number {
  const [stageAvailableWidth, setStageAvailableWidth] = React.useState<number>(480);

  React.useEffect(() => {
    if (!open || !hasTemplate) return;
    const el = stageRef.current;
    if (!el) return;

    const updateWidth = () => {
      const computed = window.getComputedStyle(el);
      const horizontalPadding =
        (parseFloat(computed.paddingLeft) || 0) +
        (parseFloat(computed.paddingRight) || 0);
      const next = Math.floor(el.clientWidth - horizontalPadding - 4);
      if (next > 0) {
        setStageAvailableWidth((prev) => (prev === next ? prev : next));
      }
    };

    updateWidth();
    const rafId = window.requestAnimationFrame(updateWidth);

    if (typeof ResizeObserver === 'undefined') {
      return () => window.cancelAnimationFrame(rafId);
    }

    const observer = new ResizeObserver(() => {
      updateWidth();
    });
    observer.observe(el);
    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [open, hasTemplate, stageRef]);

  return stageAvailableWidth;
}

export function getTemplateStylingCapabilities(template: TemplateMetadata) {
  const hasTemplateIcons =
    !template.defaultDesign.atsFriendlyMode &&
    Boolean(
      template.defaultDesign.icons?.showContactIcons ||
        template.defaultDesign.icons?.showSectionIcons ||
        (template.defaultDesign.icons?.style &&
          template.defaultDesign.icons.style !== 'none'),
    );
  const hasTemplatePortrait =
    !template.defaultDesign.atsFriendlyMode &&
    template.supportsPhoto &&
    template.recommendedPhotoFrame !== 'none' &&
    Boolean(template.defaultDesign.photoSettings?.enabled);
  return {
    hasTemplateIcons,
    hasTemplatePortrait,
    showLiveStyling: hasTemplateIcons || hasTemplatePortrait,
  };
}

export function computePreviewDesign({
  template,
  locale,
  paperFormat,
  paletteId,
  customPrimary,
  customAccent,
  hasCustomColorOverride,
  fontPairId,
  previewIcons,
  previewPhoto,
}: {
  template: TemplateMetadata;
  locale: AppLocale;
  paperFormat: 'A4' | 'Letter';
  paletteId: string;
  customPrimary: string;
  customAccent: string;
  hasCustomColorOverride: boolean;
  fontPairId: string;
  previewIcons: boolean;
  previewPhoto: boolean;
}) {
  const { hasTemplateIcons, hasTemplatePortrait, showLiveStyling } =
    getTemplateStylingCapabilities(template);
  const paperSize = getPaperSize(paperFormat);
  const isDarkTemplate = isDarkBackgroundColor(template.defaultDesign.colors.background);
  const selectedPalette =
    paletteId !== 'default' ? getColorPaletteById(paletteId) : undefined;
  const presetColors = selectedPalette
    ? applyPaletteToDesignColors(
        template.defaultDesign.colors,
        selectedPalette,
        isDarkTemplate,
      )
    : template.defaultDesign.colors;

  const nextColors = hasCustomColorOverride
    ? { ...presetColors, primary: customPrimary, accent: customAccent }
    : presetColors;

  const selectedFontPair = PREVIEW_FONT_PAIRINGS.find((f) => f.id === fontPairId);
  const nextTypography =
    selectedFontPair && selectedFontPair.id !== 'default'
      ? {
          ...template.defaultDesign.typography,
          headingFont: selectedFontPair.headingFont,
          bodyFont: selectedFontPair.bodyFont,
        }
      : template.defaultDesign.typography;

  const previewDesign: CVDesignConfig = {
    ...template.defaultDesign,
    documentLocale: locale,
    paperSize,
    colors: nextColors,
    typography: nextTypography,
    photoSettings: hasTemplatePortrait
      ? {
          ...template.defaultDesign.photoSettings,
          enabled: previewPhoto,
          borderColor:
            paletteId !== 'default' || hasCustomColorOverride
              ? nextColors.accent
              : template.defaultDesign.photoSettings.borderColor,
          frame:
            previewPhoto && template.defaultDesign.photoSettings.frame === 'none'
              ? template.recommendedPhotoFrame !== 'none'
                ? template.recommendedPhotoFrame
                : 'circle'
              : template.defaultDesign.photoSettings.frame,
        }
      : template.defaultDesign.photoSettings,
    icons: hasTemplateIcons
      ? {
          ...template.defaultDesign.icons,
          style: previewIcons
            ? template.defaultDesign.icons.style === 'none'
              ? 'filled-badge'
              : template.defaultDesign.icons.style
            : 'none',
          showContactIcons: previewIcons,
          showSectionIcons: previewIcons,
        }
      : template.defaultDesign.icons,
  };

  return {
    paperSize,
    isDarkTemplate,
    selectedPalette,
    presetColors,
    nextColors,
    nextTypography,
    hasTemplateIcons,
    hasTemplatePortrait,
    showLiveStyling,
    previewDesign,
  };
}
