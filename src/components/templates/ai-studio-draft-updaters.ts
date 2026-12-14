import * as React from 'react';
import {
  applyPaletteToDesignColors,
  isDarkBackgroundColor,
  type CVColorPalettePreset,
} from '@/lib/templates';
import {
  analyzeReferenceImageFile,
  MAX_REFERENCE_IMAGES,
  type ReferenceImageItem,
} from './reference-image-analyzer';
import type { GeneratedTemplateDraft, QuickFontPairing } from './ai-studio-helpers';

export function useReferenceImagePaste({
  open,
  onImagesAdded,
  onError,
}: {
  open: boolean;
  onImagesAdded: (items: ReferenceImageItem[]) => void;
  onError: () => void;
}) {
  React.useEffect(() => {
    if (!open) return;
    const handlePaste = (e: ClipboardEvent) => {
      const items = Array.from(e.clipboardData?.items ?? []);
      const imageFiles = items
        .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
        .map((item) => item.getAsFile())
        .filter((file): file is File => Boolean(file));
      if (imageFiles.length === 0) return;
      e.preventDefault();
      void Promise.all(
        imageFiles.slice(0, MAX_REFERENCE_IMAGES).map((file) => analyzeReferenceImageFile(file)),
      )
        .then(onImagesAdded)
        .catch(onError);
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [open, onImagesAdded, onError]);
}

export function applyPaletteToDraft(
  draft: GeneratedTemplateDraft,
  palette: CVColorPalettePreset,
): GeneratedTemplateDraft {
  const isDarkCanvas = isDarkBackgroundColor(draft.designConfig.colors.background);
  const nextColors = applyPaletteToDesignColors(draft.designConfig.colors, palette, isDarkCanvas);
  return {
    ...draft,
    designConfig: {
      ...draft.designConfig,
      colors: nextColors,
      photoSettings: { ...draft.designConfig.photoSettings, borderColor: nextColors.accent },
    },
  };
}

export function applyCustomColorToDraft(
  draft: GeneratedTemplateDraft,
  field: 'primary' | 'accent',
  hex: string,
): GeneratedTemplateDraft {
  return {
    ...draft,
    designConfig: {
      ...draft.designConfig,
      colors: { ...draft.designConfig.colors, [field]: hex },
      photoSettings:
        field === 'accent'
          ? { ...draft.designConfig.photoSettings, borderColor: hex }
          : draft.designConfig.photoSettings,
    },
  };
}

export function applyFontPairToDraft(
  draft: GeneratedTemplateDraft,
  pair: QuickFontPairing,
): GeneratedTemplateDraft {
  return {
    ...draft,
    designConfig: {
      ...draft.designConfig,
      typography: {
        ...draft.designConfig.typography,
        headingFont: pair.headingFont,
        bodyFont: pair.bodyFont,
      },
    },
  };
}

export function applySingleFontToDraft(
  draft: GeneratedTemplateDraft,
  field: 'headingFont' | 'bodyFont',
  font: string,
): GeneratedTemplateDraft {
  return {
    ...draft,
    designConfig: {
      ...draft.designConfig,
      typography: {
        ...draft.designConfig.typography,
        [field]: font,
      },
    },
  };
}
