import type { CVDesignConfig, DetectedPhotoSlot } from '@/types';
import { generateStructuredJson, resolveProviderConfig } from '@/lib/ai/provider';
import { AiCloneRefinementSchema } from '@/lib/ai/template-gen/ai-clone-schema';
import { findInstalledBrowser, isLoopbackOrigin } from '@/lib/export/pdf-playwright';
import { resolveInternalPrintOrigins } from '@/server/route-helpers';
import { createClonePreviewEntry, deleteClonePreviewEntry } from '@/server/routes/clone-preview-store';
import { buildFreeCalibrationCandidate } from './free-calibration';
import { scoreStructuralChrome } from './structural-fidelity';
import { captureRenderedPreview, decodeImageInPage, openGuardedPolishPage, withPolishSlot } from './visual-polish-browser';
import { buildMultiImagePolishPrompts, scoreMultiImageFusionHarmony, type PolishReferenceImage } from './visual-polish-fusion';
import {
  applyCloneRefinementToDesign,
  buildVisualPolishPrompts,
  hasMicroTokenDiff,
  normalizeReferenceForScoring,
  POLISH_SCORE_H,
  POLISH_SCORE_W,
} from './visual-polish-helpers';

export interface RunVisualPolishInput {
  userId: string;
  req: Request;
  designConfig: CVDesignConfig;
  referenceImage?: PolishReferenceImage;
  referenceImages?: PolishReferenceImage[];
  signal?: AbortSignal;
}

export interface RunVisualPolishResult {
  designConfig: CVDesignConfig;
  fidelityScore?: number;
  baselineScore?: number;
  improved: boolean;
  skipped: boolean;
  skipReason?: string;
  mismatchNotes?: string[];
  providerUsed?: string;
  modelUsed?: string;
}

function throwIfAborted(signal?: AbortSignal): void {
  if (signal?.aborted) throw new DOMException('Aborted', 'AbortError');
}

/**
 * Runs hermetic Playwright visual calibration (100% free local Stage 1 ratchet for everyone)
 * plus optional AI vision polish (Stage 2) when a local or cloud AI provider is configured.
 */
