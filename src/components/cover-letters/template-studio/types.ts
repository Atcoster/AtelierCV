import type { CoverLetterTone, CustomCoverLetterLayoutStyle } from '@/types';

export interface PreviewDraft {
  name: string;
  description: string;
  tone: CoverLetterTone;
  layoutStyle: CustomCoverLetterLayoutStyle;
  accentColor: string;
  fontPairing: string;
  openingGuidance: string;
  bodyGuidance: string;
  closingGuidance: string;
  mode?: 'llm' | 'deterministic-fallback';
  providerUsed?: string;
}

export interface VibeChip {
  id: string;
  labelKey: string;
  promptKey: string;
  tone: CoverLetterTone;
}

export type TemplateStudioBusyAction = 'preview' | 'generate-save' | 'save' | null;

export const VIBE_CHIPS: VibeChip[] = [
  {
    id: 'startup',
    labelKey: 'coverLetters.vibeStartupLabel',
    promptKey: 'coverLetters.vibeStartupPrompt',
    tone: 'concise',
  },
  {
    id: 'executive',
    labelKey: 'coverLetters.vibeExecutiveLabel',
    promptKey: 'coverLetters.vibeExecutivePrompt',
    tone: 'executive',
  },
  {
    id: 'tech',
    labelKey: 'coverLetters.vibeTechLabel',
    promptKey: 'coverLetters.vibeTechPrompt',
    tone: 'technical',
  },
  {
    id: 'warm',
    labelKey: 'coverLetters.vibeWarmLabel',
    promptKey: 'coverLetters.vibeWarmPrompt',
    tone: 'warm-collaborative',
  },
];
