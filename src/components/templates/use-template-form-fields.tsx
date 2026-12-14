import * as React from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { Button, ErrorBanner, Input, Select, Switch } from '@/components/ui';
import { getTemplateGalleryCopy } from './template-i18n';

export function UseTemplateFormFields({
  error,
  onClearError,
  title,
  onTitleChange,
  targetRole,
  onTargetRoleChange,
  targetCompany,
  onTargetCompanyChange,
  paperFormat,
  onPaperFormatChange,
  profileSource,
  onProfileSourceChange,
  hasRealProfileContent,
  tailorWithAi,
  onTailorWithAiChange,
}: {
  error: string | null;
  onClearError: () => void;
  title: string;
  onTitleChange: (val: string) => void;
  targetRole: string;
  onTargetRoleChange: (val: string) => void;
  targetCompany: string;
  onTargetCompanyChange: (val: string) => void;
  paperFormat: 'A4' | 'Letter';
  onPaperFormatChange: (val: 'A4' | 'Letter') => void;
  profileSource: 'user' | 'sample';
  onProfileSourceChange: (val: 'user' | 'sample') => void;
  hasRealProfileContent: boolean;
  tailorWithAi: boolean;
  onTailorWithAiChange: (val: boolean) => void;
}) {
  const { locale, t } = useI18n();
  const copy = getTemplateGalleryCopy(locale);
  const [showOptions, setShowOptions] = React.useState(false);

  return (
    <>
      {error && (
        <ErrorBanner message={error} onRetry={onClearError} retryLabel={t('common.close')} />
      )}

      <Input
        label={copy.docTitleLabel}
        value={title}
        onChange={(e) => onTitleChange(e.target.value)}
        placeholder={copy.docTitlePlaceholder}
        required
      />

      <div>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-expanded={showOptions}
          onClick={() => setShowOptions((prev) => !prev)}
          rightIcon={
            showOptions ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )
          }
        >
          {t('templates.moreOptionsToggle')}
        </Button>
      </div>

      {showOptions && (
        <div className="space-y-3 border-t border-[var(--border-hairline)] pt-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label={copy.targetRoleLabel}
              value={targetRole}
              onChange={(e) => onTargetRoleChange(e.target.value)}
              placeholder={copy.targetRolePlaceholder}
            />
            <Input
              label={copy.targetCompanyLabel}
              value={targetCompany}
              onChange={(e) => onTargetCompanyChange(e.target.value)}
              placeholder={copy.targetCompanyPlaceholder}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label={copy.paperFormatLabel}
              value={paperFormat}
              onChange={(e) => onPaperFormatChange(e.target.value as 'A4' | 'Letter')}
              options={[
                { value: 'A4', label: copy.paperA4Full },
                { value: 'Letter', label: copy.paperLetterFull },
              ]}
            />
            <Select
              label={copy.startingContentLabel}
              value={profileSource}
              onChange={(e) => onProfileSourceChange(e.target.value as 'user' | 'sample')}
              options={[
                {
                  value: 'user',
                  label: hasRealProfileContent
                    ? copy.myCareerProfileOpt
                    : copy.myEmptyProfileOpt,
                },
                {
                  value: 'sample',
                  label: copy.samplePersonaOpt,
                },
              ]}
            />
          </div>

          <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-3.5 py-2.5">
            <Switch
              checked={tailorWithAi}
              onCheckedChange={onTailorWithAiChange}
              label={t('templates.tailorWithAiLabel')}
            />
          </div>
        </div>
      )}
    </>
  );
}
