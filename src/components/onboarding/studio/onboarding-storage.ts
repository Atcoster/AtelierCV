import { CareerProfileSchema, type CareerProfile } from '@/types';
import {
  hasSubstantialProfileData,
  type ImportReviewMeta,
  type OnboardingStage,
} from '../types';

export const STATE_STORAGE_KEY = 'atelier-onboarding-state-v2';
export const LEGACY_DRAFT_STORAGE_KEY = 'atelier-onboarding-draft-v1';
export const ACTIVE_PROFILE_CHANGED_EVENT = 'atelier:active-profile-changed';
export const AUTO_SAVE_DELAY_MS = 1200;

export type AutoSaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface SavedOnboardingState {
  stage: OnboardingStage;
  activeProfileId: string | null;
  reviewMeta: ImportReviewMeta;
  profile: CareerProfile;
  updatedAt: string;
}

export function isOnboardingStage(value: unknown): value is OnboardingStage {
  return value === 'source' || value === 'verify' || value === 'opportunity';
}

export function parseSavedOnboardingState(
  raw: string | null,
  fallbackSourceLabel: string,
): SavedOnboardingState | null {
  if (!raw) return null;
  try {
    const parsedJson = JSON.parse(raw) as Record<string, unknown>;
    if (!parsedJson || typeof parsedJson !== 'object') return null;
    if (!isOnboardingStage(parsedJson.stage)) return null;
    const parsedProfile = CareerProfileSchema.safeParse(parsedJson.profile);
    if (!parsedProfile.success) return null;

    const rawMeta = parsedJson.reviewMeta as Record<string, unknown> | undefined;
    const reviewMeta: ImportReviewMeta = {
      sourceLabel:
        rawMeta && typeof rawMeta.sourceLabel === 'string'
          ? rawMeta.sourceLabel
          : fallbackSourceLabel,
      warnings: Array.isArray(rawMeta?.warnings)
        ? rawMeta.warnings.filter((w): w is string => typeof w === 'string')
        : [],
      diagnostics: parsedProfile.data.diagnostics ?? [],
      mergedWithExisting:
        typeof rawMeta?.mergedWithExisting === 'boolean'
          ? rawMeta.mergedWithExisting
          : undefined,
      rawTextLength:
        typeof rawMeta?.rawTextLength === 'number' ? rawMeta.rawTextLength : undefined,
      isLikelyScanned:
        typeof rawMeta?.isLikelyScanned === 'boolean'
          ? rawMeta.isLikelyScanned
          : undefined,
      extractionMode:
        rawMeta?.extractionMode === 'ai-enhanced' ||
        rawMeta?.extractionMode === 'smart-local'
          ? rawMeta.extractionMode
          : undefined,
    };

    return {
      stage: parsedJson.stage,
      activeProfileId:
        typeof parsedJson.activeProfileId === 'string' ? parsedJson.activeProfileId : null,
      reviewMeta,
      profile: parsedProfile.data,
      updatedAt: typeof parsedJson.updatedAt === 'string' ? parsedJson.updatedAt : '',
    };
  } catch {
    return null;
  }
}

export function readLegacyDraft(): CareerProfile | null {
  try {
    const raw = localStorage.getItem(LEGACY_DRAFT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = CareerProfileSchema.safeParse(JSON.parse(raw));
    return parsed.success && hasSubstantialProfileData(parsed.data) ? parsed.data : null;
  } catch {
    return null;
  }
}

export function writeOnboardingState(state: SavedOnboardingState): void {
  try {
    localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
}

export function clearOnboardingStorage(): void {
  try {
    localStorage.removeItem(STATE_STORAGE_KEY);
    localStorage.removeItem(LEGACY_DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage errors in restricted browsing modes
  }
}
