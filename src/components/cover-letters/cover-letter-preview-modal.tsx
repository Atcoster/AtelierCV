import * as React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Button, Dialog } from '@/components/ui';
import { CoverLetterRenderer, mmToPx } from '@/components/cv-renderer';
import { useI18n } from '@/lib/i18n';
import {
  buildDesignConfigForCoverLetterTemplate,
  buildSampleCoverLetterForTemplate,
  getLocalizedCoverLetterLayoutLabel,
  getLocalizedCoverLetterToneLabel,
  sanitizeHexColor,
  type CoverLetterTemplate,
} from '@/lib/templates/cover-letter-templates';
import { PreviewModalRail } from './preview/preview-modal-rail';

export {
  buildPreviewTemplateSpec,
  ScaledCoverLetterPreview,
  type ScaledCoverLetterPreviewProps,
} from './preview/scaled-cover-letter-preview';

export interface CoverLetterPreviewModalProps {
  template: CoverLetterTemplate | null;
  open: boolean;
  onClose: () => void;
  onUseTemplate: (template: CoverLetterTemplate, accentColor: string) => void;
}

/**
 * Full-size scaled A4 specimen preview modal with live accent customization.
 */
export function CoverLetterPreviewModal({
  template,
  open,
  onClose,
  onUseTemplate,
}: CoverLetterPreviewModalProps) {
  const { locale, t } = useI18n();
  const stageRef = React.useRef<HTMLDivElement>(null);

  const [selectedAccent, setSelectedAccent] = React.useState<string>('#1B4332');
  const [stageAvailableWidth, setStageAvailableWidth] = React.useState<number>(500);

  React.useEffect(() => {
    if (open && template) {
      setSelectedAccent(sanitizeHexColor(template.accentColor, '#1B4332'));
    }
  }, [open, template]);

  React.useEffect(() => {
    if (!open || !template) return;
    const el = stageRef.current;
    if (!el) return;

    const updateWidth = () => {
      const computed = window.getComputedStyle(el);
      const horizontalPadding =
        (parseFloat(computed.paddingLeft) || 0) +
        (parseFloat(computed.paddingRight) || 0);
      const next = Math.floor(el.clientWidth - horizontalPadding - 4);
      if (next > 0) {
        setStageAvailableWidth((prev) => (prev === next ? prev : next));
      }
    };

    updateWidth();
    const rafId = window.requestAnimationFrame(updateWidth);
    if (typeof ResizeObserver === 'undefined') {
      return () => window.cancelAnimationFrame(rafId);
    }
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => {
      window.cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [open, template]);

  const defaultAccent = template
    ? sanitizeHexColor(template.accentColor, '#1B4332')
    : '#1B4332';

  const sampleLetter = React.useMemo(() => {
    if (!template) return null;
    return buildSampleCoverLetterForTemplate(template, locale, selectedAccent);
  }, [template, locale, selectedAccent]);

  const previewDesign = React.useMemo(() => {
    if (!template) return undefined;
    return buildDesignConfigForCoverLetterTemplate(
      template,
      undefined,
      selectedAccent,
    );
  }, [template, selectedAccent]);

  if (!template || !sampleLetter || !previewDesign) return null;

  const layoutLabel = getLocalizedCoverLetterLayoutLabel(template.layoutStyle, locale);
  const toneLabel = getLocalizedCoverLetterToneLabel(template.tone, locale);
  const paperWidthMm = previewDesign.paperSize.widthMm || 210;
  const scale = Math.max(
    0.26,
    Math.min(0.95, stageAvailableWidth / mmToPx(paperWidthMm)),
  );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={template.name}
      description={template.description}
      size="xl"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            {t('coverLetters.previewModalClose')}
          </Button>
          <Button
            variant="primary"
            onClick={() => onUseTemplate(template, selectedAccent)}
            rightIcon={<ArrowUpRight className="h-4 w-4" aria-hidden="true" />}
          >
            {t('coverLetters.useThisTemplateButton')}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-5 items-start">
        <div
          ref={stageRef}
          className="min-w-0 w-full overflow-x-hidden lg:overflow-y-auto lg:max-h-[70dvh] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-desk)] p-4 sm:p-6"
        >
          <div className="flex w-full min-w-0 justify-center items-start">
            <div className="shrink-0">
              <CoverLetterRenderer
                coverLetter={sampleLetter}
                design={previewDesign}
                layoutStyle={template.layoutStyle}
                scale={scale}
                isPrint={false}
                asPreview={true}
              />
            </div>
          </div>
        </div>

        <PreviewModalRail
          template={template}
          layoutLabel={layoutLabel}
          toneLabel={toneLabel}
          selectedAccent={selectedAccent}
          defaultAccent={defaultAccent}
          onSelectAccent={setSelectedAccent}
        />
      </div>
    </Dialog>
  );
}
