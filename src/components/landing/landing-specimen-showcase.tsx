import * as React from 'react';
import { Link } from 'react-router';
import { CheckCircle2 } from 'lucide-react';
import type { CareerProfile } from '@/types';
import { evaluateAtsCompatibility } from '@/lib/ats';
import { cn } from '@/lib/cn';
import { useRovingTabs } from '@/components/ui';
import {
  LOCALE_META,
  SUPPORTED_LOCALES,
  useI18n,
  type AppLocale,
} from '@/lib/i18n';
import {
  applyTemplateToDesign,
  getLocalizedSampleProfile,
  TEMPLATES,
} from '@/lib/templates';
import { ScaledCVPreview } from '@/components/templates/scaled-cv-preview';

const CURATED_SPECIMEN_IDS = [
  'editorial-classic',
  'premium-aurelia-split',
  'technical-folio',
] as const;

interface LandingSpecimenShowcaseProps {
  sampleProfile: CareerProfile;
  isLocalMode: boolean;
}

export function LandingSpecimenShowcase({
  sampleProfile,
  isLocalMode,
}: LandingSpecimenShowcaseProps) {
  const { locale, t } = useI18n();
  const [selectedTemplateId, setSelectedTemplateId] = React.useState<string>(
    CURATED_SPECIMEN_IDS[0],
  );
  const [specimenLocale, setSpecimenLocale] = React.useState<AppLocale>(locale);
  const onTabListKeyDown = useRovingTabs();

  React.useEffect(() => {
    setSpecimenLocale(locale);
  }, [locale]);

  const curatedTemplates = React.useMemo(
    () =>
      CURATED_SPECIMEN_IDS.map((id) => TEMPLATES.find((tpl) => tpl.id === id)).filter(
        (tpl): tpl is NonNullable<typeof tpl> => Boolean(tpl),
      ),
    [],
  );

  const previewDesign = React.useMemo(() => {
    const base = applyTemplateToDesign(selectedTemplateId);
    return { ...base, documentLocale: specimenLocale };
  }, [selectedTemplateId, specimenLocale]);

  const localizedSampleProfile = React.useMemo(
    () =>
      specimenLocale === 'en'
        ? sampleProfile
        : getLocalizedSampleProfile(specimenLocale),
    [specimenLocale, sampleProfile],
  );

  const liveAtsScore = React.useMemo(
    () =>
      evaluateAtsCompatibility({
        profile: localizedSampleProfile,
        designConfig: previewDesign,
      }).report.score,
    [localizedSampleProfile, previewDesign],
  );

  const activeTemplateName =
    curatedTemplates.find((tpl) => tpl.id === selectedTemplateId)?.name ?? 'Editorial Classic';
  const customizeHref = isLocalMode
    ? `/create?template=${encodeURIComponent(selectedTemplateId)}`
    : '/register';

  return (
    <div className="lg:col-span-6">
      <div className="atelier-sheet-frame rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-tray)] p-4 sm:p-5 shadow-[var(--shadow-elevated)] space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[12px] font-medium text-[var(--accent-fg)]">
            {t('landing.showcaseSampleBadge')}
          </span>
          <span className="text-[12px] text-[var(--ink-muted)]">
            {t('landing.showcaseTemplateLabel')}:{' '}
            <strong className="text-[var(--ink-primary)] font-medium">
              {activeTemplateName}
            </strong>
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-2">
          <div
            role="tablist"
            aria-label={t('landing.showcaseLabel')}
            tabIndex={-1}
            onKeyDown={onTabListKeyDown}
            className="flex flex-wrap items-center gap-1"
          >
            {curatedTemplates.map((tpl) => {
              const active = tpl.id === selectedTemplateId;
              return (
                <button
                  key={tpl.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setSelectedTemplateId(tpl.id)}
                  className={cn(
                    'rounded-lg px-2.5 min-h-[44px] sm:min-h-[32px] text-[12px] font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
                    active
                      ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                      : 'text-[var(--ink-secondary)] hover:bg-[var(--bg-tray)] hover:text-[var(--ink-primary)]',
                  )}
                >
                  {tpl.name}
                </button>
              );
            })}
          </div>

          <div
            role="group"
            aria-label={t('landing.showcaseLangLabel')}
            className="flex flex-wrap items-center gap-1 border-t sm:border-t-0 sm:border-l border-[var(--border-hairline)] pt-1.5 sm:pt-0 sm:pl-2"
          >
            {SUPPORTED_LOCALES.map((loc) => {
              const active = loc === specimenLocale;
              return (
                <button
                  key={loc}
                  type="button"
                  data-touch-compact=""
                  aria-pressed={active}
                  onClick={() => setSpecimenLocale(loc)}
                  className={cn(
                    'rounded-md px-2 min-w-[40px] min-h-[36px] sm:min-w-0 sm:min-h-[30px] font-mono-tabular text-[12px] font-semibold transition-colors duration-150',
                    active
                      ? 'bg-[var(--accent-tint)] text-[var(--accent-fg)] border border-[var(--accent)]/40'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)] border border-transparent',
                  )}
                >
                  {LOCALE_META[loc].code}
                </button>
              );
            })}
          </div>
        </div>

        <div className="max-h-[470px] overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-desk)] p-2.5 sm:p-3.5">
          <ScaledCVPreview
            profile={localizedSampleProfile}
            design={previewDesign}
            className="atelier-paper-elevation mx-auto max-w-[460px]"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-3 py-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-[var(--semantic-success)] shrink-0" aria-hidden="true" />
            <span className="text-[12px] font-medium text-[var(--ink-primary)]">
              {t('landing.showcaseCompatibility')}:{' '}
              <strong className="tabular-nums">{liveAtsScore}%</strong>
            </span>
          </div>
          <Link
            to={customizeHref}
            className="inline-flex items-center min-h-[40px] sm:min-h-0 text-[12.5px] font-semibold text-[var(--accent-fg)] hover:underline"
          >
            {t('landing.customizeTemplateCta')}
          </Link>
        </div>

        <p className="text-[12px] text-[var(--ink-muted)] leading-relaxed">
          {t('landing.showcaseDisclaimer')}
        </p>
      </div>
    </div>
  );
}
