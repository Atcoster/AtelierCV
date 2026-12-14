import type { CVColorConfig, UniversalCloneSpec } from '@/types';
import { SAFE_SVG_PATH_RE } from '@/types';

const ROLE_ORDER = ['background', 'surface', 'primary', 'accent'] as const;
const STRICT_HEX_RE = /^#[0-9A-Fa-f]{6}$/;
const FALLBACK_HEX: Record<'primary' | 'accent' | 'surface' | 'background', string> = {
  background: '#FFFFFF',
  surface: '#F8FAFC',
  primary: '#1E293B',
  accent: '#D97706',
};

function resolveRoleHex(role: 'primary' | 'accent' | 'surface' | 'background', colors: CVColorConfig): string {
  const candidate = colors[role];
  return STRICT_HEX_RE.test(candidate) ? candidate : FALLBACK_HEX[role];
}

function buildSvgDataUri(svg: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** Builds Page 1 and continuation Page 2+ sanitized SVG data-URI backdrops from traced vector shapes. */
export function buildUniversalBackdropImages(params: {
  spec?: UniversalCloneSpec;
  colors: CVColorConfig;
  showDecorations: boolean;
}): { pageBackgroundImage?: string; continuationPageBackgroundImage?: string } {
  const { spec, colors, showDecorations } = params;
  if (!spec || !showDecorations || spec.shapes.length === 0) {
    return { pageBackgroundImage: undefined, continuationPageBackgroundImage: undefined };
  }

  const viewBoxW = Math.max(200, Math.min(2000, Math.round(spec.viewBoxW || 1000)));
  const viewBoxH = Math.max(200, Math.min(3000, Math.round(spec.viewBoxH || 1414)));

  const ordered = [...spec.shapes]
    .filter((s) => SAFE_SVG_PATH_RE.test(s.d))
    .sort((a, b) => ROLE_ORDER.indexOf(a.role) - ROLE_ORDER.indexOf(b.role));

  const renderPaths = (list: typeof ordered) =>
    list
      .map(
        (shape) =>
          `<path d="${shape.d}" fill="${resolveRoleHex(shape.role, colors)}" fill-rule="evenodd"/>`,
      )
      .join('');

  const page1Svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewBoxW} ${viewBoxH}" preserveAspectRatio="none">${renderPaths(ordered)}</svg>`;

  const contShapes = ordered.filter((s) => s.repeatOnContinuation);
  // Emit a transparent SVG on continuation pages when no shapes repeat so Page 1 banners never leak onto Page 2+
  const contSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${viewBoxW} ${viewBoxH}" preserveAspectRatio="none">${renderPaths(contShapes)}</svg>`;

  return {
    pageBackgroundImage: buildSvgDataUri(page1Svg),
    continuationPageBackgroundImage: buildSvgDataUri(contSvg),
  };
}
