import type * as React from 'react';
import { contrastInkForBg } from './core/color-utils';
import {
  AdditionalSectionsBlock,
  CustomSectionBlock,
} from './sections/additional-and-custom-sections';
import {
  CertificationsBody,
  EducationBody,
  RecommendationsBody,
  VolunteerBody,
} from './sections/education-volunteer-sections';
import { BulletList, EntryRow } from './sections/entry-primitives';
import { KeyAchievementsSectionContent } from './sections/key-achievements-section';
import { RingMeterSvg } from './sections/languages-meters';
import { LanguagesSectionContent } from './sections/languages-section';
import { MyTimeSectionContent } from './sections/my-time-section';
import {
  InterestsSectionContent,
  LifePhilosophySectionContent,
} from './sections/philosophy-and-interests';
import { getSectionTitle, SectionHeading } from './sections/section-heading';
import {
  buildSectionInteractiveProps,
  buildSectionWrapperStyle,
  type CVSectionBlockProps,
} from './sections/section-helpers';
import { proficiencyToLevel } from './sections/skills-meters';
import { SkillsSectionContent } from './sections/skills-section';
import { StrengthsSectionContent } from './sections/strengths-section';
import { ProjectsBody, WorkExperienceBody } from './sections/work-and-projects-sections';

export {
  BulletList,
  contrastInkForBg,
  CustomSectionBlock,
  EntryRow,
  getSectionTitle,
  InterestsSectionContent,
  KeyAchievementsSectionContent,
  LanguagesSectionContent,
  LifePhilosophySectionContent,
  MyTimeSectionContent,
  proficiencyToLevel,
  RingMeterSvg,
  SectionHeading,
  SkillsSectionContent,
  StrengthsSectionContent,
  type CVSectionBlockProps,
};

export function CVSectionBlock({
  sectionKey,
  profile,
  design,
  variant,
  isSidebar,
  isPrint,
  colorOverride,
  onSelectSection,
  selectedSection,
}: CVSectionBlockProps) {
  const docLocale = design.documentLocale ?? 'en';
  const colors = colorOverride ?? design.colors;
  const isInteractive = !isPrint && Boolean(onSelectSection);
  const localizedTitle = getSectionTitle(sectionKey, docLocale);

  if (sectionKey === 'additionalSections') {
    return (
      <AdditionalSectionsBlock
        sections={profile.additionalSections}
        sectionKey={sectionKey}
        localizedTitle={localizedTitle}
        design={design}
        variant={variant}
        colors={colors}
        isSidebar={isSidebar}
        isPrint={isPrint}
        docLocale={docLocale}
        onSelectSection={onSelectSection}
        selectedSection={selectedSection}
      />
    );
  }

  let body: React.ReactNode = null;
  switch (sectionKey) {
    case 'summary':
      if (!profile.summary.trim()) return null;
      body = <p style={{ margin: 0, color: colors.body, overflowWrap: 'break-word' }}>{profile.summary.trim()}</p>;
      break;
    case 'workExperience':
      if (profile.workExperience.length === 0) return null;
      body = <WorkExperienceBody profile={profile} design={design} variant={variant} colors={colors} isSidebar={isSidebar} isPrint={isPrint} docLocale={docLocale} />;
      break;
    case 'education':
      if (profile.education.length === 0) return null;
      body = <EducationBody profile={profile} design={design} variant={variant} colors={colors} isSidebar={isSidebar} docLocale={docLocale} />;
      break;
    case 'skills':
      if (profile.skills.length === 0) return null;
      body = <SkillsSectionContent skills={profile.skills} design={design} variant={variant} colors={colors} isSidebar={isSidebar} />;
      break;
    case 'projects':
      if (profile.projects.length === 0) return null;
      body = <ProjectsBody profile={profile} design={design} variant={variant} colors={colors} isSidebar={isSidebar} isInteractive={isInteractive} docLocale={docLocale} />;
      break;
    case 'certifications':
      if (profile.certifications.length === 0) return null;
      body = <CertificationsBody profile={profile} design={design} colors={colors} docLocale={docLocale} />;
      break;
    case 'languages':
      if (profile.languages.length === 0) return null;
      body = <LanguagesSectionContent languages={profile.languages} design={design} variant={variant} colors={colors} isSidebar={isSidebar} />;
      break;
    case 'volunteer':
      if (profile.volunteer.length === 0) return null;
      body = <VolunteerBody profile={profile} design={design} variant={variant} colors={colors} isSidebar={isSidebar} docLocale={docLocale} />;
      break;
    case 'recommendations':
      if (profile.recommendations.length === 0) return null;
      body = <RecommendationsBody profile={profile} design={design} colors={colors} docLocale={docLocale} />;
      break;
    case 'keyAchievements':
      if ((profile.keyAchievements ?? []).length === 0) return null;
      body = <KeyAchievementsSectionContent items={profile.keyAchievements ?? []} design={design} colors={colors} isSidebar={isSidebar} />;
      break;
    case 'strengths':
      if ((profile.strengths ?? []).length === 0) return null;
      body = <StrengthsSectionContent items={profile.strengths ?? []} design={design} colors={colors} isSidebar={isSidebar} />;
      break;
    case 'myTime':
      if ((profile.myTime ?? []).length === 0) return null;
      body = <MyTimeSectionContent slices={profile.myTime ?? []} design={design} colors={colors} isSidebar={isSidebar} />;
      break;
    case 'lifePhilosophy':
      if (!profile.lifePhilosophy?.quote?.trim()) return null;
      body = <LifePhilosophySectionContent philosophy={profile.lifePhilosophy} design={design} colors={colors} />;
      break;
    case 'interests':
      if ((profile.interests ?? []).length === 0) return null;
      body = <InterestsSectionContent items={profile.interests ?? []} design={design} variant={variant} colors={colors} />;
      break;
    default:
      return null;
  }

  const interactiveProps = buildSectionInteractiveProps({
    sectionKey,
    title: localizedTitle,
    design,
    isPrint,
    onSelectSection,
  });
  const sectionWrapperStyle = buildSectionWrapperStyle({
    sectionKey,
    design,
    colors,
    isPrint,
    isInteractive,
    selectedSection,
  });

  return (
    <section
      {...interactiveProps}
      style={sectionWrapperStyle}
      className={isInteractive ? 'hover:bg-black/[0.015]' : undefined}
    >
      <SectionHeading sectionKey={sectionKey} title={localizedTitle} design={design} variant={variant} colors={colors} />
      {body}
    </section>
  );
}
