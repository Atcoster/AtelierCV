import type { CVColorPalettePreset } from './palettes/types';
import { ARCHIVAL_BOTANICAL_PALETTES } from './palettes/archival-botanical';
import { OCEAN_EDITORIAL_PALETTES } from './palettes/ocean-editorial';
import { LUXE_BOLD_PALETTES } from './palettes/luxe-bold';

export {
  CV_COLOR_PALETTE_GROUPS,
  type CVColorPaletteGroup,
  type CVColorPaletteGroupMeta,
  type CVColorPalettePreset,
} from './palettes/types';
export {
  applyPaletteToDesignColors,
  isDarkBackgroundColor,
} from './palettes/color-utils';

export const CV_COLOR_PALETTES: CVColorPalettePreset[] = [
  ...ARCHIVAL_BOTANICAL_PALETTES,
  ...OCEAN_EDITORIAL_PALETTES,
  ...LUXE_BOLD_PALETTES,
];

export function getColorPaletteById(id: string): CVColorPalettePreset | undefined {
  return CV_COLOR_PALETTES.find((palette) => palette.id === id);
}
