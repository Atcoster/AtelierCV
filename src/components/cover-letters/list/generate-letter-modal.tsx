import { ChevronDown, ChevronUp, Sparkles } from 'lucide-react';
import type { CVDocument, JobAnalysis } from '@/types';
import { VacancyInputAssistant } from '@/components/shared/vacancy-input-assistant';
import { Button, Dialog, ErrorBanner, Select } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import {
  getLocalizedCoverLetterLayoutLabel,
  getLocalizedCoverLetterToneLabel,
  type CoverLetterTemplate,
} from '@/lib/templates/cover-letter-templates';
import { GenerateLetterAdvancedFields } from './generate-letter-advanced-fields';
import { GenerateLetterTemplateSummary } from './generate-letter-template-summary';
import type { GenerateLetterModalController } from './use-generate-letter-modal';

export interface GenerateLetterModalProps {
  modal: GenerateLetterModalController;
  cvs: CVDocument[];
  allTemplates: CoverLetterTemplate[];
  analyses: JobAnalysis[];
}

/**
 * 1-click Generate Cover Letter modal with template preview, vacancy assistant, and overrides.
 */
export function GenerateLetterModal({
  modal,
  cvs,
  allTemplates,
  analyses,
}: GenerateLetterModalProps) {
  const { locale, t } = useI18n();
  const { form, updateForm, selectedCv, selectedTemplate, companyAccent } = modal;

  const selectedTemplateToneLabel = getLocalizedCoverLetterToneLabel(
    selectedTemplate.tone,
    locale,
  );
  const selectedTemplateLayoutLabel = getLocalizedCoverLetterLayoutLabel(
    selectedTemplate.layoutStyle,
    locale,
  );

  return (
    <Dialog
      open={modal.genOpen}
      onClose={() => !modal.generating && modal.setGenOpen(false)}
      title={t('coverLetters.generateTitle')}
      description={t('coverLetters.generateModalDesc')}
      size="lg"
      closeDisabled={modal.generating}
      footer={
        <>
          <Button
            variant="outline"
            disabled={modal.generating}
            onClick={() => modal.setGenOpen(false)}
          >
            {t('common.cancel')}
          </Button>
          <Button
            type="submit"
            form="gen-cover-letter-form"
            variant="primary"
            loading={modal.generating}
            leftIcon={<Sparkles className="h-4 w-4" aria-hidden="true" />}
          >
            {modal.generating ? t('coverLetters.generating') : t('coverLetters.generateCta')}
          </Button>
        </>
      }
    >
      <form id="gen-cover-letter-form" onSubmit={modal.handleGenerate} className="space-y-4">
        {modal.genError && <ErrorBanner message={modal.genError} />}

        {form.linkedApplicationId && (form.companyName.trim() || form.roleTitle.trim()) && (
          <div className="rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-tint)] px-3.5 py-2 text-[12.5px] font-medium text-[var(--ink-primary)]">
            {t('coverLetters.prefilledFromApplicationNotice', {
              role: form.roleTitle.trim() || t('coverLetters.roleLabel'),
              company: form.companyName.trim() || t('coverLetters.companyLabel'),
            })}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Select
            label={t('coverLetters.sourceCvLabel')}
            value={form.cvId}
            onChange={(e) => updateForm({ cvId: e.target.value })}
            options={[
              { value: '', label: t('coverLetters.useMasterProfileOption') },
              ...cvs.map((cv) => ({
                value: cv.id,
                label: `${cv.title}${cv.targetCompany ? ` · ${cv.targetCompany}` : ''}`,
              })),
            ]}
          />

          <Select
            label={t('coverLetters.templateSelectLabel')}
            value={form.selectedTemplateId}
            onChange={(e) =>
              updateForm({
                selectedTemplateId: e.target.value,
                selectedAccentOverride: null,
              })
            }
            options={allTemplates.map((tpl) => ({
              value: tpl.id,
              label: `${tpl.name}${tpl.isCustom ? ` ${t('coverLetters.templateCustomSuffix')}` : ''} — ${getLocalizedCoverLetterLayoutLabel(tpl.layoutStyle, locale)}`,
            }))}
          />
        </div>

        <GenerateLetterTemplateSummary
          selectedTemplate={selectedTemplate}
          layoutLabel={selectedTemplateLayoutLabel}
          toneLabel={selectedTemplateToneLabel}
          effectiveAccent={modal.effectiveSelectedAccent}
          companyAccent={companyAccent}
          companyName={form.companyName}
          roleTitle={form.roleTitle}
          selectedCv={selectedCv}
        />

        <VacancyInputAssistant
          compact
          jobTitle={form.roleTitle}
          companyName={form.companyName}
          jobDescription={form.jobDescription}
          onJobTitleChange={(roleTitle) => updateForm({ roleTitle })}
          onCompanyNameChange={(companyName) => updateForm({ companyName })}
          onJobDescriptionChange={(jobDescription) => updateForm({ jobDescription })}
          analysisResult={form.vacancyAnalysis}
          onAnalysisComplete={modal.handleVacancyAnalysisComplete}
          onClearAnalysis={() =>
            updateForm({ vacancyAnalysis: null, jobAnalysisId: '' })
          }
          useCompanyDesign={form.useCompanyDesign}
          onUseCompanyDesignChange={(useCompanyDesign) => updateForm({ useCompanyDesign })}
        />

        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)]">
          <button
            type="button"
            onClick={() => updateForm({ showAdvanced: !form.showAdvanced })}
            aria-expanded={form.showAdvanced}
            className="flex w-full items-center justify-between px-3.5 py-2.5 text-[13px] font-medium text-[var(--ink-primary)] hover:text-[var(--accent-fg)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-lg"
          >
            <span>{t('coverLetters.advancedToggle')}</span>
            {form.showAdvanced ? (
              <ChevronUp className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4 text-[var(--ink-muted)]" aria-hidden="true" />
            )}
          </button>

          {form.showAdvanced && (
            <GenerateLetterAdvancedFields
              analyses={analyses}
              jobAnalysisId={form.jobAnalysisId}
              onJobAnalysisIdChange={(jobAnalysisId) => updateForm({ jobAnalysisId })}
              onVacancyAnalysisChange={(vacancyAnalysis) =>
                updateForm({ vacancyAnalysis })
              }
              selectedCv={selectedCv}
              companyName={form.companyName}
              onCompanyNameChange={(companyName) => updateForm({ companyName })}
              roleTitle={form.roleTitle}
              onRoleTitleChange={(roleTitle) => updateForm({ roleTitle })}
              recipientName={form.recipientName}
              onRecipientNameChange={(recipientName) => updateForm({ recipientName })}
              onJobDescriptionChange={(jobDescription) => updateForm({ jobDescription })}
              tone={form.tone}
              onToneChange={(tone) => updateForm({ tone })}
              selectedTemplateToneLabel={selectedTemplateToneLabel}
              length={form.length}
              onLengthChange={(length) => updateForm({ length })}
              documentLocale={form.documentLocale}
              onDocumentLocaleChange={(documentLocale) => updateForm({ documentLocale })}
            />
          )}
        </div>
      </form>
    </Dialog>
  );
}
