import * as React from 'react';
import type { TemplateMetadata } from '@/types';
import {
  applyPaletteToDesignColors,
  type CVColorPaletteGroup,
  type CVColorPalettePreset,
} from '@/lib/templates';

export function useTemplatePreviewState(
  open: boolean,
  template: TemplateMetadata | null,
  hasRealProfileContent: boolean,
) {
  const [contentMode, setContentMode] = React.useState<'user' | 'sample'>(
    hasRealProfileContent ? 'user' : 'sample',
  );
  const [paperFormat, setPaperFormat] = React.useState<'A4' | 'Letter'>('A4');
  const [paletteId, setPaletteId] = React.useState<string>('default');
  const [paletteGroup, setPaletteGroup] = React.useState<'all' | CVColorPaletteGroup>('all');
  const [customPrimary, setCustomPrimary] = React.useState<string>('#1B4332');
  const [customAccent, setCustomAccent] = React.useState<string>('#2D6A4F');
  const [hasCustomColorOverride, setHasCustomColorOverride] = React.useState<boolean>(false);
  const [fontPairId, setFontPairId] = React.useState<string>('default');
  const [previewIcons, setPreviewIcons] = React.useState<boolean>(false);
  const [previewPhoto, setPreviewPhoto] = React.useState<boolean>(false);

  React.useEffect(() => {
    if (open && template) {
      setContentMode(hasRealProfileContent ? 'user' : 'sample');
      setPaperFormat('A4');
      setPaletteId('default');
      setPaletteGroup('all');
      setCustomPrimary(template.defaultDesign.colors.primary);
      setCustomAccent(template.defaultDesign.colors.accent);
      setHasCustomColorOverride(false);
      setFontPairId('default');
      setPreviewIcons(
        Boolean(
          template.defaultDesign.icons?.showContactIcons ||
            template.defaultDesign.icons?.showSectionIcons,
        ),
      );
      setPreviewPhoto(Boolean(template.defaultDesign.photoSettings?.enabled));
    }
  }, [open, template, hasRealProfileContent]);

  const selectDefaultPalette = () => {
    if (!template) return;
    setPaletteId('default');
    setHasCustomColorOverride(false);
    setCustomPrimary(template.defaultDesign.colors.primary);
    setCustomAccent(template.defaultDesign.colors.accent);
  };

  const selectPalette = (pal: CVColorPalettePreset, isDarkTemplate: boolean) => {
    if (!template) return;
    setPaletteId(pal.id);
    setHasCustomColorOverride(false);
    const applied = applyPaletteToDesignColors(
      template.defaultDesign.colors,
      pal,
      isDarkTemplate,
    );
    setCustomPrimary(applied.primary);
    setCustomAccent(applied.accent);
  };

  const updateCustomColor = (
    field: 'primary' | 'accent',
    hex: string,
    presetColors: { primary: string; accent: string },
  ) => {
    if (field === 'primary') {
      setCustomPrimary(hex);
      if (!hasCustomColorOverride) setCustomAccent(presetColors.accent);
    } else {
      setCustomAccent(hex);
      if (!hasCustomColorOverride) setCustomPrimary(presetColors.primary);
    }
    setHasCustomColorOverride(true);
  };

  return {
    contentMode,
    setContentMode,
    paperFormat,
    setPaperFormat,
    paletteId,
    paletteGroup,
    setPaletteGroup,
    customPrimary,
    customAccent,
    hasCustomColorOverride,
    fontPairId,
    setFontPairId,
    previewIcons,
    setPreviewIcons,
    previewPhoto,
    setPreviewPhoto,
    selectDefaultPalette,
    selectPalette,
    updateCustomColor,
  };
}
