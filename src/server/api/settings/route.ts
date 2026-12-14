import { z } from 'zod';
import {
  AIApplyModeSchema,
  AIProviderSchema,
  LocalLlmPresetSchema,
  PaperFormatSchema,
  ProviderModelMapSchema,
  ThemePreferenceSchema,
} from '@/types';
import { AppLocaleSchema, LOCALE_COOKIE_NAME } from '@/lib/i18n/locales';
import { AI_MODEL_PRESETS, LOCAL_LLM_PRESETS } from '@/lib/ai';
import { validateLocalLlmBaseUrl } from '@/lib/security';
import { settingsRepo } from '@/lib/db/repositories';
import { jsonError, jsonOk, parseJsonBody, withAuth } from '@/server/route-helpers';
import { queueResponseCookie } from '@/server/request-context';

const UpdateSettingsSchema = z.object({
  theme: ThemePreferenceSchema.optional(),
  locale: AppLocaleSchema.optional(),
  defaultPaperSize: PaperFormatSchema.optional(),
  aiProvider: AIProviderSchema.optional(),
  aiModel: z.string().trim().max(120).optional(),
  aiModels: ProviderModelMapSchema.optional(),
  aiAutoFallback: z.boolean().optional(),
  aiApplyMode: AIApplyModeSchema.optional(),
  localLlmPreset: LocalLlmPresetSchema.optional(),
  localLlmBaseUrl: z.string().trim().max(300).optional(),
  localLlmModel: z.string().trim().max(120).optional(),
  localLlmFastMode: z.boolean().optional(),
  openAiKey: z.string().max(500).nullable().optional(),
  anthropicKey: z.string().max(500).nullable().optional(),
  geminiKey: z.string().max(500).nullable().optional(),
  localLlmKey: z.string().max(500).nullable().optional(),
  privacyRedactPii: z.boolean().optional(),
});

export async function GET() {
  return withAuth((user) => {
    const settings = settingsRepo.getOrCreate(user.id);
    return jsonOk({ settings, presets: AI_MODEL_PRESETS, localPresets: LOCAL_LLM_PRESETS });
  });
}

async function handleSettingsUpdate(req: Request) {
  return withAuth(async (user) => {
    const body = await parseJsonBody(req, UpdateSettingsSchema);
    if (!body.ok) return body.response;

    const patch = { ...body.data };
    if (patch.localLlmBaseUrl !== undefined) {
      const urlCheck = validateLocalLlmBaseUrl(patch.localLlmBaseUrl);
      if (!urlCheck.ok) {
        return jsonError(urlCheck.error, 'INVALID_LOCAL_URL', 400);
      }
      patch.localLlmBaseUrl = urlCheck.normalizedUrl;
    }

    const settings = settingsRepo.update(user.id, patch);
    if (body.data.locale) {
      queueResponseCookie(LOCALE_COOKIE_NAME, settings.locale, {
        path: '/',
        maxAge: 31536000,
        sameSite: 'lax',
      });
    }
    return jsonOk({ settings });
  });
}

export async function PUT(req: Request) {
  return handleSettingsUpdate(req);
}

export async function PATCH(req: Request) {
  return handleSettingsUpdate(req);
}
