import { z } from 'zod';
import { AppLocaleSchema } from '@/lib/i18n/locales';
import { AIProviderSchema, LocalLlmPresetSchema, ProviderModelMapSchema } from './ai';
import { PaperFormatSchema } from './common';

export const ThemePreferenceSchema = z.enum(['light', 'dark', 'system']);
export type ThemePreference = z.infer<typeof ThemePreferenceSchema>;

export const AIApplyModeSchema = z.enum(['autopilot', 'review']);
export type AIApplyMode = z.infer<typeof AIApplyModeSchema>;

export const UserSettingsSchema = z.object({
  userId: z.string(),
  theme: ThemePreferenceSchema.default('light'),
  locale: AppLocaleSchema.default('en'),
  defaultPaperSize: PaperFormatSchema.default('A4'),
  aiProvider: AIProviderSchema.default('auto'),
  aiModel: z.string().default(''),
  aiModels: ProviderModelMapSchema.default({}),
  aiAutoFallback: z.boolean().default(true),
  aiApplyMode: AIApplyModeSchema.default('review'),
  localLlmPreset: LocalLlmPresetSchema.default('ollama'),
  localLlmBaseUrl: z.string().default('http://localhost:11434'),
  localLlmModel: z.string().default(''),
  localLlmFastMode: z.boolean().default(false),
  hasOpenAiKey: z.boolean().default(false),
  hasAnthropicKey: z.boolean().default(false),
  hasGeminiKey: z.boolean().default(false),
  hasLocalLlmKey: z.boolean().default(false),
  privacyRedactPii: z.boolean().default(true),
  updatedAt: z.string(),
});

export type UserSettings = z.infer<typeof UserSettingsSchema>;

export const UploadedAssetKindSchema = z.enum([
  'cv-pdf',
  'cv-docx',
  'linkedin-zip',
  'profile-photo',
  'other',
]);

export type UploadedAssetKind = z.infer<typeof UploadedAssetKindSchema>;

export const UploadedAssetSchema = z.object({
  id: z.string(),
  userId: z.string(),
  kind: UploadedAssetKindSchema,
  originalName: z.string(),
  mimeType: z.string(),
  sizeBytes: z.number().int().nonnegative(),
  sha256: z.string(),
  storagePath: z.string(),
  createdAt: z.string(),
});

export type UploadedAsset = z.infer<typeof UploadedAssetSchema>;
