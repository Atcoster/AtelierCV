import type { CareerProfile, CVDesignConfig } from '@/types';

export type LeftSidebarTab = 'content' | 'design' | 'ats' | 'ai' | 'versions';

export type RightInspectorTab =
  | 'presets'
  | 'typography'
  | 'layout'
  | 'colors'
  | 'style'
  | 'sections';

export type MobileEditorPane = 'content' | 'preview';

export type SaveStatus = 'saved' | 'saving' | 'unsaved' | 'error';

export type ZoomSetting = 0.5 | 0.75 | 0.9 | 1 | 1.25 | 'fit';

export interface EditorSnapshotState {
  title: string;
  targetRole: string;
  targetCompany: string;
  templateId: string;
  profileSnapshot: CareerProfile;
  designConfig: CVDesignConfig;
}
