import * as React from 'react';
import { useNavigate } from 'react-router';
import type { CareerProfile, CVDesignConfig, PaperFormat, TemplateMetadata } from '@/types';
import { useI18n } from '@/lib/i18n';
import { Button, Dialog, useToast } from '@/components/ui';
import { getTemplateGalleryCopy } from './template-i18n';
import { UseTemplateFormFields } from './use-template-form-fields';
import { createCvFromTemplate } from './use-template-submit';

export interface UseTemplateModalProps {
  template: TemplateMetadata | null;
  open: boolean;
  onClose: () => void;
  userProfile: CareerProfile | null;
  hasRealProfileContent: boolean;
  initialPaperFormat?: PaperFormat;
  initialDesignOverride?: CVDesignConfig;
  isCustomTemplate?: boolean;
}

export function UseTemplateModal({
  template,
  open,
  onClose,
  userProfile,
  hasRealProfileContent,
  initialPaperFormat = 'A4',
  initialDesignOverride,
  isCustomTemplate = false,
}: UseTemplateModalProps) {
  const navigate = useNavigate();
  const { pushToast } = useToast();
  const { locale, t } = useI18n();
  const copy = getTemplateGalleryCopy(locale);

  const [title, setTitle] = React.useState('');
  const [targetRole, setTargetRole] = React.useState('');
  const [targetCompany, setTargetCompany] = React.useState('');
  const [paperFormat, setPaperFormat] = React.useState<'A4' | 'Letter'>('A4');
  const [profileSource, setProfileSource] = React.useState<'user' | 'sample'>('user');
  const [tailorWithAi, setTailorWithAi] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open || !template) return;
    const ownerName =
      hasRealProfileContent && userProfile?.personalDetails.fullName.trim()
        ? userProfile.personalDetails.fullName.trim()
        : t('templates.defaultCvOwnerName');
    setTitle(`${ownerName} — ${template.name}`);
    setTargetRole(
      hasRealProfileContent && userProfile?.headline.trim()
        ? userProfile.headline.trim()
        : '',
    );
    setTargetCompany('');
    setPaperFormat(initialPaperFormat === 'Letter' ? 'Letter' : 'A4');
    setProfileSource(hasRealProfileContent ? 'user' : 'sample');
    setTailorWithAi(false);
    setError(null);
  }, [open, template, hasRealProfileContent, userProfile, initialPaperFormat, t]);

  if (!template) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    if (!title.trim()) {
      setError(copy.titleRequiredErr);
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const createdId = await createCvFromTemplate({
        template,
        title: title.trim(),
        targetRole: targetRole.trim(),
        targetCompany: targetCompany.trim(),
        paperFormat,
        profileSource,
        userProfile,
        tailorWithAi,
        locale,
        initialDesignOverride,
        isCustomTemplate,
        saveFailedMessage: t('errors.saveFailed'),
        genericErrorMessage: t('errors.generic'),
      });

      pushToast({
        title: copy.cvCreatedTitle,
        description: copy.cvCreatedDescPrefix.replace('{name}', template.name),
        tone: 'success',
      });
      onClose();
      navigate(`/editor/${createdId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errors.saveFailed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={copy.useModalTitlePrefix.replace('{name}', template.name)}
      description={copy.useModalDesc}
      size="md"
      closeDisabled={submitting}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={submitting}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" form="use-template-form" variant="primary" loading={submitting}>
            {copy.createOpenEditor}
          </Button>
        </>
      }
    >
      <form id="use-template-form" onSubmit={handleSubmit} className="space-y-4">
        <UseTemplateFormFields
          error={error}
          onClearError={() => setError(null)}
          title={title}
          onTitleChange={setTitle}
          targetRole={targetRole}
          onTargetRoleChange={setTargetRole}
          targetCompany={targetCompany}
          onTargetCompanyChange={setTargetCompany}
          paperFormat={paperFormat}
          onPaperFormatChange={setPaperFormat}
          profileSource={profileSource}
          onProfileSourceChange={setProfileSource}
          hasRealProfileContent={hasRealProfileContent}
          tailorWithAi={tailorWithAi}
          onTailorWithAiChange={setTailorWithAi}
        />
      </form>
    </Dialog>
  );
}
