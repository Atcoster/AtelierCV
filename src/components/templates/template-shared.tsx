import type {
  CareerProfile,
  CustomCVTemplate,
  PaperFormat,
  TemplateMetadata,
} from '@/types';
import { getTemplateById } from '@/lib/templates';
import { useI18n } from '@/lib/i18n';
import { Badge } from '@/components/ui';

export const ATS_BADGE_MAP: Record<
  TemplateMetadata['atsCompatibility'],
  { key: string; tone: 'success' | 'info' | 'warning' }
> = {
  highest: { key: 'templates.atsHighest', tone: 'success' },
  high: { key: 'templates.atsHigh', tone: 'info' },
  balanced: { key: 'templates.atsBalanced', tone: 'warning' },
};

export function AtsBadge({
  compatibility,
}: {
  compatibility: TemplateMetadata['atsCompatibility'];
}) {
  const { t } = useI18n();
  const meta = ATS_BADGE_MAP[compatibility];
  return <Badge tone={meta.tone}>{t(meta.key)}</Badge>;
}

export function DualToneDot({
  primary,
  accent,
}: {
  primary: string;
  accent: string;
}) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-3 w-3 shrink-0 overflow-hidden rounded-full border border-black/20"
      title={`${primary} / ${accent}`}
    >
      <span className="h-full w-1/2" style={{ backgroundColor: primary }} />
      <span className="h-full w-1/2" style={{ backgroundColor: accent }} />
    </span>
  );
}

export function isPremiumTemplate(template: TemplateMetadata): boolean {
  return template.tier === 'premium' || template.category === 'premium';
}

export function getPaperSize(format: 'A4' | 'Letter'): {
  format: Extract<PaperFormat, 'A4' | 'Letter'>;
  widthMm: number;
  heightMm: number;
} {
  return format === 'Letter'
    ? { format: 'Letter', widthMm: 215.9, heightMm: 279.4 }
    : { format: 'A4', widthMm: 210, heightMm: 297 };
}

export function profileHasContent(profile: CareerProfile | null): boolean {
  if (!profile) return false;
  return Boolean(
    profile.personalDetails.fullName.trim() ||
      profile.workExperience.length > 0 ||
      profile.education.length > 0 ||
      profile.summary.trim(),
  );
}

export function customTemplateToMetadata(
  tpl: CustomCVTemplate,
  t: (key: string, params?: Record<string, string | number>) => string,
): TemplateMetadata {
  const base = getTemplateById(tpl.baseTemplateId);
  return {
    id: tpl.id,
    name: tpl.name,
    tagline:
      tpl.description.trim() ||
      (tpl.samplePrompt
        ? t('templates.customPromptPrefix', { prompt: tpl.samplePrompt })
        : t('templates.customDefaultTagline')),
    description: tpl.description.trim() || t('templates.customDefaultDesc'),
    category: tpl.category,
    tier: base.tier ?? 'classic',
    jobRoles: base.jobRoles ?? [],
    industries: base.industries,
    seniorityLevels: base.seniorityLevels,
    atsCompatibility: tpl.designConfig.atsFriendlyMode
      ? 'highest'
      : base.atsCompatibility,
    supportsPhoto: base.supportsPhoto,
    recommendedPhotoFrame:
      tpl.designConfig.photoSettings.frame || base.recommendedPhotoFrame,
    blueprint: tpl.designConfig.layout.blueprint,
    defaultDesign: tpl.designConfig,
    isFeatured: false,
  };
}
