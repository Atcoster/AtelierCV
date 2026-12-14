import type { CareerProfile, CVDesignConfig, TemplateMetadata } from '@/types';
import type { AppLocale } from '@/lib/i18n';
import { applyTemplateToDesign, getLocalizedSampleProfile } from '@/lib/templates';
import { getPaperSize } from './template-shared';

export interface CreateCvFromTemplateInput {
  template: TemplateMetadata;
  title: string;
  targetRole: string;
  targetCompany: string;
  paperFormat: 'A4' | 'Letter';
  profileSource: 'user' | 'sample';
  userProfile: CareerProfile | null;
  tailorWithAi: boolean;
  locale: AppLocale;
  initialDesignOverride?: CVDesignConfig;
  isCustomTemplate: boolean;
  saveFailedMessage: string;
  genericErrorMessage: string;
}

export async function createCvFromTemplate({
  template,
  title,
  targetRole,
  targetCompany,
  paperFormat,
  profileSource,
  userProfile,
  tailorWithAi,
  locale,
  initialDesignOverride,
  isCustomTemplate,
  saveFailedMessage,
  genericErrorMessage,
}: CreateCvFromTemplateInput): Promise<string> {
  const baseDesign =
    initialDesignOverride ??
    (isCustomTemplate ? template.defaultDesign : applyTemplateToDesign(template.id));
  const designConfig: CVDesignConfig = {
    ...baseDesign,
    templateId: template.id,
    documentLocale: locale,
    paperSize: getPaperSize(paperFormat),
  };

  const profileSnapshot =
    profileSource === 'user' && userProfile
      ? userProfile
      : getLocalizedSampleProfile(locale);

  let createdId: string | undefined;

  if (tailorWithAi) {
    const res = await fetch('/api/cvs/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        templateId: template.id,
        profile: profileSnapshot,
      }),
    });

    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || saveFailedMessage);
    }

    const data = (await res.json()) as { id?: string; cv?: { id?: string } };
    createdId = data.cv?.id ?? data.id;

    if (createdId) {
      // Ensure paper format, custom tweaks, targetRole, and targetCompany are preserved
      await fetch(`/api/cvs/${encodeURIComponent(createdId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetRole: targetRole || undefined,
          targetCompany: targetCompany || undefined,
          designConfig,
        }),
      }).catch(() => undefined);
    }
  } else {
    const res = await fetch('/api/cvs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title,
        targetRole,
        targetCompany,
        templateId: template.id,
        profileSnapshot,
        designConfig,
      }),
    });

    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(body.error || saveFailedMessage);
    }

    const data = (await res.json()) as { id?: string; cv?: { id?: string } };
    createdId = data.cv?.id ?? data.id;
  }

  if (!createdId) {
    throw new Error(genericErrorMessage);
  }

  return createdId;
}
