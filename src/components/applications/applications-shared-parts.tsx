import { Link } from 'react-router';
import { Building2, FileText, Mail, Sparkles } from 'lucide-react';
import type {
  ApplicationPriority,
  CoverLetter,
  CVDocument,
  JobAnalysis,
  JobApplication,
} from '@/types';
import { Badge } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { computeAnalysisMatchStats } from './dossier-helpers';

export function PriorityBadge({ priority }: { priority?: ApplicationPriority }) {
  const { t } = useI18n();
  if (!priority || priority === 'medium') return null;
  if (priority === 'high') {
    return (
      <Badge tone="danger" className="text-[11px] px-2 py-0">
        {t('applications.priorityHigh')}
      </Badge>
    );
  }
  return (
    <Badge tone="neutral" className="text-[11px] px-2 py-0">
      {t('applications.priorityLow')}
    </Badge>
  );
}

export interface LinkedDocsBadgesProps {
  app: JobApplication;
  linkedCv?: CVDocument;
  linkedLetter?: CoverLetter;
  linkedAnalysis?: JobAnalysis;
  variant: 'card' | 'table' | 'mobile';
  onOpenDossier?: (app: JobApplication) => void;
}

export function LinkedDocsBadges({
  app,
  linkedCv,
  linkedLetter,
  linkedAnalysis,
  variant,
  onOpenDossier,
}: LinkedDocsBadgesProps) {
  const { t } = useI18n();
  if (!linkedCv && !linkedLetter && !linkedAnalysis) {
    if (variant === 'table') {
      return (
        <span className="text-[12px] text-[var(--ink-muted)]">
          {t('applications.noDocsLinked')}
        </span>
      );
    }
    return null;
  }

  const analysisMatch = computeAnalysisMatchStats(linkedAnalysis);
  const maxNameWidth =
    variant === 'card'
      ? 'max-w-[165px]'
      : variant === 'table'
        ? 'max-w-[130px]'
        : 'max-w-[160px]';
  const linkClass =
    variant === 'card'
      ? 'inline-flex items-center gap-1 max-w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-2 py-1 text-[11.5px] font-medium text-[var(--ink-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors duration-150'
      : variant === 'table'
        ? 'inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-2 py-0.5 text-[12px] font-medium text-[var(--ink-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-fg)]'
        : 'inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-2.5 py-1 text-[12px] font-medium text-[var(--ink-primary)]';
  const iconClass =
    variant === 'mobile'
      ? 'h-3.5 w-3.5 text-[var(--accent-fg)]'
      : 'h-3 w-3 shrink-0 text-[var(--accent-fg)]';

  return (
    <div className={variant === 'card' ? 'flex flex-wrap gap-1.5 pt-0.5' : 'flex flex-wrap gap-1.5'}>
      {linkedCv && (
        <Link
          to={`/editor/${linkedCv.id}`}
          aria-label={
            variant === 'card'
              ? t('applications.openCvAria', { title: linkedCv.title })
              : undefined
          }
          className={linkClass}
        >
          <FileText className={iconClass} aria-hidden="true" />
          <span className={`truncate ${maxNameWidth}`}>{linkedCv.title}</span>
        </Link>
      )}
      {linkedLetter && (
        <Link
          to={`/cover-letters/${linkedLetter.id}`}
          aria-label={
            variant === 'card'
              ? t('applications.openLetterAria', { title: linkedLetter.title })
              : undefined
          }
          className={linkClass}
        >
          <Mail className={iconClass} aria-hidden="true" />
          <span className={`truncate ${maxNameWidth}`}>{linkedLetter.title}</span>
        </Link>
      )}
      {linkedAnalysis &&
        (variant === 'card' && onOpenDossier ? (
          <button
            type="button"
            onClick={() => onOpenDossier(app)}
            className="inline-flex items-center gap-1 rounded-md border border-[var(--semantic-info)]/25 bg-[var(--semantic-info-bg)] px-2 py-1 text-[11.5px] font-medium text-[var(--semantic-info)] tabular-nums"
          >
            {analysisMatch ? (
              <>
                <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>
                  {t('applications.matchScoreBadge', { score: analysisMatch.pct })}
                </span>
              </>
            ) : (
              <>
                <Building2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{t('applications.researchSaved')}</span>
              </>
            )}
          </button>
        ) : (
          <Badge
            tone="info"
            className={
              variant === 'table' ? 'text-[11px] tabular-nums' : 'text-[11.5px] tabular-nums'
            }
          >
            {analysisMatch
              ? t('applications.matchScoreBadge', { score: analysisMatch.pct })
              : t('applications.researchSaved')}
          </Badge>
        ))}
    </div>
  );
}
