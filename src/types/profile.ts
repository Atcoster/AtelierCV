import { z } from 'zod';
import { ProfileDiagnosticSchema, SourceRefSchema } from './common';
import {
  CertificationItemSchema,
  EducationItemSchema,
  LanguageItemSchema,
  PersonalDetailsSchema,
  ProjectItemSchema,
  SkillCategoryItemSchema,
  WorkExperienceItemSchema,
  type WorkExperienceItem,
} from './profile-core-entries';
import {
  AdditionalSectionSchema,
  InterestItemSchema,
  KeyAchievementItemSchema,
  LifePhilosophySchema,
  MyTimeSliceSchema,
  RecommendationItemSchema,
  StrengthItemSchema,
  UnassignedImportItemSchema,
  VolunteerItemSchema,
  type InterestItem,
  type KeyAchievementItem,
  type LifePhilosophy,
  type MyTimeSlice,
  type StrengthItem,
  type UnassignedImportItem,
} from './profile-extra-entries';

export * from './profile-core-entries';
export * from './profile-extra-entries';

export const CareerProfileSchema = z.object({
  personalDetails: PersonalDetailsSchema.prefault({}),
  headline: z.string().max(400).default(''),
  summary: z.string().max(10_000).default(''),
  workExperience: z.array(WorkExperienceItemSchema).max(100).default([]),
  education: z.array(EducationItemSchema).max(50).default([]),
  skills: z.array(SkillCategoryItemSchema).max(200).default([]),
  certifications: z.array(CertificationItemSchema).max(100).default([]),
  languages: z.array(LanguageItemSchema).max(50).default([]),
  projects: z.array(ProjectItemSchema).max(100).default([]),
  volunteer: z.array(VolunteerItemSchema).max(100).default([]),
  recommendations: z.array(RecommendationItemSchema).max(100).default([]),
  additionalSections: z.array(AdditionalSectionSchema).max(50).default([]),
  keyAchievements: z.array(KeyAchievementItemSchema).max(50).default([]),
  strengths: z.array(StrengthItemSchema).max(50).default([]),
  myTime: z.array(MyTimeSliceSchema).max(20).default([]),
  lifePhilosophy: LifePhilosophySchema.default({ quote: '', author: '' }),
  interests: z.array(InterestItemSchema).max(50).default([]),
  unassignedItems: z.array(UnassignedImportItemSchema).max(60).default([]),
  diagnostics: z.array(ProfileDiagnosticSchema).max(200).default([]),
  sources: z.array(SourceRefSchema).max(200).default([]),
  updatedAt: z.string().max(64).optional(),
});

export type CareerProfile = Omit<
  z.infer<typeof CareerProfileSchema>,
  | 'workExperience'
  | 'unassignedItems'
  | 'keyAchievements'
  | 'strengths'
  | 'myTime'
  | 'lifePhilosophy'
  | 'interests'
> & {
  workExperience: WorkExperienceItem[];
  unassignedItems?: UnassignedImportItem[];
  keyAchievements?: KeyAchievementItem[];
  strengths?: StrengthItem[];
  myTime?: MyTimeSlice[];
  lifePhilosophy?: LifePhilosophy;
  interests?: InterestItem[];
};

export const CareerProfileRecordSchema = z.object({
  id: z.string(),
  userId: z.string(),
  label: z.string().default(''),
  isActive: z.boolean().default(true),
  profile: CareerProfileSchema,
  completenessScore: z.number().int().min(0).max(100),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type CareerProfileRecord = Omit<
  z.infer<typeof CareerProfileRecordSchema>,
  'profile' | 'label' | 'isActive'
> & {
  label: string;
  isActive: boolean;
  profile: CareerProfile;
};

export const ProfileSummarySchema = z.object({
  id: z.string(),
  label: z.string(),
  fullName: z.string(),
  email: z.string().optional(),
  headline: z.string(),
  completenessScore: z.number().int().min(0).max(100),
  isActive: z.boolean(),
  workCount: z.number().int().min(0),
  skillsCount: z.number().int().min(0),
  updatedAt: z.string(),
});

export type ProfileSummary = z.infer<typeof ProfileSummarySchema>;
