import type {
  CoverLetter,
  CoverLetterContent,
  CoverLetterTone,
} from '@/types';

export interface CoverLetterEditorClientProps {
  id: string;
}

export interface PendingAiDraft {
  content: CoverLetterContent;
  tone: CoverLetterTone;
  templateName: string;
  factualWarnings: string[];
  mode: 'llm' | 'deterministic-fallback';
  providerUsed: string;
}

export type EditorSaveStatus = 'saved' | 'saving' | 'dirty' | 'error';

export interface UndoSnapshot {
  letter: CoverLetter;
  templateName: string;
}

export type MobileEditorPane = 'edit' | 'preview';
