import * as React from 'react';
import {
  Award,
  Briefcase,
  GraduationCap,
  HeartHandshake,
  UserCheck,
} from 'lucide-react';
import type { CareerProfile } from '@/types';
import { Tabs } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import {
  EducationAndSkillsSection,
  PersonalAndSummarySection,
  WorkExperienceSection,
} from '../profile-sections-core';
import {
  CommunityAndAdditionalSection,
  CredentialsAndProjectsSection,
} from '../profile-sections-extra';

export type ProfileTab = 'personal' | 'experience' | 'education' | 'credentials' | 'community';

export interface ProfileTabPanelProps {
  activeTab: ProfileTab;
  profile: CareerProfile;
  onChangeTab: (tab: ProfileTab) => void;
  onChangeProfile: (updater: (prev: CareerProfile) => CareerProfile) => void;
  onOpenPhotoStudio: () => void;
}

export function ProfileTabPanel({
  activeTab,
  profile,
  onChangeTab,
  onChangeProfile,
  onOpenPhotoStudio,
}: ProfileTabPanelProps) {
  const { t } = useI18n();

  const profileTabs = React.useMemo(
    () => [
      { id: 'personal', label: t('profile.tabPersonal'), icon: <UserCheck className="h-4 w-4" aria-hidden="true" /> },
      { id: 'experience', label: t('profile.tabExperience'), icon: <Briefcase className="h-4 w-4" aria-hidden="true" /> },
      { id: 'education', label: t('profile.tabEducation'), icon: <GraduationCap className="h-4 w-4" aria-hidden="true" /> },
      { id: 'credentials', label: t('profile.tabCredentials'), icon: <Award className="h-4 w-4" aria-hidden="true" /> },
      { id: 'community', label: t('profile.tabCommunity'), icon: <HeartHandshake className="h-4 w-4" aria-hidden="true" /> },
    ],
    [t],
  );

  return (
    <>
      <Tabs
        items={profileTabs}
        value={activeTab}
        onChange={(id) => onChangeTab(id as ProfileTab)}
        ariaLabel={t('profile.tabsAria')}
        scrollable
        className="w-full"
      />

      {activeTab === 'personal' && (
        <PersonalAndSummarySection
          profile={profile}
          onChange={onChangeProfile}
          onOpenPhotoStudio={onOpenPhotoStudio}
        />
      )}
      {activeTab === 'experience' && (
        <WorkExperienceSection profile={profile} onChange={onChangeProfile} />
      )}
      {activeTab === 'education' && (
        <EducationAndSkillsSection profile={profile} onChange={onChangeProfile} />
      )}
      {activeTab === 'credentials' && (
        <CredentialsAndProjectsSection profile={profile} onChange={onChangeProfile} />
      )}
      {activeTab === 'community' && (
        <CommunityAndAdditionalSection profile={profile} onChange={onChangeProfile} />
      )}
    </>
  );
}
