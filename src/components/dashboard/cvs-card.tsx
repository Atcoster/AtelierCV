import { Link, useNavigate } from 'react-router';
import { FileDown, Pencil, User } from 'lucide-react';
import type { CVDocument } from '@/types';
import { ActionMenu, Badge, Button, Card } from '@/components/ui';
import { CVDocumentRenderer } from '@/components/cv-renderer';
import { LOCALE_META, useI18n, type AppLocale } from '@/lib/i18n';
import { buildCvMenuItems } from './cvs-card-menu';
import { computeCvCompletion, formatShortDate } from './formatters';

interface CvsCardProps {
  cv: CVDocument;
  totalCvsCount: number;
  hasMultiplePeople: boolean;
  isSelected: boolean;
  showCompareToggle: boolean;
  isBusy: boolean;
  onToggleCompare: (id: string) => void;
  onExport: (cv: CVDocument, format: 'pdf' | 'docx') => void;
  onDuplicate: (cv: CVDocument) => void;
  onOpenPersonProfile: (cvId: string, profileId: string) => void;
  onRequestDelete: (cv: CVDocument) => void;
}

export function CvsCard({
  cv,
  totalCvsCount,
  hasMultiplePeople,
  isSelected,
  showCompareToggle,
  isBusy,
  onToggleCompare,
  onExport,
  onDuplicate,
  onOpenPersonProfile,
  onRequestDelete,
}: CvsCardProps) {
  const navigate = useNavigate();
  const { locale, t } = useI18n();
  const completion = computeCvCompletion(cv);
  const docLocale = (cv.designConfig.documentLocale ?? 'en') as AppLocale;
  const docLocaleCode = LOCALE_META[docLocale]?.code ?? 'EN';
  const personName = cv.profileSnapshot?.personalDetails?.fullName?.trim() ?? '';

  const menuItems = buildCvMenuItems({
    cv,
    totalCvsCount,
    isSelected,
    t,
    onExportDocx: () => onExport(cv, 'docx'),
    onDuplicate: () => onDuplicate(cv),
    onToggleCompare: () => onToggleCompare(cv.id),
    onOpenPersonProfile: () => onOpenPersonProfile(cv.id, cv.profileId!),
    onRequestDelete: () => onRequestDelete(cv),
  });

  return (
    <Card
      surface="tile"
      padding="none"
      className={`flex flex-col ${
        isSelected ? 'ring-2 ring-[var(--accent)] border-[var(--accent)]' : ''
      }`}
    >
      <div className="overflow-hidden rounded-t-xl bg-[var(--bg-tray)] border-b border-[var(--border-hairline)] px-3 pt-2.5 pb-3 flex flex-col items-center gap-2.5">
        <div className="flex w-full items-center justify-between gap-2 min-h-[28px]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono-tabular text-[12px] font-semibold text-[var(--ink-muted)]">
              {docLocaleCode}
            </span>
            {cv.isDemo && <Badge tone="neutral">{t('cvs.demoBadge')}</Badge>}
            {cv.atsReport && (
              <Badge
                tone={cv.atsReport.score >= 85 ? 'success' : 'accent'}
                className="tabular-nums"
              >
                {t('cvs.atsScore', { score: cv.atsReport.score })}
              </Badge>
            )}
          </div>
          {showCompareToggle && (
            <button
              type="button"
              aria-pressed={isSelected}
              onClick={() => onToggleCompare(cv.id)}
              className={`inline-flex items-center justify-center rounded-lg border px-2.5 min-h-[44px] sm:min-h-[28px] text-[12px] font-semibold transition-colors duration-150 shrink-0 ${
                isSelected
                  ? 'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)]'
                  : 'border-[var(--border-strong)] bg-[var(--bg-tile)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
              }`}
            >
              {isSelected ? t('cvs.selected') : t('cvs.compare')}
            </button>
          )}
        </div>
        <div
          inert
          className="atelier-paper-elevation h-[175px] w-[128px] overflow-hidden rounded bg-white pointer-events-none select-none"
        >
          <CVDocumentRenderer
            profile={cv.profileSnapshot}
            design={cv.designConfig}
            scale={0.162}
            asPreview
            clipToSinglePage
          />
        </div>
      </div>

      <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
        <div className="space-y-1 min-w-0">
          <Link
            to={`/editor/${cv.id}`}
            className="block truncate font-display text-[17px] font-semibold leading-snug text-[var(--ink-primary)] hover:text-[var(--accent-fg)]"
          >
            {cv.title}
          </Link>
          <p className="text-[12.5px] text-[var(--ink-secondary)] truncate">
            {cv.targetRole || t('dashboard.generalRole')}
            {cv.targetCompany ? ` · ${cv.targetCompany}` : ''}
          </p>
          {hasMultiplePeople && personName && (
            <div className="pt-0.5">
              <Badge tone="neutral" className="max-w-full">
                <User className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="truncate">{personName}</span>
              </Badge>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5 text-[12px] text-[var(--ink-muted)]">
            <span className="truncate max-w-[120px]">{cv.templateId}</span>
            <span>&middot;</span>
            <span className="tabular-nums">
              {t('cvs.updatedAt', { date: formatShortDate(cv.updatedAt, locale) })}
            </span>
            <span>&middot;</span>
            <span className="tabular-nums">
              {t('cvs.completeLabel', { pct: completion })}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2 border-t border-[var(--border-hairline)] pt-2.5">
          <Button
            variant="primary"
            size="sm"
            className="flex-1"
            onClick={() => navigate(`/editor/${cv.id}`)}
            leftIcon={<Pencil className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('cvs.editCv')}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={isBusy}
            onClick={() => onExport(cv, 'pdf')}
            leftIcon={<FileDown className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            PDF
          </Button>
          <ActionMenu
            size="sm"
            disabled={isBusy}
            label={`${t('common.moreActions')} — ${cv.title}`}
            items={menuItems}
          />
        </div>
      </div>
    </Card>
  );
}