export async function runVisualPolishWithRatchet(input: RunVisualPolishInput): Promise<RunVisualPolishResult> {
  throwIfAborted(input.signal);
  const executablePath = findInstalledBrowser();
  if (!executablePath) {
    return { designConfig: input.designConfig, improved: false, skipped: true, skipReason: 'NO_BROWSER' };
  }
  const origins = resolveInternalPrintOrigins(input.req).filter((o) => Boolean(isLoopbackOrigin(o)));
  if (origins.length === 0) {
    return { designConfig: input.designConfig, improved: false, skipped: true, skipReason: 'NO_LOOPBACK_ORIGIN' };
  }

  const refs = input.referenceImages?.length
    ? input.referenceImages.slice(0, 4)
    : input.referenceImage
      ? [input.referenceImage]
      : [];
  if (refs.length === 0) {
    return { designConfig: input.designConfig, improved: false, skipped: true, skipReason: 'NO_REFERENCE_IMAGE' };
  }

  const resolvedProvider = resolveProviderConfig(input.userId);

  return withPolishSlot(async () => {
    throwIfAborted(input.signal);
    const { browser, page } = await openGuardedPolishPage(executablePath, origins);
    const activeTokens: string[] = [];

    try {
      const pass1Token = createClonePreviewEntry(input.userId, input.designConfig);
      activeTokens.push(pass1Token);
      const pass1 = await captureRenderedPreview(page, origins, pass1Token, resolvedProvider.provider !== 'deterministic');
      deleteClonePreviewEntry(pass1Token);
      throwIfAborted(input.signal);

      const refBuffers: Uint8ClampedArray[] = [];
      for (const ref of refs) {
        const refUrl = `data:${ref.mimeType};base64,${ref.base64Data}`;
        const decodedRef = await decodeImageInPage(page, refUrl, 320);
        refBuffers.push(normalizeReferenceForScoring(decodedRef.rgba, decodedRef.w, decodedRef.h));
      }
      const isMulti = refs.length >= 2;
      const scorePass = (rendered160: Uint8ClampedArray, photoSlot?: DetectedPhotoSlot) =>
        isMulti
          ? scoreMultiImageFusionHarmony(refBuffers, rendered160, POLISH_SCORE_W, POLISH_SCORE_H, photoSlot)
          : scoreStructuralChrome(refBuffers[0]!, rendered160, POLISH_SCORE_W, POLISH_SCORE_H, photoSlot);

      const baseline = scorePass(pass1.rgba160, input.designConfig.universalClone?.photoSlot);
      let bestDesign = input.designConfig;
      let bestScore = baseline;
      let bestImproved = false;
      let bestJpeg560 = pass1.jpeg560;

      // Stage 1: 100% Free Local Calibration (no LLM key needed, monotonic pixel ratchet)
      if (bestScore.overallScore < 93) {
        const calibrated = buildFreeCalibrationCandidate(bestDesign, refBuffers[0]!, pass1.rgba160, POLISH_SCORE_W, POLISH_SCORE_H, bestScore);
        if (calibrated.changed) {
          throwIfAborted(input.signal);
          const freeToken = createClonePreviewEntry(input.userId, calibrated.candidate);
          activeTokens.push(freeToken);
          const freePass = await captureRenderedPreview(page, [pass1.origin], freeToken, resolvedProvider.provider !== 'deterministic');
          deleteClonePreviewEntry(freeToken);
          const freeScore = scorePass(freePass.rgba160, calibrated.candidate.universalClone?.photoSlot);
          if (freeScore.overallScore > bestScore.overallScore) {
            bestDesign = calibrated.candidate;
            bestScore = freeScore;
            bestImproved = true;
            if (freePass.jpeg560) bestJpeg560 = freePass.jpeg560;
          }
        }
      }

      if (resolvedProvider.provider === 'deterministic' || bestScore.overallScore >= 93 || !bestJpeg560) {
        return {
          designConfig: bestDesign,
          fidelityScore: bestScore.overallScore,
          baselineScore: baseline.overallScore,
          improved: bestImproved,
          skipped: false,
          mismatchNotes: bestScore.mismatchNotes,
          providerUsed: 'free-local-calibration',
          modelUsed: 'pixel-ratchet-v1',
        };
      }

      // Stage 2: Optional Vision AI Polish when user configured Ollama / LM Studio / Cloud BYOK
      const { systemPrompt, userPrompt } = isMulti
        ? buildMultiImagePolishPrompts(bestDesign, refs.length, bestScore)
        : buildVisualPolishPrompts(bestDesign, bestScore);
      const aiResult = await generateStructuredJson({
        userId: input.userId,
        systemPrompt,
        userPrompt,
        images: [...refs, { mimeType: 'image/jpeg', base64Data: bestJpeg560 }],
        schema: AiCloneRefinementSchema,
        deterministicBuilder: () => ({}),
        temperature: 0.12,
        signal: input.signal,
      });

      if (aiResult.mode !== 'llm') {
        return {
          designConfig: bestDesign,
          fidelityScore: bestScore.overallScore,
          baselineScore: baseline.overallScore,
          improved: bestImproved,
          skipped: false,
          mismatchNotes: bestScore.mismatchNotes,
          providerUsed: aiResult.providerUsed ?? 'free-local-calibration',
          modelUsed: aiResult.modelUsed,
        };
      }

      throwIfAborted(input.signal);
      const aiCandidate = applyCloneRefinementToDesign(bestDesign, aiResult.data);
      const aiToken = createClonePreviewEntry(input.userId, aiCandidate);
      activeTokens.push(aiToken);
      const aiPass = await captureRenderedPreview(page, [pass1.origin], aiToken, false);
      deleteClonePreviewEntry(aiToken);

      const aiScore = scorePass(aiPass.rgba160, aiCandidate.universalClone?.photoSlot);
      const acceptAi =
        aiScore.overallScore > bestScore.overallScore ||
        (aiScore.overallScore >= bestScore.overallScore && hasMicroTokenDiff(bestDesign, aiCandidate));

      return {
        designConfig: acceptAi ? aiCandidate : bestDesign,
        fidelityScore: acceptAi ? aiScore.overallScore : bestScore.overallScore,
        baselineScore: baseline.overallScore,
        improved: bestImproved || acceptAi,
        skipped: false,
        mismatchNotes: acceptAi ? aiScore.mismatchNotes : bestScore.mismatchNotes,
        providerUsed: aiResult.providerUsed,
        modelUsed: aiResult.modelUsed,
      };
    } finally {
      for (const tok of activeTokens) deleteClonePreviewEntry(tok);
      await browser.close().catch(() => undefined);
    }
  });
}
