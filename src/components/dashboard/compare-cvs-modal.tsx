import type { CVDocument } from '@/types';
import { Badge, Button, Dialog } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import {
  CompareDesignSettingsRow,
  CompareSkillsOverlapCard,
} from './compare-cvs-sections';

export interface CompareCVsModalProps {
  open: boolean;
  onClose: () => void;
  cvA: CVDocument | null;
  cvB: CVDocument | null;
}

export function CompareCVsModal({ open, onClose, cvA, cvB }: CompareCVsModalProps) {
  const { t } = useI18n();
  if (!cvA || !cvB) return null;

  const skillsA = new Set(cvA.profileSnapshot.skills.map((s) => s.name.trim()).filter(Boolean));
  const skillsB = new Set(cvB.profileSnapshot.skills.map((s) => s.name.trim()).filter(Boolean));
  const sharedSkills = [...skillsA].filter((s) => skillsB.has(s));
  const onlyA = [...skillsA].filter((s) => !skillsB.has(s));
  const onlyB = [...skillsB].filter((s) => !skillsA.has(s));

  const cols = [cvA, cvB];

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('cvs.compareModalTitle')}
      description={t('cvs.compareModalDesc')}
      size="xl"
      footer={
        <Button variant="outline" onClick={onClose}>
          {t('cvs.closeComparison')}
        </Button>
      }
    >
      <div className="space-y-5">
        {/* Header Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cols.map((cv, idx) => (
            <div
              key={cv.id}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <Badge tone="accent">{t('cvs.compareCvLabel', { letter: idx === 0 ? 'A' : 'B' })}</Badge>
                {cv.isDemo && <Badge tone="neutral">{t('cvs.demoBadge')}</Badge>}
              </div>
              <h3 className="font-display text-[19px] font-semibold text-[var(--ink-primary)]">
                {cv.title}
              </h3>
              <p className="text-[13px] text-[var(--ink-secondary)]">
                {cv.targetRole || t('dashboard.generalRole')}
                {cv.targetCompany ? ` · ${cv.targetCompany}` : ''}
              </p>
            </div>
          ))}
        </div>

        {/* Estimated ATS & Counts */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cols.map((cv) => (
            <div
              key={cv.id}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-[var(--ink-primary)]">
                  {t('cvs.estAtsReadiness')}
                </span>
                <Badge tone={cv.atsReport && cv.atsReport.score >= 85 ? 'success' : 'accent'} className="tabular-nums">
                  {cv.atsReport ? `${cv.atsReport.score}%` : t('cvs.notEvaluated')}
                </Badge>
              </div>
              <p className="text-[11.5px] text-[var(--ink-muted)]">{t('cvs.atsDisclaimer')}</p>

              <div className="grid grid-cols-3 gap-2 border-t border-[var(--border-hairline)] pt-3 text-center">
                <div className="min-w-0">
                  <p className="tabular-nums text-[18px] font-semibold text-[var(--ink-primary)]">
                    {cv.profileSnapshot.workExperience.length}
                  </p>
                  <p className="text-[11.5px] leading-tight text-[var(--ink-muted)] break-words">
                    {t('cvs.rolesCount')}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="tabular-nums text-[18px] font-semibold text-[var(--ink-primary)]">
                    {cv.profileSnapshot.skills.length}
                  </p>
                  <p className="text-[11.5px] leading-tight text-[var(--ink-muted)] break-words">
                    {t('cvs.skillsCount')}
                  </p>
                </div>
                <div className="min-w-0">
                  <p className="tabular-nums text-[18px] font-semibold text-[var(--ink-primary)]">
                    {cv.profileSnapshot.projects.length}
                  </p>
                  <p className="text-[11.5px] leading-tight text-[var(--ink-muted)] break-words">
                    {t('cvs.projectsCount')}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary Comparison */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cols.map((cv) => (
            <div
              key={cv.id}
              className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-4 space-y-2"
            >
              <h4 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
                {t('cvs.summaryPositioning')}
              </h4>
              <p className="text-[13px] leading-relaxed text-[var(--ink-secondary)]">
                {cv.profileSnapshot.summary || t('cvs.noSummary')}
              </p>
            </div>
          ))}
        </div>

        <CompareSkillsOverlapCard
          cvA={cvA}
          cvB={cvB}
          sharedSkills={sharedSkills}
          onlyA={onlyA}
          onlyB={onlyB}
        />

        <CompareDesignSettingsRow cols={cols} />
      </div>
    </Dialog>
  );
}
