import * as React from 'react';
import type { CoverLetter, CVDesignConfig, CVDocument } from '@/types';
import { CoverLetterRenderer } from '@/components/cv-renderer';
import { useI18n } from '@/lib/i18n';
import type { CoverLetterTemplate } from '@/lib/templates/cover-letter-templates';
import type { MobileEditorPane } from './types';

export interface LivePreviewPaneProps {
  letter: CoverLetter;
  linkedCv: CVDocument | undefined;
  previewDesign: CVDesignConfig;
  activeTemplate: CoverLetterTemplate;
  activeLayoutLabel: string;
  isMirroringLinkedCv?: boolean;
  mobilePane: MobileEditorPane;
}

/**
 * Right-hand live scaled CoverLetterRenderer pane with ResizeObserver scaling.
 */
export function LivePreviewPane({
  letter,
  linkedCv,
  previewDesign,
  activeTemplate,
  activeLayoutLabel,
  isMirroringLinkedCv = false,
  mobilePane,
}: LivePreviewPaneProps) {
  const { t } = useI18n();
  const previewContainerRef = React.useRef<HTMLDivElement | null>(null);
  const [previewScale, setPreviewScale] = React.useState(0.62);

  React.useEffect(() => {
    const el = previewContainerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const updateScale = () => {
      const availableWidth = Math.max(240, el.clientWidth - 32);
      const next = Math.min(0.66, Math.max(0.34, availableWidth / 794));
      setPreviewScale(Number(next.toFixed(3)));
    };
    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    return () => observer.disconnect();
  }, [mobilePane]);

  return (
    <div
      className={`lg:col-span-6 ${
        mobilePane === 'edit' ? 'hidden lg:block' : 'block'
      }`}
    >
      <div
        ref={previewContainerRef}
        className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-desk)] p-4 sm:p-6 flex flex-col items-center overflow-hidden"
      >
        <div className="mb-3 flex w-full items-center justify-between gap-2 text-[12px] text-[var(--ink-secondary)]">
          <span>{t('coverLetters.livePreviewLabel')}</span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-full border border-black/15 shrink-0"
              style={{
                backgroundColor: letter.content.accentColor || activeTemplate.accentColor,
              }}
              aria-hidden="true"
            />
            {t('coverLetters.designLabel')}:{' '}
            <strong className="text-[var(--ink-primary)]">{activeTemplate.name}</strong>{' '}
            <span className="text-[var(--ink-muted)]">({activeLayoutLabel})</span>
          </span>
        </div>
        <CoverLetterRenderer
          coverLetter={letter}
          design={previewDesign}
          profile={linkedCv?.profileSnapshot}
          layoutStyle={isMirroringLinkedCv ? undefined : activeTemplate.layoutStyle}
          scale={previewScale}
          asPreview
        />
      </div>
    </div>
  );
}
