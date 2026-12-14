import type { CareerProfile, CVColorConfig, CVDesignConfig } from '@/types';
import { resolveCvFontFamily } from '@/lib/fonts';
import type { ResolvedTemplateVariantStyle } from '@/lib/templates';
import {
  InterestsSectionContent,
  KeyAchievementsSectionContent,
  LanguagesSectionContent,
  LifePhilosophySectionContent,
  MyTimeSectionContent,
  SkillsSectionContent,
  StrengthsSectionContent,
} from '../cv-sections';
import { CloneAchievementsList, CloneLanguagesList, CloneSkillsList } from '../premium-clone-parts';
import { isDarkHexColor } from '../renderer-utils';
import { EducationSection } from './education-section';
import { CertificationsSection, ProjectsSection } from './projects-and-certs-sections';
import { AdditionalSectionsList, RecommendationsSection, VolunteerSection } from './secondary-sections';
import type { PremiumSectionContext, PremiumSectionRenderOptions } from './types';
import { WorkExperienceSection } from './work-experience-section';

export interface PremiumSectionBodyProps {
  sectionKey: string;
  profile: CareerProfile;
  design: CVDesignConfig;
  variant: ResolvedTemplateVariantStyle;
  colors: CVColorConfig;
  isSidebar: boolean;
  isPrint: boolean;
  isInteractive: boolean;
  options?: PremiumSectionRenderOptions;
}

/** Dispatches a standard CV section key to its premium section renderer. */
export function PremiumSectionBody({
  sectionKey,
  profile,
  design,
  variant,
  colors,
  isSidebar,
  isPrint,
  isInteractive,
  options = {},
}: PremiumSectionBodyProps) {
  const { typography, layout } = design;
  const docLocale = design.documentLocale ?? 'en';
  const cloneArrow = Boolean(options.cloneArrowBullets);
  const ctx: PremiumSectionContext = {
    profile,
    design,
    variant,
    colors,
    isSidebar,
    isPrint,
    isInteractive,
    options,
    docLocale,
    monoFamily: resolveCvFontFamily(typography.monoFont),
    avoidBreak: layout.pageBreaks === 'avoid-inside',
    dateSize: `${Math.max(7.4, typography.fontSizePt * 0.8)}pt`,
    timelineMode: options.timelineMode ?? 'none',
    cloneArrow,
    arrowColor: isDarkHexColor(colors.background) ? 'rgba(255,255,255,0.88)' : '#2A2A2E',
  };

  switch (sectionKey) {
    case 'summary':
      return (
        <p style={{ margin: 0, color: colors.body, overflowWrap: 'break-word' }}>
          {profile.summary.trim()}
        </p>
      );
    case 'workExperience':
      return <WorkExperienceSection ctx={ctx} />;
    case 'education':
      return <EducationSection ctx={ctx} />;
    case 'skills':
      return cloneArrow ? (
        <CloneSkillsList
          skills={profile.skills}
          colors={colors}
          bulletColor={ctx.arrowColor}
          isSidebar={isSidebar}
          fontSizePt={typography.fontSizePt}
        />
      ) : (
        <SkillsSectionContent
          skills={profile.skills}
          design={design}
          variant={variant}
          colors={colors}
          isSidebar={isSidebar}
          slashCategoryPrefix={options.slashSkillCategories}
        />
      );
    case 'projects':
      return <ProjectsSection ctx={ctx} />;
    case 'certifications':
      return <CertificationsSection ctx={ctx} />;
    case 'languages':
      return cloneArrow ? (
        <CloneLanguagesList
          languages={profile.languages}
          colors={colors}
          bulletColor={ctx.arrowColor}
          docLocale={docLocale}
          isSidebar={isSidebar}
        />
      ) : (
        <LanguagesSectionContent
          languages={profile.languages}
          design={design}
          variant={variant}
          colors={colors}
          isSidebar={isSidebar}
          capsuleTrack={options.capsuleLanguageTrack}
        />
      );
    case 'volunteer':
      return <VolunteerSection ctx={ctx} />;
    case 'recommendations':
      return <RecommendationsSection ctx={ctx} />;
    case 'additionalSections':
      return <AdditionalSectionsList ctx={ctx} />;
    case 'keyAchievements':
      return cloneArrow ? (
        <CloneAchievementsList
          items={profile.keyAchievements ?? []}
          colors={colors}
          bulletColor={ctx.arrowColor}
          avoidBreak={ctx.avoidBreak}
          lineHeight={typography.lineHeight}
          fontSizePt={typography.fontSizePt}
        />
      ) : (
        <KeyAchievementsSectionContent
          items={profile.keyAchievements ?? []}
          design={design}
          colors={colors}
          isSidebar={isSidebar}
        />
      );
    case 'strengths':
      return (
        <StrengthsSectionContent
          items={profile.strengths ?? []}
          design={design}
          colors={colors}
          isSidebar={isSidebar}
        />
      );
    case 'myTime':
      return (
        <MyTimeSectionContent
          slices={profile.myTime ?? []}
          design={design}
          colors={colors}
          isSidebar={isSidebar}
        />
      );
    case 'lifePhilosophy':
      return (
        <LifePhilosophySectionContent
          philosophy={profile.lifePhilosophy}
          design={design}
          colors={colors}
        />
      );
    case 'interests':
      return (
        <InterestsSectionContent
          items={profile.interests ?? []}
          design={design}
          variant={variant}
          colors={colors}
        />
      );
    default:
      return null;
  }
}
