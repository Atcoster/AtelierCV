import * as React from 'react';
import type { CareerProfile, CVDesignConfig } from '@/types';
import { CVDocumentRenderer, mmToPx } from '@/components/cv-renderer';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';

export interface ScaledCVPreviewProps {
  profile: CareerProfile;
  design: CVDesignConfig;
  className?: string;
  interactive?: boolean;
}

export const ScaledCVPreview = React.memo(function ScaledCVPreview({
  profile,
  design,
  className,
  interactive = false,
}: ScaledCVPreviewProps) {
  const { locale } = useI18n();
  const containerRef = React.useRef<HTMLDivElement>(null);
  const [containerWidth, setContainerWidth] = React.useState<number>(260);
  const [visible, setVisible] = React.useState<boolean>(
    () => interactive || typeof IntersectionObserver === 'undefined',
  );
  const resolvedDesign = React.useMemo(
    () => ({
      ...design,
      documentLocale: design.documentLocale ?? locale,
    }),
    [design, locale],
  );

  React.useEffect(() => {
    if (visible) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: '300px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [visible]);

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

  const paperWidthMm = design.paperSize.widthMm || 210;
  const paperHeightMm = design.paperSize.heightMm || 297;
  const baseWidthPx = mmToPx(paperWidthMm);
  const scale = Math.max(0.15, Math.min(1.5, containerWidth / baseWidthPx));
  const paperBg = design.colors.background || '#FFFFFF';

  return (
    <div
      ref={containerRef}
      inert={!interactive ? true : undefined}
      className={cn(
        'relative w-full overflow-hidden rounded-lg border border-[var(--border-hairline)]',
        !interactive && 'pointer-events-none select-none',
        className,
      )}
      style={{
        aspectRatio: `${paperWidthMm} / ${paperHeightMm}`,
        backgroundColor: paperBg,
      }}
    >
      {visible ? (
        <CVDocumentRenderer
          profile={profile}
          design={resolvedDesign}
          scale={scale}
          isPrint={false}
          asPreview={true}
          clipToSinglePage={true}
          className="!border-0 !shadow-none"
        />
      ) : (
        <div
          aria-hidden="true"
          className="h-full w-full p-4 space-y-2.5 opacity-60"
          style={{ backgroundColor: paperBg }}
        >
          <div className="h-3 w-2/3 rounded bg-[var(--border-hairline)]" />
          <div className="h-2 w-1/2 rounded bg-[var(--border-hairline)]" />
          <div className="h-px w-full bg-[var(--border-hairline)]" />
          <div className="h-2 w-full rounded bg-[var(--border-hairline)]" />
          <div className="h-2 w-5/6 rounded bg-[var(--border-hairline)]" />
        </div>
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-6"
        style={{
          background: `linear-gradient(to bottom, transparent, ${paperBg})`,
        }}
      />
    </div>
  );
});
