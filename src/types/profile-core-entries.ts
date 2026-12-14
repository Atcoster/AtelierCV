import { z } from 'zod';
import { SourceRefSchema } from './common';

export const ProfileLinkSchema = z.object({
  id: z.string(),
  label: z.string(),
  url: z.string(),
});

export type ProfileLink = z.infer<typeof ProfileLinkSchema>;

const SAFE_PHOTO_DATA_URI_REGEX = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/i;
const SAFE_AVATAR_PATH_REGEX = /^\/api\/assets\/avatar(?:\?(?!.*\.\.)[A-Za-z0-9_=&%.-]*)?$/;

/**
 * Validates that a profile photo URL is empty, a local avatar asset route,
 * or a raster base64 data URI (PNG, JPEG, or WEBP), rejecting SVG and arbitrary URIs.
 */
export function isAllowedPhotoDataUrl(value: string | null | undefined): boolean {
  if (value === null || value === undefined || value === '') return true;
  if (SAFE_AVATAR_PATH_REGEX.test(value)) return true;
  return SAFE_PHOTO_DATA_URI_REGEX.test(value);
}

export const ProfilePhotoConfigSchema = z.object({
  assetId: z.string().max(128).nullable().default(null),
  dataUrl: z
    .string()
    .max(6_000_000)
    .nullable()
    .default(null)
    .refine((val) => isAllowedPhotoDataUrl(val), {
      message: 'Photo URL must be empty, /api/assets/avatar, or a base64 PNG/JPEG/WEBP data URI.',
    }),
  alt: z.string().max(240).default('Profile portrait'),
  cropZoom: z.number().min(1).max(3).default(1),
  cropX: z.number().min(-100).max(100).default(0),
  cropY: z.number().min(-100).max(100).default(0),
});

export type ProfilePhotoConfig = z.infer<typeof ProfilePhotoConfigSchema>;

export const PersonalDetailsSchema = z.object({
  fullName: z.string().default(''),
  preferredName: z.string().optional(),
  email: z.string().default(''),
  phone: z.string().default(''),
  location: z.string().default(''),
  website: z.string().default(''),
  linkedinUrl: z.string().default(''),
  githubUrl: z.string().default(''),
  portfolioUrl: z.string().default(''),
  links: z.array(ProfileLinkSchema).default([]),
  photoConfig: ProfilePhotoConfigSchema.default({
    assetId: null,
    dataUrl: null,
    alt: 'Profile portrait',
    cropZoom: 1,
    cropX: 0,
    cropY: 0,
  }),
  sourceRefs: z.array(SourceRefSchema).default([]),
});

export type PersonalDetails = z.infer<typeof PersonalDetailsSchema>;

export const WorkModeSchema = z.enum(['', 'remote', 'hybrid', 'onsite']);
export type WorkMode = z.infer<typeof WorkModeSchema>;

export const WorkExperienceItemSchema = z.object({
  id: z.string(),
  company: z.string(),
  role: z.string(),
  location: z.string().default(''),
  workMode: WorkModeSchema.default(''),
  employmentType: z.string().default('Full-time'),
  startDate: z.string().default(''),
  endDate: z.string().default(''),
  isCurrent: z.boolean().default(false),
  summary: z.string().default(''),
  highlights: z.array(z.string()).default([]),
  technologies: z.array(z.string()).default([]),
  metrics: z.array(z.string()).default([]),
  sourceRefs: z.array(SourceRefSchema).default([]),
});

export type WorkExperienceItem = Omit<
  z.infer<typeof WorkExperienceItemSchema>,
  'workMode'
> & {
  workMode?: WorkMode;
};

export const EducationItemSchema = z.object({
  id: z.string(),
  institution: z.string(),
  degree: z.string(),
  fieldOfStudy: z.string().default(''),
  location: z.string().default(''),
  startDate: z.string().default(''),
  endDate: z.string().default(''),
  gpaOrGrade: z.string().default(''),
  honors: z.string().default(''),
  coursework: z.array(z.string()).default([]),
  sourceRefs: z.array(SourceRefSchema).default([]),
});

export type EducationItem = z.infer<typeof EducationItemSchema>;

export const SkillCategoryItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.string().default('Core'),
  proficiency: z
    .enum(['foundational', 'working', 'proficient', 'expert'])
    .default('proficient'),
  years: z.number().min(0).max(50).optional(),
  sourceRefs: z.array(SourceRefSchema).default([]),
});

export type SkillItem = z.infer<typeof SkillCategoryItemSchema>;

export const CertificationItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  issuer: z.string().default(''),
  issueDate: z.string().default(''),
  expiryDate: z.string().default(''),
  credentialId: z.string().default(''),
  credentialUrl: z.string().default(''),
  sourceRefs: z.array(SourceRefSchema).default([]),
});

export type CertificationItem = z.infer<typeof CertificationItemSchema>;

export const LanguageItemSchema = z.object({
  id: z.string(),
  language: z.string(),
  proficiency: z
    .enum(['Native', 'Bilingual', 'Full Professional', 'Professional Working', 'Limited Working', 'Elementary'])
    .default('Full Professional'),
  cefrLevel: z.string().optional(),
  sourceRefs: z.array(SourceRefSchema).default([]),
});

export type LanguageItem = z.infer<typeof LanguageItemSchema>;

export const ProjectItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  role: z.string().default(''),
  organization: z.string().default(''),
  startDate: z.string().default(''),
  endDate: z.string().default(''),
  url: z.string().default(''),
  summary: z.string().default(''),
  highlights: z.array(z.string()).default([]),
  technologies: z.array(z.string()).default([]),
  sourceRefs: z.array(SourceRefSchema).default([]),
});

export type ProjectItem = z.infer<typeof ProjectItemSchema>;
