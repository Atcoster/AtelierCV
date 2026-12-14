import * as React from 'react';
import { Archive, ChevronDown, ExternalLink, FileText } from 'lucide-react';
import { Badge, Card } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { LinkedInClipperCard } from './linkedin-clipper-card';

export const LINKEDIN_DATA_EXPORT_URL =
  'https://www.linkedin.com/mypreferences/d/download-my-data';

export interface LinkedInExportGuideProps {
  compact?: boolean;
  collapsible?: boolean;
  defaultExpanded?: boolean;
}

export function LinkedInExportGuide({
  compact = false,
  collapsible = true,
  defaultExpanded = false,
}: LinkedInExportGuideProps) {
  const { t } = useI18n();
  const [expanded, setExpanded] = React.useState(defaultExpanded);
  const guideId = React.useId();
  const showDetails = !collapsible || expanded;

  return (
    <div className="space-y-2.5">
      {collapsible && (
        <div className="flex items-start sm:items-center justify-between gap-2.5 rounded-xl border border-[var(--accent)]/35 bg-[var(--accent-tint)]/35 px-3 py-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0 flex-1">
            <Archive className="h-4 w-4 shrink-0 text-[var(--accent-fg)]" aria-hidden="true" />
            <span className="text-[12.5px] font-semibold text-[var(--ink-primary)]">
              {t('create.linkedinGuideZipTitle')}
            </span>
            <Badge tone="accent" className="max-w-full shrink-0">
              {t('create.linkedinGuideZipBadge')}
            </Badge>
            <p className="w-full sm:w-auto sm:flex-1 text-[12px] text-[var(--ink-secondary)] line-clamp-2 sm:line-clamp-1 min-w-0">
              {t('create.linkedinGuideZipDesc')}
            </p>
          </div>
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={guideId}
            aria-label={t('create.linkedinGuideSectionTitle')}
            onClick={() => setExpanded((prev) => !prev)}
            className={cn(
              'inline-flex shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-2',
              'min-h-[44px] min-w-[44px] sm:min-h-[32px] sm:min-w-[32px] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)]',
              'transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
            )}
          >
            <ChevronDown
              className={cn(
                'h-4 w-4 transition-transform duration-150',
                expanded && 'rotate-180',
              )}
              aria-hidden="true"
            />
          </button>
        </div>
      )}

      {showDetails && (
        <div id={guideId} className="space-y-3">
          <LinkedInClipperCard compact={compact} />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Card
            surface="tray"
            padding={compact ? 'sm' : 'md'}
            className="flex flex-col justify-between gap-2.5 border-[var(--accent)]/40 bg-[var(--accent-tint)]/30"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <Archive className="h-4 w-4 shrink-0 text-[var(--accent-fg)]" aria-hidden="true" />
                  <h4 className="text-[13px] font-semibold text-[var(--ink-primary)]">
                    {t('create.linkedinGuideZipTitle')}
                  </h4>
                </div>
                <Badge tone="accent">{t('create.linkedinGuideZipBadge')}</Badge>
              </div>
              <p className="text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
                {t('create.linkedinGuideZipDesc')}
              </p>
              <p className="text-[12px] leading-relaxed text-[var(--ink-muted)]">
                {t('create.linkedinGuideZipSteps')}
              </p>
            </div>

            <div>
              <a
                href={LINKEDIN_DATA_EXPORT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  'inline-flex items-center justify-center gap-1.5 rounded-lg border px-2.5 min-h-[44px] sm:min-h-[32px] text-[12.5px] font-semibold',
                  'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]',
                  'transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
                )}
              >
                <span>{t('create.linkedinGuideZipOpenBtn')}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </a>
            </div>
          </Card>

          <Card
            surface="tray"
            padding={compact ? 'sm' : 'md'}
            className="flex flex-col justify-between gap-2 border-[var(--border-hairline)]"
          >
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="h-4 w-4 shrink-0 text-[var(--ink-muted)]" aria-hidden="true" />
                  <h4 className="text-[13px] font-semibold text-[var(--ink-primary)]">
                    {t('create.linkedinGuidePdfTitle')}
                  </h4>
                </div>
                <Badge tone="neutral">{t('create.linkedinGuidePdfBadge')}</Badge>
              </div>
              <p className="text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
                {t('create.linkedinGuidePdfDesc')}
              </p>
            </div>
            <p className="text-[12px] leading-relaxed text-[var(--ink-muted)]">
              {t('create.linkedinGuidePdfSteps')}
            </p>
          </Card>
          </div>
        </div>
      )}
    </div>
  );
}
