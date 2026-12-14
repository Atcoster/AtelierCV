import type * as React from 'react';
import { Briefcase } from 'lucide-react';
import type { ApplicationPriority } from '@/types';
import { Input, Select } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import { DossierContactNotes } from './dossier-contact-notes';
import { PRIORITY_OPTIONS, type ApplicationDossierDraft } from './dossier-helpers';
import { DossierUrlBar } from './dossier-url-bar';
import type { DossierFormErrors } from './use-application-dossier';

export interface DossierOpportunityFieldsProps {
  form: ApplicationDossierDraft;
  formErrors: DossierFormErrors;
  stageOptions: Array<{ value: string; label: string }>;
  extracting: boolean;
  saving: boolean;
  isEditing: boolean;
  onUpdateForm: React.Dispatch<React.SetStateAction<ApplicationDossierDraft>>;
  onClearError: (field: keyof DossierFormErrors) => void;
  onExtract: () => void;
}

export function DossierOpportunityFields({
  form,
  formErrors,
  stageOptions,
  extracting,
  saving,
  isEditing,
  onUpdateForm,
  onClearError,
  onExtract,
}: DossierOpportunityFieldsProps) {
  const { t } = useI18n();
  const priorityLabelMap: Record<ApplicationPriority, string> = {
    low: t('applications.priorityLow'),
    medium: t('applications.priorityMedium'),
    high: t('applications.priorityHigh'),
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center gap-2 border-b border-[var(--border-hairline)] pb-2">
        <Briefcase className="h-4 w-4 text-[var(--accent-fg)]" aria-hidden="true" />
        <h3 className="text-[14px] font-semibold tracking-tight text-[var(--ink-primary)]">
          {t('applications.sectionOpportunity')}
        </h3>
      </div>

      <DossierUrlBar
        jobUrl={form.jobUrl}
        jobUrlError={formErrors.jobUrl}
        extracting={extracting}
        saving={saving}
        isEditing={isEditing}
        onChangeUrl={(value) => {
          onUpdateForm((prev) => ({ ...prev, jobUrl: value }));
          if (formErrors.jobUrl) onClearError('jobUrl');
        }}
        onExtract={onExtract}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label={t('applications.companyNameLabel')}
          placeholder={t('applications.companyNamePlaceholder')}
          value={form.companyName}
          onChange={(e) => {
            onUpdateForm((prev) => ({ ...prev, companyName: e.target.value }));
            if (formErrors.companyName) onClearError('companyName');
          }}
          error={formErrors.companyName}
          required
        />
        <Input
          label={t('applications.roleTitleLabel')}
          placeholder={t('applications.roleTitlePlaceholder')}
          value={form.roleTitle}
          onChange={(e) => {
            onUpdateForm((prev) => ({ ...prev, roleTitle: e.target.value }));
            if (formErrors.roleTitle) onClearError('roleTitle');
          }}
          error={formErrors.roleTitle}
          required
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Select
          label={t('applications.stageColumnLabel')}
          value={form.status}
          onChange={(e) => onUpdateForm((prev) => ({ ...prev, status: e.target.value }))}
          options={stageOptions}
        />

        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-medium text-[var(--ink-primary)]">
            {t('applications.priorityLabel')}
          </span>
          <div
            role="group"
            aria-label={t('applications.priorityLabel')}
            className="grid grid-cols-3 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-tray)] p-1 min-h-[44px] sm:min-h-[40px]"
          >
            {PRIORITY_OPTIONS.map((prio) => {
              const active = form.priority === prio;
              return (
                <button
                  key={prio}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onUpdateForm((prev) => ({ ...prev, priority: prio }))}
                  className={cn(
                    'min-w-0 truncate rounded-md px-1.5 text-[12px] font-medium transition-colors duration-150',
                    active
                      ? prio === 'high'
                        ? 'bg-[var(--semantic-danger-bg)] text-[var(--semantic-danger)] border border-[var(--semantic-danger)]/30'
                        : prio === 'medium'
                          ? 'bg-[var(--bg-tile)] text-[var(--ink-primary)] shadow-[var(--shadow-tile)]'
                          : 'bg-[var(--bg-tile)] text-[var(--ink-secondary)] shadow-[var(--shadow-tile)]'
                      : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)]',
                  )}
                >
                  {priorityLabelMap[prio]}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label={t('applications.locationModeLabel')}
          placeholder={t('applications.locationModePlaceholder')}
          value={form.location}
          onChange={(e) => onUpdateForm((prev) => ({ ...prev, location: e.target.value }))}
        />
        <Input
          label={t('applications.compensationRangeLabel')}
          placeholder={t('applications.compensationRangePlaceholder')}
          value={form.salaryRange}
          onChange={(e) => onUpdateForm((prev) => ({ ...prev, salaryRange: e.target.value }))}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label={t('applications.appliedDateLabel')}
          type="date"
          value={form.appliedAt}
          onChange={(e) => onUpdateForm((prev) => ({ ...prev, appliedAt: e.target.value }))}
        />
        <Input
          label={t('applications.followUpDateLabel')}
          type="date"
          value={form.followUpAt}
          onChange={(e) => onUpdateForm((prev) => ({ ...prev, followUpAt: e.target.value }))}
        />
      </div>

      <DossierContactNotes
        form={form}
        recruiterEmailError={formErrors.recruiterEmail}
        onClearEmailError={() => onClearError('recruiterEmail')}
        onUpdateForm={onUpdateForm}
      />
    </section>
  );
}
