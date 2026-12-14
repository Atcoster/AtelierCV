import * as React from 'react';
import { CVDocumentRenderer } from '@/components/cv-renderer';
import { Badge } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile, CVDesignConfig } from '@/types';

const MM_TO_PX = 3.7795275591;

export interface ExportPreviewSheetProps {
  profile: CareerProfile;
  design: CVDesignConfig;
}

/**
 * Left-hand scaled print preview sheet inside the export modal.
 */
export function ExportPreviewSheet({ profile, design }: ExportPreviewSheetProps) {
  const { t } = useI18n();
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [fitScale, setFitScale] = React.useState(0.44);

  React.useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const pageWidthPx = design.paperSize.widthMm * MM_TO_PX;
    const measure = () => {
      const availableWidth = Math.max(0, el.clientWidth - 32);
      if (availableWidth <= 0 || pageWidthPx <= 0) return;
      const next = Math.min(0.48, Math.max(0.28, availableWidth / pageWidthPx));
      setFitScale(Number(next.toFixed(3)));
    };

    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [design.paperSize.widthMm]);

  return (
    <div
      ref={containerRef}
      className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-desk)] p-3 sm:p-4 overflow-auto max-h-[62dvh]"
    >
      <div className="mx-auto w-fit flex flex-col items-center">
        <div className="mb-2 flex flex-wrap items-center justify-center gap-2">
          <Badge tone="neutral" className="tabular-nums">
            {design.paperSize.format} ({design.paperSize.widthMm} &times;{' '}
            {design.paperSize.heightMm} mm)
          </Badge>
          {design.atsFriendlyMode && (
            <Badge tone="accent">{t('editor.atsModeToggle')}</Badge>
          )}
        </div>
        <div>
          <CVDocumentRenderer
            profile={profile}
            design={design}
            scale={fitScale}
            asPreview
          />
        </div>
      </div>
    </div>
  );
}
