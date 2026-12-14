import * as React from 'react';
import { useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { EditorSnapshotState, MobileEditorPane } from '../types/editor-types';
import {
  DENSITY_STEPS,
  applyDensityPreset,
  measureSheetHeight,
  waitPaint,
} from './density-helpers';
import type { DensitySnapshot } from './types';

export interface UseFitOnePageOptions {
  mobilePane: MobileEditorPane;
  setMobilePane: (pane: MobileEditorPane) => void;
  latestStateRef: React.RefObject<EditorSnapshotState | null>;
  editSeqRef: React.MutableRefObject<number>;
  dirtyRef: React.MutableRefObject<boolean>;
  updateSnapshot: (updater: (cur: EditorSnapshotState) => EditorSnapshotState) => void;
  replacePresent: (next: EditorSnapshotState) => void;
}

export function useFitOnePage({
  mobilePane,
  setMobilePane,
  latestStateRef,
  editSeqRef,
  dirtyRef,
  updateSnapshot,
  replacePresent,
}: UseFitOnePageOptions) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [preFitDensity, setPreFitDensity] = React.useState<DensitySnapshot | null>(
    null,
  );

  const handleFitOnePage = React.useCallback(async () => {
    const cur = latestStateRef.current;
    if (!cur) return;

    const pageHeightMm = cur.designConfig.paperSize.heightMm || 297;
    const targetHeightPx = (pageHeightMm * 96) / 25.4;

    if (measureSheetHeight() === 0 && mobilePane !== 'preview') {
      setMobilePane('preview');
      await waitPaint();
    }

    const initialHeight = measureSheetHeight();
    if (initialHeight > 0 && initialHeight <= targetHeightPx + 4) {
      pushToast({
        tone: 'info',
        title: t('editor.fitOnePage'),
        description: t('editor.fitOnePageAlready'),
      });
      return;
    }

    if (!preFitDensity) {
      setPreFitDensity({
        marginsMm: { ...cur.designConfig.layout.marginsMm },
        paddingPx: cur.designConfig.layout.paddingPx,
        sectionSpacingPx: cur.designConfig.layout.sectionSpacingPx,
        elementSpacingPx: cur.designConfig.layout.elementSpacingPx,
        fontSizePt: cur.designConfig.typography.fontSizePt,
        lineHeight: cur.designConfig.typography.lineHeight,
      });
    }

    updateSnapshot((state) => applyDensityPreset(state, DENSITY_STEPS[0]!));
    await waitPaint();

    for (let i = 1; i < DENSITY_STEPS.length; i++) {
      const h = measureSheetHeight();
      if (h > 0 && h <= targetHeightPx + 4) break;
      const latest = latestStateRef.current;
      if (!latest) break;
      editSeqRef.current += 1;
      dirtyRef.current = true;
      replacePresent(applyDensityPreset(latest, DENSITY_STEPS[i]!));
      await waitPaint();
    }

    const finalHeight = measureSheetHeight();
    if (finalHeight > 0 && finalHeight <= targetHeightPx + 4) {
      pushToast({
        tone: 'success',
        title: t('editor.fitOnePage'),
        description: t('editor.fitOnePageSuccess'),
      });
    } else {
      pushToast({
        tone: 'warning',
        title: t('editor.fitOnePage'),
        description: t('editor.fitOnePageWarn'),
      });
    }
  }, [
    dirtyRef,
    editSeqRef,
    latestStateRef,
    mobilePane,
    preFitDensity,
    pushToast,
    replacePresent,
    setMobilePane,
    t,
    updateSnapshot,
  ]);

  const handleResetDensity = React.useCallback(() => {
    if (!preFitDensity) return;
    updateSnapshot((cur) => ({
      ...cur,
      designConfig: {
        ...cur.designConfig,
        layout: {
          ...cur.designConfig.layout,
          marginsMm: preFitDensity.marginsMm,
          paddingPx: preFitDensity.paddingPx,
          sectionSpacingPx: preFitDensity.sectionSpacingPx,
          elementSpacingPx: preFitDensity.elementSpacingPx,
        },
        typography: {
          ...cur.designConfig.typography,
          fontSizePt: preFitDensity.fontSizePt,
          lineHeight: preFitDensity.lineHeight,
        },
      },
    }));
    setPreFitDensity(null);
  }, [preFitDensity, updateSnapshot]);

  return {
    isTightened: Boolean(preFitDensity),
    handleFitOnePage,
    handleResetDensity,
  };
}
