import type { CVDocument } from '@/types';
import { Badge } from '@/components/ui';
import { getLocalizedBlueprint } from '@/components/templates/template-i18n';
import { useI18n } from '@/lib/i18n';

interface CompareSkillsOverlapCardProps {
  cvA: CVDocument;
  cvB: CVDocument;
  sharedSkills: string[];
  onlyA: string[];
  onlyB: string[];
}

export function CompareSkillsOverlapCard({
  cvA,
  cvB,
  sharedSkills,
  onlyA,
  onlyB,
}: CompareSkillsOverlapCardProps) {
  const { t } = useI18n();

  return (
    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-[14px] font-semibold text-[var(--ink-primary)]">
          {t('cvs.skillsOverlap')}
        </h4>
        <Badge tone="success" className="tabular-nums">
          {t('cvs.sharedSkillsCount', { count: sharedSkills.length })}
        </Badge>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {sharedSkills.length === 0 ? (
          <span className="text-[12.5px] text-[var(--ink-muted)]">{t('cvs.noSharedSkills')}</span>
        ) : (
          sharedSkills.map((skill) => (
            <Badge key={skill} tone="accent">
              {skill}
            </Badge>
          ))
        )}
      </div>
      {(onlyA.length > 0 || onlyB.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 border-t border-[var(--border-hairline)] pt-3 text-[12.5px]">
          <div>
            <p className="font-semibold text-[var(--ink-primary)] mb-1">
              {t('cvs.onlyIn', { title: cvA.title.slice(0, 28) })}
            </p>
            <p className="text-[var(--ink-secondary)]">
              {onlyA.length > 0 ? onlyA.join(', ') : t('common.none')}
            </p>
          </div>
          <div>
            <p className="font-semibold text-[var(--ink-primary)] mb-1">
              {t('cvs.onlyIn', { title: cvB.title.slice(0, 28) })}
            </p>
            <p className="text-[var(--ink-secondary)]">
              {onlyB.length > 0 ? onlyB.join(', ') : t('common.none')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

interface CompareDesignSettingsRowProps {
  cols: CVDocument[];
}

export function CompareDesignSettingsRow({ cols }: CompareDesignSettingsRowProps) {
  const { locale, t } = useI18n();

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {cols.map((cv) => (
        <div
          key={cv.id}
          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-4 space-y-2 text-[13px]"
        >
          <h4 className="text-[13px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">
            {t('cvs.designConfig')}
          </h4>
          <dl className="grid grid-cols-2 gap-y-1.5 text-[12.5px]">
            <dt className="text-[var(--ink-muted)]">{t('cvs.templateLabel')}</dt>
            <dd className="font-medium text-[var(--ink-primary)]">{cv.templateId}</dd>
            <dt className="text-[var(--ink-muted)]">{t('cvs.blueprintLabel')}</dt>
            <dd className="font-medium text-[var(--ink-primary)]">
              {getLocalizedBlueprint(cv.designConfig.layout.blueprint, locale)} (
              {t('cvs.columnsShort', { count: cv.designConfig.layout.columns })})
            </dd>
            <dt className="text-[var(--ink-muted)]">{t('cvs.paperSizeLabel')}</dt>
            <dd className="font-medium text-[var(--ink-primary)] tabular-nums">
              {cv.designConfig.paperSize.format} ({cv.designConfig.paperSize.widthMm}&times;
              {cv.designConfig.paperSize.heightMm}mm)
            </dd>
            <dt className="text-[var(--ink-muted)]">{t('cvs.typographyLabel')}</dt>
            <dd className="font-medium text-[var(--ink-primary)]">
              {cv.designConfig.typography.headingFont} / {cv.designConfig.typography.bodyFont}
            </dd>
            <dt className="text-[var(--ink-muted)]">{t('cvs.atsFriendlyLabel')}</dt>
            <dd className="font-medium text-[var(--ink-primary)]">
              {cv.designConfig.atsFriendlyMode ? t('cvs.enabled') : t('cvs.standard')}
            </dd>
          </dl>
        </div>
      ))}
    </div>
  );
}
