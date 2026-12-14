import {
  Briefcase,
  FileCheck2,
  Globe,
  Layers,
  Lock,
  Printer,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { useI18n } from '@/lib/i18n';

export function LandingPillarsAndFooter() {
  const { t } = useI18n();

  const trustSignals = [
    { icon: ShieldCheck, label: t('landing.trustEvidence') },
    { icon: FileCheck2, label: t('landing.trustAudit') },
    { icon: Briefcase, label: t('landing.trustAuthenticity') },
    { icon: Layers, label: t('landing.trustTemplates') },
    { icon: Globe, label: t('landing.trustLanguages') },
  ];

  const studioPillars = [
    {
      icon: UserCheck,
      title: t('landing.featureEvidenceTitle'),
      detail: t('landing.featureEvidenceBody'),
    },
    {
      icon: Briefcase,
      title: t('landing.pillarIntelligenceTitle'),
      detail: t('landing.pillarIntelligenceBody'),
    },
    {
      icon: Layers,
      title: t('landing.featureTemplatesTitle'),
      detail: t('landing.featureTemplatesBody'),
    },
    {
      icon: Printer,
      title: t('landing.pillarExportTitle'),
      detail: t('landing.pillarExportBody'),
    },
  ];

  return (
    <>
      <section
        aria-label={t('landing.trustBarAria')}
        className="border-y border-[var(--border-hairline)] bg-[var(--bg-tile)] py-4"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <ul className="flex flex-wrap items-center justify-between gap-3 sm:gap-5">
            {trustSignals.map((sig) => {
              const Icon = sig.icon;
              return (
                <li
                  key={sig.label}
                  className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[var(--ink-secondary)]"
                >
                  <Icon className="h-4 w-4 text-[var(--accent-fg)] shrink-0" aria-hidden="true" />
                  <span>{sig.label}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section
        aria-label={t('landing.pillarsAria')}
        className="bg-[var(--bg-tray)] py-12"
      >
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-8">
            <h2 className="font-display text-[26px] font-semibold tracking-tight text-[var(--ink-primary)]">
              {t('landing.pillarsHeading')}
            </h2>
            <p className="mt-2 text-[14.5px] text-[var(--ink-secondary)]">
              {t('landing.pillarsSubheading')}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
            {studioPillars.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="border-t border-[var(--border-hairline)] pt-4"
                >
                  <div className="flex items-center gap-2 text-[var(--ink-primary)]">
                    <Icon className="h-4 w-4 shrink-0 text-[var(--accent-fg)]" aria-hidden="true" />
                    <h3 className="text-[16px] font-semibold">{pillar.title}</h3>
                  </div>
                  <p className="mt-1.5 text-[14px] leading-relaxed text-[var(--ink-secondary)]">
                    {pillar.detail}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <footer className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] pt-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto flex max-w-6xl flex-col sm:flex-row items-start sm:items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 text-[12.5px] text-[var(--ink-muted)]">
          <div className="flex items-center gap-2">
            <Lock className="h-3.5 w-3.5 text-[var(--accent-fg)] shrink-0" aria-hidden="true" />
            <span>{t('landing.footerPrivacy')}</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1">
              <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
              {t('landing.footerPrintReady')}
            </span>
          </div>
        </div>
      </footer>
    </>
  );
}
