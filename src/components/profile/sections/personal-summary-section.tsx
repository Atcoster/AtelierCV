import * as React from 'react';
import { Camera } from 'lucide-react';
import {
  Button,
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  Input,
} from '@/components/ui';
import { resolvePhotoSource } from '@/components/cv-renderer';
import { useI18n } from '@/lib/i18n';
import { PersonalHeadlineCard } from './personal-headline-card';
import { PersonalLinksEditor } from './personal-links-editor';
import { removeItemById, type SectionEditorProps } from './section-helpers';

export function PersonalAndSummarySection({
  profile,
  onChange,
  onOpenPhotoStudio,
}: SectionEditorProps) {
  const { t } = useI18n();
  const details = profile.personalDetails;
  const photoSrc = resolvePhotoSource(details.photoConfig);
  const [pendingRemoveLink, setPendingRemoveLink] = React.useState<{
    id: string;
    label: string;
  } | null>(null);

  const updateDetails = (patch: Partial<typeof details>) => {
    onChange((prev) => ({
      ...prev,
      personalDetails: { ...prev.personalDetails, ...patch },
    }));
  };

  return (
    <div className="space-y-5">
      <Card surface="tile" padding="lg" data-coach-target="personal" className="space-y-5">
        <CardHeader className="mb-0">
          <div>
            <CardTitle>{t('profile.personalDetails')}</CardTitle>
            <CardDescription>{t('profile.subtitle')}</CardDescription>
          </div>
          {onOpenPhotoStudio && (
            <Button
              variant="outline"
              size="sm"
              onClick={onOpenPhotoStudio}
              leftIcon={<Camera className="h-4 w-4" aria-hidden="true" />}
            >
              {details.photoConfig.dataUrl || details.photoConfig.assetId
                ? t('profile.editPhotoStudio')
                : t('profile.addPhoto')}
            </Button>
          )}
        </CardHeader>

        {(photoSrc || details.photoConfig.assetId) && (
          <div className="flex items-center gap-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3.5">
            {photoSrc ? (
              <img
                src={photoSrc}
                alt={details.photoConfig.alt || t('profile.portraitAlt')}
                className="h-14 w-14 rounded-full object-cover border border-[var(--border-strong)]"
              />
            ) : (
              <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-tile)] text-[var(--ink-muted)]">
                <Camera className="h-5 w-5" aria-hidden="true" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
                {t('profile.portraitActiveTitle')}
              </p>
              <p className="text-[12px] text-[var(--ink-muted)]">
                {t('profile.portraitActiveDesc')}
              </p>
            </div>
            {onOpenPhotoStudio && (
              <Button variant="ghost" size="sm" onClick={onOpenPhotoStudio}>
                {t('profile.adjustCrop')}
              </Button>
            )}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Input
            label={t('profile.fieldFullName')}
            value={details.fullName}
            onChange={(e) => updateDetails({ fullName: e.target.value })}
            placeholder="Elena Vance"
          />
          <Input
            label={t('profile.fieldPreferredName')}
            value={details.preferredName ?? ''}
            onChange={(e) => updateDetails({ preferredName: e.target.value })}
            placeholder={t('profile.placeholderPreferredName')}
          />
          <Input
            label={t('profile.fieldEmail')}
            type="email"
            value={details.email}
            onChange={(e) => updateDetails({ email: e.target.value })}
            placeholder={t('create.wizardEmailPlaceholder')}
          />
          <Input
            label={t('profile.fieldPhone')}
            value={details.phone}
            onChange={(e) => updateDetails({ phone: e.target.value })}
            placeholder="+41 44 580 19 40"
          />
          <Input
            label={t('profile.fieldCityCountry')}
            value={details.location}
            onChange={(e) => updateDetails({ location: e.target.value })}
            placeholder={t('profile.placeholderCityCountry')}
          />
          <Input
            label={t('profile.fieldPersonalWebsite')}
            type="url"
            value={details.website}
            onChange={(e) => updateDetails({ website: e.target.value })}
            placeholder={t('profile.placeholderWebsite')}
          />
          <Input
            label={t('profile.fieldLinkedinUrl')}
            type="url"
            value={details.linkedinUrl}
            onChange={(e) => updateDetails({ linkedinUrl: e.target.value })}
            placeholder="https://linkedin.com/in/..."
          />
          <Input
            label={t('profile.fieldGithubUrl')}
            type="url"
            value={details.githubUrl}
            onChange={(e) => updateDetails({ githubUrl: e.target.value })}
            placeholder="https://github.com/..."
          />
        </div>

        <PersonalLinksEditor
          links={details.links}
          onUpdateLinks={(links) => updateDetails({ links })}
          onRequestRemove={setPendingRemoveLink}
        />
      </Card>

      <PersonalHeadlineCard
        headline={profile.headline}
        summary={profile.summary}
        onChange={onChange}
      />

      <ConfirmDialog
        open={Boolean(pendingRemoveLink)}
        onClose={() => setPendingRemoveLink(null)}
        onConfirm={() => {
          if (!pendingRemoveLink) return;
          updateDetails({ links: removeItemById(details.links, pendingRemoveLink.id) });
          setPendingRemoveLink(null);
        }}
        title={t('profile.confirmRemoveLinkTitle')}
        description={
          pendingRemoveLink
            ? t('profile.confirmRemoveLinkDesc', { label: pendingRemoveLink.label })
            : ''
        }
        confirmLabel={t('profile.confirmRemoveLinkBtn')}
      />
    </div>
  );
}
