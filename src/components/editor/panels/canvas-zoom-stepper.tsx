import { ZoomIn, ZoomOut } from 'lucide-react';
import { Button } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { ZoomSetting } from '../types';

const ZOOM_STOPS = [0.5, 0.75, 0.9, 1, 1.25] as const;

export interface CanvasZoomStepperProps {
  zoom: ZoomSetting;
  fitScale: number;
  onZoomChange: (next: ZoomSetting) => void;
}

/**
 * Compact `- / +` zoom stepper flanking the canvas zoom selector.
 */
export function CanvasZoomStepper({
  zoom,
  fitScale,
  onZoomChange,
}: CanvasZoomStepperProps) {
  const { t } = useI18n();
  const activeNumericZoom = zoom === 'fit' ? fitScale : zoom;

  const stepZoom = (delta: -1 | 1) => {
    const idx = ZOOM_STOPS.findIndex((z) => Math.abs(z - activeNumericZoom) < 0.04);
    if (idx >= 0) {
      const next = ZOOM_STOPS[Math.max(0, Math.min(ZOOM_STOPS.length - 1, idx + delta))];
      if (next !== undefined) onZoomChange(next);
      return;
    }
    const next =
      delta > 0
        ? (ZOOM_STOPS.find((z) => z > activeNumericZoom + 0.02) ?? 1.25)
        : ([...ZOOM_STOPS].reverse().find((z) => z < activeNumericZoom - 0.02) ?? 0.5);
    onZoomChange(next);
  };

  return (
    <div className="inline-flex items-center gap-0.5">
      <span className="hidden min-[440px]:inline-flex">
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('editor.zoomOutAria')}
          disabled={activeNumericZoom <= 0.5}
          onClick={() => stepZoom(-1)}
          className="h-11 w-11 min-h-[44px] min-w-[44px] sm:min-h-[28px] sm:min-w-[28px] sm:h-7 sm:w-7 rounded-full"
        >
          <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </span>

      <select
        aria-label={t('editor.canvasZoomAria')}
        value={String(zoom)}
        onChange={(e) => {
          const raw = e.target.value;
          onZoomChange(raw === 'fit' ? 'fit' : (Number(raw) as ZoomSetting));
        }}
        className="min-h-[44px] sm:min-h-[28px] h-11 sm:h-7 rounded-full bg-transparent px-1.5 text-[16px] sm:text-[12px] font-medium text-[var(--ink-primary)] focus:outline-none cursor-pointer tabular-nums"
      >
        <option value="fit" className="bg-[var(--bg-elevated)] text-[var(--ink-primary)]">
          {t('editor.zoomFit', { pct: Math.round(fitScale * 100) })}
        </option>
        {(['0.5', '0.75', '0.9', '1', '1.25'] as const).map((pct) => (
          <option
            key={pct}
            value={pct}
            className="bg-[var(--bg-elevated)] text-[var(--ink-primary)]"
          >
            {Math.round(Number(pct) * 100)}%
          </option>
        ))}
      </select>

      <span className="hidden min-[440px]:inline-flex">
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('editor.zoomInAria')}
          disabled={activeNumericZoom >= 1.25}
          onClick={() => stepZoom(1)}
          className="h-11 w-11 min-h-[44px] min-w-[44px] sm:min-h-[28px] sm:min-w-[28px] sm:h-7 sm:w-7 rounded-full"
        >
          <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </span>
    </div>
  );
}
