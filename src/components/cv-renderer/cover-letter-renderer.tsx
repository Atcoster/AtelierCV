import * as React from 'react';
import { ensureCvFontsLoaded } from '@/lib/fonts';
import { cn } from '@/lib/cn';
import { buildCoverLetterContext } from './cover-letter/context';
import { MinimalLayout } from './cover-letter/layout-minimal';
import { MonogramFrameLayout } from './cover-letter/layout-monogram-frame';
import { RibbonAccentLayout } from './cover-letter/layout-ribbon-accent';
import {
  BoldHeaderLayout,
  LeftSidebarLayout,
} from './cover-letter/layouts-architectural';
import { EditorialLayout } from './cover-letter/layouts-editorial';
import {
  ExecutiveLayout,
  ModernSplitLayout,
} from './cover-letter/layouts-executive-split';
import type { CoverLetterRenderContext, CoverLetterRendererProps } from './cover-letter/types';

export type { CoverLetterRendererProps } from './cover-letter/types';

function CoverLetterLayoutBody({ ctx }: { ctx: CoverLetterRenderContext }) {
  switch (ctx.activeLayout) {
    case 'left-sidebar':
      return <LeftSidebarLayout ctx={ctx} />;
    case 'bold-header':
      return <BoldHeaderLayout ctx={ctx} />;
    case 'executive':
      return <ExecutiveLayout ctx={ctx} />;
    case 'ribbon-accent':
      return <RibbonAccentLayout ctx={ctx} />;
    case 'monogram-frame':
      return <MonogramFrameLayout ctx={ctx} />;
    case 'modern-split':
      return <ModernSplitLayout ctx={ctx} />;
    case 'minimal':
      return <MinimalLayout ctx={ctx} />;
    case 'editorial':
    default:
      return <EditorialLayout ctx={ctx} />;
  }
}

/** Renders an A4/Letter cover-letter sheet matching the selected CV design tokens. */
export function CoverLetterRenderer(props: CoverLetterRendererProps) {
  const {
    scale = 1,
    showMarginGuides = false,
    isPrint = false,
    className,
    id,
  } = props;
  const ctx = buildCoverLetterContext(props);
  const headingFont = ctx.effectiveDesign.typography.headingFont;
  const bodyFont = ctx.effectiveDesign.typography.bodyFont;

  React.useEffect(() => {
    void ensureCvFontsLoaded([headingFont, bodyFont]);
  }, [headingFont, bodyFont]);

  const sheetElement = (
    <article
      id={id}
      lang={ctx.letterLocale}
      aria-label={ctx.sheetAriaLabel}
      data-template-id={ctx.effectiveDesign.templateId}
      data-layout-style={ctx.activeLayout}
      style={ctx.sheetStyle}
      className={cn(
        'cover-letter-sheet',
        isPrint
          ? 'print-sheet'
          : 'shadow-[0_10px_32px_-8px_rgba(24,22,19,0.16),0_2px_6px_rgba(24,22,19,0.06)] border border-[#E5E1D8]',
        className,
      )}
    >
      {showMarginGuides && !isPrint && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: `${ctx.marginTopPx}px`,
            right: `${ctx.marginRightPx}px`,
            bottom: `${ctx.marginBottomPx}px`,
            left: `${ctx.marginLeftPx}px`,
            border: '1px dashed rgba(27, 67, 50, 0.35)',
            pointerEvents: 'none',
            zIndex: 10,
          }}
        />
      )}

      <CoverLetterLayoutBody ctx={ctx} />
    </article>
  );

  if (isPrint || scale === 1) {
    return sheetElement;
  }

  return (
    <div
      style={{
        width: `${Math.round(ctx.sheetWidthPx * scale)}px`,
        height: `${Math.round(ctx.sheetHeightPx * scale)}px`,
        overflow: 'hidden',
        position: 'relative',
        flexShrink: 0,
      }}
    >
      {sheetElement}
    </div>
  );
}
