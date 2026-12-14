import type * as React from 'react';
import type { CareerProfile, CVDesignConfig } from '@/types';

export interface ContentPanelProps {
  cvId?: string;
  profile: CareerProfile;
  design: CVDesignConfig;
  selectedSection?: string;
  sectionSelectNonce?: number;
  onSelectSection: (sectionKey: string) => void;
  onProfileChange: (next: CareerProfile) => void;
  onDesignChange: (next: CVDesignConfig) => void;
  onProfileAndDesignChange?: (
    nextProfile: CareerProfile,
    nextDesign: CVDesignConfig,
  ) => void;
  onOpenPhotoStudio: () => void;
}

export type AccordionSectionId =
  | 'personalDetails'
  | 'summary'
  | 'workExperience'
  | 'education'
  | 'skills'
  | 'certifications'
  | 'projects'
  | 'languages'
  | 'volunteer'
  | 'keyAchievements'
  | 'strengths'
  | 'myTime'
  | 'lifePhilosophy'
  | 'interests'
  | 'customSections';

export interface SectionMeta {
  id: AccordionSectionId;
  title: string;
  count?: number | string;
  canToggleVisibility?: boolean;
}

export interface SectionBodyProps {
  cvId?: string;
  profile: CareerProfile;
  design: CVDesignConfig;
  onProfileChange: (next: CareerProfile) => void;
  onDesignChange: (next: CVDesignConfig) => void;
  ensureSectionInOrderAndSave: (
    sectionKey: string,
    nextProfile: CareerProfile,
  ) => void;
  toggleSectionVisibility: (sectionKey: string) => void;
  onOpenPhotoStudio: () => void;
  interestInput: string;
  onInterestInputChange: (next: string) => void;
}

export type SectionRendererComponent = React.ComponentType<SectionBodyProps>;
