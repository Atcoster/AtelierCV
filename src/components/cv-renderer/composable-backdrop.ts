import type { CVColorConfig, CloneLayoutSpec } from '@/types';

/** Builds continuation-page split backdrop for dynamic composable-clone sheets. */
export function buildComposableCloneBackdrops({
  cloneLayout,
  sidebarPercent,
  mainPercent,
  colors,
}: {
  cloneLayout?: CloneLayoutSpec;
  sidebarPercent: number;
  mainPercent: number;
  colors: CVColorConfig;
}): { pageBackgroundImage?: string; continuationPageBackgroundImage?: string } {
  const sidebarSide = cloneLayout?.sidebarSide ?? 'right';
  if (sidebarSide === 'none') {
    return { pageBackgroundImage: undefined, continuationPageBackgroundImage: undefined };
  }
  const railColor = cloneLayout?.sidebarDark === false ? colors.surface : colors.primary;
  if (sidebarSide === 'left') {
    const pct = Number(Math.max(0, Math.min(100, sidebarPercent)).toFixed(4));
    return {
      pageBackgroundImage: undefined,
      continuationPageBackgroundImage: `linear-gradient(to right, ${railColor} 0%, ${railColor} ${pct}%, ${colors.background} ${pct}%, ${colors.background} 100%)`,
    };
  }
  const mainPct = Number(Math.max(0, Math.min(100, mainPercent)).toFixed(4));
  return {
    pageBackgroundImage: undefined,
    continuationPageBackgroundImage: `linear-gradient(to right, ${colors.background} 0%, ${colors.background} ${mainPct}%, ${railColor} ${mainPct}%, ${railColor} 100%)`,
  };
}
