import * as React from 'react';
import type { CoverLetterTone, CustomCoverLetterLayoutStyle } from '@/types';
import { CoverLetterRenderer, mmToPx } from '@/components/cv-renderer';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import {
  buildDesignConfigForCoverLetterTemplate,
  buildSampleCoverLetterForTemplate,
  sanitizeHexColor,
  type CoverLetterTemplate,
} from '@/lib/templates/cover-letter-templates';

export interface ScaledCoverLetterPreviewProps {
  template: Pick<
    CoverLetterTemplate,
    'id' | 'name' | 'tone' | 'layoutStyle' | 'accentColor' | 'fontPairing'
  >;
  accentOverride?: string;
  className?: string;
}

/**
 * Renders a crisp, responsive, real A4 CoverLetterRenderer scaled cleanly
 * into any card, thumbnail, or preview slot using ResizeObserver.
 */
export function ScaledCoverLetterPreview({
  template,
  accentOverride,
  className,
}: ScaledCoverLetterPreviewProps) {
  const { locale } = useI18n();
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = React.useState<number>(240);

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateWidth = () => {
      const next = Math.floor(el.clientWidth);
      if (next > 0) setContainerWidth(next);
    };
    updateWidth();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const next = Math.floor(entry.contentRect.width);
        if (next > 0) {
          setContainerWidth(next);
        }
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const effectiveAccent = sanitizeHexColor(
    accentOverride || template.accentColor,
    '#1B4332',
  );

  const sampleLetter = React.useMemo(
    () => buildSampleCoverLetterForTemplate(template, locale, effectiveAccent),
    [template, locale, effectiveAccent],
  );

  const previewDesign = React.useMemo(
    () =>
      buildDesignConfigForCoverLetterTemplate(
        template,
        undefined,
        effectiveAccent,
      ),
    [template, effectiveAccent],
  );

  const paperWidthMm = previewDesign.paperSize.widthMm || 210;
  const paperHeightMm = previewDesign.paperSize.heightMm || 297;
  const baseWidthPx = mmToPx(paperWidthMm);
  const scale = Math.max(0.12, Math.min(1.2, containerWidth / baseWidthPx));

  return (
    <div
      ref={containerRef}
      inert
      className={cn(
        'relative w-full overflow-hidden rounded-md border border-[var(--border-hairline)] bg-white pointer-events-none select-none',
        className,
      )}
      style={{
        aspectRatio: `${paperWidthMm} / ${paperHeightMm}`,
      }}
    >
      <CoverLetterRenderer
        coverLetter={sampleLetter}
        design={previewDesign}
        layoutStyle={template.layoutStyle}
        scale={scale}
        isPrint={false}
        asPreview={true}
        clipToSinglePage={true}
        className="!border-0 !shadow-none"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-5"
        style={{
          background: 'linear-gradient(to bottom, transparent, #FFFFFF)',
        }}
      />
    </div>
  );
}

/**
 * Helper to construct a lightweight template spec from ad-hoc layout/accent/font
 * values (used by the AI Template Studio live preview).
 */
export function buildPreviewTemplateSpec(params: {
  id?: string;
  name: string;
  tone: CoverLetterTone;
  layoutStyle: CustomCoverLetterLayoutStyle;
  accentColor: string;
  fontPairing: string;
}): Pick<
  CoverLetterTemplate,
  'id' | 'name' | 'tone' | 'layoutStyle' | 'accentColor' | 'fontPairing'
> {
  return {
    id: params.id ?? 'live-draft-preview',
    name: params.name,
    tone: params.tone,
    layoutStyle: params.layoutStyle,
    accentColor: sanitizeHexColor(params.accentColor, '#1B4332'),
    fontPairing: params.fontPairing,
  };
}
