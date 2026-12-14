import type { CareerProfile } from '@/types';
import { useAuth } from '@/contexts/auth-context';
import { useI18n } from '@/lib/i18n';
import { LandingAtsQuickCheck } from './landing-ats-quick-check';
import { LandingHeader } from './landing-header';
import { LandingHeroCopy } from './landing-hero-copy';
import { LandingPillarsAndFooter } from './landing-pillars-footer';
import { LandingSpecimenShowcase } from './landing-specimen-showcase';

export interface LandingStudioClientProps {
  sampleProfile: CareerProfile;
}

export function LandingStudioClient({ sampleProfile }: LandingStudioClientProps) {
  const { authMode } = useAuth();
  const isLocalMode = authMode === 'local';
  const { t } = useI18n();

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <a href="#landing-main" className="skip-link">
        {t('common.skipToContent')}
      </a>

      <LandingHeader isLocalMode={isLocalMode} />

      <main id="landing-main" className="flex-1">
        <section className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
            <LandingHeroCopy isLocalMode={isLocalMode} />
            <LandingSpecimenShowcase sampleProfile={sampleProfile} isLocalMode={isLocalMode} />
          </div>
        </section>

        <LandingAtsQuickCheck />
      </main>

      <LandingPillarsAndFooter />
    </div>
  );
}
