import { z } from 'zod';

export const SourceTypeSchema = z.enum([
  'pdf',
  'docx',
  'linkedin-zip',
  'manual',
  'ai-assisted',
  'url',
  'seed',
]);

export type SourceType = z.infer<typeof SourceTypeSchema>;

export const SourceRefSchema = z.object({
  id: z.string().optional(),
  sourceType: SourceTypeSchema,
  fileName: z.string().optional(),
  sectionHint: z.string().optional(),
  extractedAt: z.string().optional(),
  confidence: z.number().min(0).max(1).optional(),
  snippet: z.string().optional(),
});

export type SourceRef = z.infer<typeof SourceRefSchema>;

export const DiagnosticSeveritySchema = z.enum(['info', 'warning', 'error', 'success']);
export type DiagnosticSeverity = z.infer<typeof DiagnosticSeveritySchema>;

export const DiagnosticCategorySchema = z.enum([
  'completeness',
  'impact',
  'formatting',
  'ats',
  'evidence',
]);

export const ProfileDiagnosticSchema = z.object({
  id: z.string(),
  severity: DiagnosticSeveritySchema,
  category: DiagnosticCategorySchema,
  section: z.string(),
  field: z.string().optional(),
  title: z.string(),
  message: z.string(),
  suggestion: z.string().optional(),
});

export type ProfileDiagnostic = z.infer<typeof ProfileDiagnosticSchema>;

export const SafeUserSchema = z.object({
  id: z.string(),
  email: z.string().email(),
  name: z.string(),
  role: z.enum(['member', 'admin']).default('member'),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type SafeUser = z.infer<typeof SafeUserSchema>;

export const PaperFormatSchema = z.enum(['A4', 'Letter', 'Custom']);
export type PaperFormat = z.infer<typeof PaperFormatSchema>;
