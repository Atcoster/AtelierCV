import { Camera } from 'lucide-react';
import { Button, Input, Textarea } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile } from '@/types';
import { PHOTO_FRAME_LABEL_KEYS } from './section-config';
import type { SectionBodyProps } from './types';
import { SummaryAiBar } from './summary-ai-bar';

export function PersonalDetailsSection({
  profile,
  design,
  onProfileChange,
  onOpenPhotoStudio,
}: SectionBodyProps) {
  const { t } = useI18n();
  const hasPhoto = Boolean(profile.personalDetails.photoConfig.dataUrl);

  const updatePersonal = (patch: Partial<CareerProfile['personalDetails']>) => {
    onProfileChange({
      ...profile,
      personalDetails: { ...profile.personalDetails, ...patch },
    });
  };

  return (
    <>
      <div className="flex items-center justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3">
        <div className="min-w-0">
          <p className="text-[13px] font-semibold text-[var(--ink-primary)]">
            {t('editor.profilePhoto')}
          </p>
          <p className="text-[12px] text-[var(--ink-muted)] truncate">
            {hasPhoto
              ? t('editor.photoFrameSummary', {
                  frame: t(
                    PHOTO_FRAME_LABEL_KEYS[design.photoSettings.frame] ??
                      'photoStudio.frameRounded',
                  ),
                })
              : t('editor.optionalHeadshot')}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenPhotoStudio}
          leftIcon={<Camera className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('editor.openPhotoStudio')}
        </Button>
      </div>

      <div className="space-y-3">
        <Input
          label={t('editor.fieldFullName')}
          value={profile.personalDetails.fullName}
          onChange={(e) => updatePersonal({ fullName: e.target.value })}
        />
        <Input
          label={t('editor.fieldEmail')}
          type="email"
          value={profile.personalDetails.email}
          onChange={(e) => updatePersonal({ email: e.target.value })}
        />
        <div className="grid grid-cols-1 @[440px]:grid-cols-2 gap-2.5">
          <Input
            label={t('editor.fieldPhone')}
            value={profile.personalDetails.phone}
            onChange={(e) => updatePersonal({ phone: e.target.value })}
          />
          <Input
            label={t('editor.fieldLocation')}
            value={profile.personalDetails.location}
            onChange={(e) => updatePersonal({ location: e.target.value })}
          />
        </div>
        <Input
          label={t('editor.fieldLinkedinUrl')}
          value={profile.personalDetails.linkedinUrl}
          onChange={(e) => updatePersonal({ linkedinUrl: e.target.value })}
        />
        <Input
          label={t('editor.fieldWebsite')}
          value={profile.personalDetails.website}
          onChange={(e) => updatePersonal({ website: e.target.value })}
        />
        <Input
          label={t('editor.fieldGithubUrl')}
          value={profile.personalDetails.githubUrl}
          onChange={(e) => updatePersonal({ githubUrl: e.target.value })}
        />
      </div>
    </>
  );
}

export function SummarySection({ cvId, profile, onProfileChange }: SectionBodyProps) {
  const { t } = useI18n();

  return (
    <div className="space-y-3">
      <Input
        label={t('editor.fieldHeadline')}
        value={profile.headline}
        onChange={(e) => onProfileChange({ ...profile, headline: e.target.value })}
      />
      <Textarea
        label={t('editor.fieldSummary')}
        rows={5}
        value={profile.summary}
        onChange={(e) => onProfileChange({ ...profile, summary: e.target.value })}
      />
      <SummaryAiBar cvId={cvId} profile={profile} onProfileChange={onProfileChange} />
    </div>
  );
}
