import { ExternalLink, Globe, RefreshCw } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { isSafeHttpUrl } from './dossier-helpers';

export interface DossierUrlBarProps {
  jobUrl: string;
  jobUrlError?: string;
  extracting: boolean;
  saving: boolean;
  isEditing: boolean;
  onChangeUrl: (value: string) => void;
  onExtract: () => void;
}

export function DossierUrlBar({
  jobUrl,
  jobUrlError,
  extracting,
  saving,
  isEditing,
  onChangeUrl,
  onExtract,
}: DossierUrlBarProps) {
  const { t } = useI18n();

  return (
    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3.5 space-y-2.5">
      <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-2.5 items-end">
        <Input
          label={t('applications.jobPostingUrlLabel')}
          type="url"
          placeholder={t('applications.jobPostingUrlPlaceholder')}
          value={jobUrl}
          leftAddon={<Globe className="h-4 w-4" aria-hidden="true" />}
          onChange={(e) => onChangeUrl(e.target.value)}
          error={jobUrlError}
        />
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            loading={extracting}
            disabled={saving || !jobUrl.trim()}
            onClick={onExtract}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />}
            className="flex-1 sm:flex-none"
          >
            {extracting
              ? t('applications.extractingButton')
              : isEditing
                ? t('applications.reExtractButton')
                : t('applications.extractButton')}
          </Button>
          {isSafeHttpUrl(jobUrl) && (
            <a
              href={jobUrl.trim()}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t('applications.openVacancyButton')}
              className="inline-flex min-h-[44px] sm:min-h-[40px] items-center justify-center gap-1.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-tile)] px-3 text-[13px] font-medium text-[var(--ink-primary)] hover:bg-[var(--bg-canvas)]"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
