import * as React from 'react';
import { FileText, FileUp, Lock } from 'lucide-react';
import { CVDesignConfigSchema } from '@/types';
import {
  buildOpeningVerbFrequency,
  buildQuickProfileFromText,
  evaluateAtsCompatibility,
  lintBulletText,
} from '@/lib/ats';
import { useI18n } from '@/lib/i18n';
import { Button, Input, Textarea } from '@/components/ui';
import {
  LandingAtsQuickResults,
  type QuickCheckAuditSummary,
} from './landing-ats-quick-results';

const QUICK_DESIGN = CVDesignConfigSchema.parse({ templateId: 'editorial-classic' });

const SAMPLE_SNIPPET = `Elena Vance — Staff Product Systems Designer
elena@ateliercv.example | https://linkedin.com/in/elenavance
Skills: React 19, TypeScript, Design Systems, Accessibility, CSS Print, Vite

- Architected WCAG 2.1 AA React component library reducing UI defects by 44% across 14 squads.
- Redesigned live CSS print pagination pipeline, cutting PDF render latency from 2.4s to 480ms.
- Partnered with editorial leads to launch typography inspector lifting studio conversion by 27%.`;

const MAX_TXT_BYTES = 100 * 1024;

/**
 * Browser-local 27-point ATS + live bullet quick-check sandbox requiring zero uploads or server calls.
 */
export function LandingAtsQuickCheck() {
  const { t } = useI18n();
  const [targetRole, setTargetRole] = React.useState('');
  const [rawText, setRawText] = React.useState('');
  const deferredText = React.useDeferredValue(rawText);
  const deferredRole = React.useDeferredValue(targetRole);
  const fileInputRef = React.useRef<HTMLInputElement | null>(null);

  const audit: QuickCheckAuditSummary | null = React.useMemo(() => {
    const trimmed = deferredText.trim();
    if (trimmed.length < 30) return null;

    const profile = buildQuickProfileFromText(trimmed, deferredRole);
    const ats = evaluateAtsCompatibility({
      profile,
      designConfig: QUICK_DESIGN,
      targetRole: deferredRole.trim() || undefined,
    });
    const verbFreq = buildOpeningVerbFrequency(profile);
    const bullets = profile.workExperience.flatMap((exp) => exp.highlights);
    const strongBullets = bullets.filter(
      (line) => lintBulletText(line, verbFreq).status === 'strong',
    ).length;

    return {
      score: ats.report.score,
      totalBullets: bullets.length,
      strongBullets,
      topIssues: ats.report.checks.filter((check) => check.status !== 'pass').slice(0, 3),
    };
  }, [deferredText, deferredRole]);

  const handleLoadTxtFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || file.size > MAX_TXT_BYTES) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setRawText(reader.result.slice(0, 12_000));
      }
    };
    reader.readAsText(file);
  };

  return (
    <section
      aria-label={t('landing.quickCheckTitle')}
      className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pb-12"
    >
      <div className="rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-tray)] p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <h2 className="font-display text-[22px] sm:text-[26px] font-semibold tracking-tight text-[var(--ink-primary)]">
              {t('landing.quickCheckTitle')}
            </h2>
            <p className="text-[14px] text-[var(--ink-secondary)] leading-relaxed">
              {t('landing.quickCheckSubtitle')}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--semantic-success)]/30 bg-[var(--semantic-success-bg)] px-2.5 py-1 text-[12px] font-medium text-[var(--semantic-success)]">
            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {t('landing.quickCheckPrivacyPill')}
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7 space-y-3">
            <Input
              label={t('landing.quickCheckRoleLabel')}
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              placeholder={t('landing.quickCheckRolePlaceholder')}
            />
            <Textarea
              label={t('landing.quickCheckTextLabel')}
              rows={6}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder={t('landing.quickCheckTextPlaceholder')}
              className="font-mono-tabular text-[16px] sm:text-[12.5px]"
            />
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept=".txt,text/plain"
                className="sr-only"
                aria-label={t('landing.quickCheckUploadTxt')}
                onChange={handleLoadTxtFile}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<FileUp className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={() => fileInputRef.current?.click()}
              >
                {t('landing.quickCheckUploadTxt')}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                leftIcon={<FileText className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={() => {
                  setTargetRole('Staff Product Systems Designer');
                  setRawText(SAMPLE_SNIPPET);
                }}
              >
                {t('landing.quickCheckLoadSample')}
              </Button>
            </div>
          </div>

          <LandingAtsQuickResults audit={audit} />
        </div>
      </div>
    </section>
  );
}
