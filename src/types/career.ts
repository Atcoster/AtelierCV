import { z } from 'zod';
import { AppLocaleSchema, type AppLocale } from '@/lib/i18n/locales';

export const CoverLetterToneSchema = z.enum([
  'editorial',
  'executive',
  'technical',
  'warm-collaborative',
  'concise',
]);

export type CoverLetterTone = z.infer<typeof CoverLetterToneSchema>;

export const CoverLetterContentSchema = z.object({
  documentLocale: AppLocaleSchema.default('en'),
  templateId: z.string().max(80).default('editorial-classic'),
  accentColor: z.string().max(32).optional(),
  senderName: z.string().default(''),
  senderEmail: z.string().default(''),
  senderPhone: z.string().default(''),
  senderLocation: z.string().default(''),
  dateLine: z.string().default(''),
  recipientTitle: z.string().default('Hiring Team'),
  salutation: z.string().default('Dear Hiring Team,'),
  openingParagraph: z.string().default(''),
  bodyParagraphs: z.array(z.string()).default([]),
  closingParagraph: z.string().default(''),
  signOff: z.string().default('Sincerely,'),
  signatureName: z.string().default(''),
});

export type CoverLetterContent = Omit<
  z.infer<typeof CoverLetterContentSchema>,
  'documentLocale' | 'templateId'
> & {
  documentLocale?: AppLocale;
  templateId?: string;
};

export const CustomCoverLetterLayoutStyleSchema = z.enum([
  'editorial',
  'executive',
  'modern-split',
  'minimal',
  'bold-header',
  'left-sidebar',
  'monogram-frame',
  'ribbon-accent',
]);

export type CustomCoverLetterLayoutStyle = z.infer<
  typeof CustomCoverLetterLayoutStyleSchema
>;

export const CustomCoverLetterTemplateSchema = z.object({
  id: z.string().max(120),
  userId: z.string(),
  name: z.string().min(1).max(120),
  description: z.string().max(500).default(''),
  tone: CoverLetterToneSchema.default('editorial'),
  layoutStyle: CustomCoverLetterLayoutStyleSchema.default('editorial'),
  accentColor: z.string().max(32).default('#1B4332'),
  fontPairing: z.string().max(64).default('Newsreader + Plus Jakarta Sans'),
  openingGuidance: z.string().max(600).default(''),
  bodyGuidance: z.string().max(800).default(''),
  closingGuidance: z.string().max(600).default(''),
  samplePrompt: z.string().max(400).default(''),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type CustomCoverLetterTemplate = z.infer<
  typeof CustomCoverLetterTemplateSchema
>;

export const CoverLetterSchema = z.object({
  id: z.string(),
  userId: z.string(),
  cvId: z.string().nullable().default(null),
  jobAnalysisId: z.string().nullable().default(null),
  title: z.string(),
  recipientName: z.string().default(''),
  companyName: z.string().default(''),
  roleTitle: z.string().default(''),
  tone: CoverLetterToneSchema.default('editorial'),
  content: CoverLetterContentSchema,
  isDemo: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type CoverLetter = Omit<
  z.infer<typeof CoverLetterSchema>,
  'content'
> & {
  content: CoverLetterContent;
};

export const ApplicationStatusSchema = z
  .string()
  .trim()
  .min(1)
  .max(48)
  .regex(/^[a-z0-9][a-z0-9_-]*$/);

export type ApplicationStatus = z.infer<typeof ApplicationStatusSchema>;

export const ApplicationColumnToneSchema = z.enum([
  'neutral',
  'accent',
  'info',
  'warning',
  'success',
  'danger',
]);

export type ApplicationColumnTone = z.infer<typeof ApplicationColumnToneSchema>;

export const ApplicationPipelineColumnSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1)
    .max(48)
    .regex(/^[a-z0-9][a-z0-9_-]*$/),
  label: z.string().trim().min(1).max(60),
  tone: ApplicationColumnToneSchema.default('neutral'),
  isDefault: z.boolean().default(false),
  order: z.number().int().min(0).default(0),
});

export type ApplicationPipelineColumn = z.infer<typeof ApplicationPipelineColumnSchema>;

export const DEFAULT_APPLICATION_COLUMNS: ApplicationPipelineColumn[] = [
  { id: 'saved', label: 'Saved', tone: 'neutral', isDefault: true, order: 0 },
  { id: 'applied', label: 'Applied', tone: 'success', isDefault: true, order: 1 },
  { id: 'interviewing', label: 'Interviewing', tone: 'warning', isDefault: true, order: 2 },
  { id: 'offer', label: 'Offer', tone: 'accent', isDefault: true, order: 3 },
  { id: 'archived', label: 'Archived', tone: 'neutral', isDefault: true, order: 4 },
];

export const ApplicationPrioritySchema = z.enum(['low', 'medium', 'high']);

export type ApplicationPriority = z.infer<typeof ApplicationPrioritySchema>;

export const JobApplicationSchema = z.object({
  id: z.string(),
  userId: z.string(),
  cvId: z.string().nullable().default(null),
  coverLetterId: z.string().nullable().default(null),
  jobAnalysisId: z.string().nullable().default(null),
  companyName: z.string(),
  roleTitle: z.string(),
  location: z.string().default(''),
  jobUrl: z.string().nullable().default(null),
  status: ApplicationStatusSchema.default('saved'),
  appliedAt: z.string().nullable().default(null),
  followUpAt: z.string().nullable().default(null),
  salaryRange: z.string().default(''),
  notes: z.string().default(''),
  recruiterName: z.string().default(''),
  recruiterEmail: z.string().default(''),
  nextStep: z.string().default(''),
  priority: ApplicationPrioritySchema.default('medium'),
  isDemo: z.boolean().default(false),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type JobApplication = z.infer<typeof JobApplicationSchema>;

export const ExtractedVacancySchema = z.object({
  companyName: z.string().default(''),
  roleTitle: z.string().default(''),
  location: z.string().default(''),
  salaryRange: z.string().default(''),
  jobUrl: z.string().default(''),
  notes: z.string().default(''),
  summary: z.string().default(''),
});

export type ExtractedVacancy = z.infer<typeof ExtractedVacancySchema>;
