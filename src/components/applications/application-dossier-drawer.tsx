import * as React from 'react';
import { ConfirmDialog } from '@/components/ui';
import type {
  ApplicationPipelineColumn,
  CoverLetter,
  CVDocument,
  JobAnalysis,
  JobApplication,
} from '@/types';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import { buildStageOptionsForStatus } from './column-helpers';
import { DossierConnectedDocs } from './dossier-connected-docs';
import {
  DossierDrawerFooter,
  DossierDrawerHeader,
  DossierPartialNotice,
} from './dossier-drawer-chrome';
import {
  buildCoverLetterCreateHref,
  buildTailoredCvCreateHref,
  computeAnalysisMatchStats,
  type ApplicationDossierDraft,
} from './dossier-helpers';
import { DossierOpportunityFields } from './dossier-opportunity-fields';
import { useApplicationDossier } from './use-application-dossier';

export {
  computeAnalysisMatchStats,
  EMPTY_DOSSIER_DRAFT,
  isSafeHttpUrl,
  type AnalysisMatchStats,
  type ApplicationDossierDraft,
} from './dossier-helpers';

export interface ApplicationDossierDrawerProps {
  open: boolean;
  onClose: () => void;
  application: JobApplication | null;
  initialDraft?: Partial<ApplicationDossierDraft>;
  initialPartialNotice?: boolean;
  columns: ApplicationPipelineColumn[];
  cvs: CVDocument[];
  coverLetters: CoverLetter[];
  analyses: JobAnalysis[];
  onSaved: (saved: JobApplication, isNew: boolean) => void;
  onRequestDelete?: (app: JobApplication) => void;
}

export function ApplicationDossierDrawer({
  open,
  onClose,
  application,
  initialDraft,
  initialPartialNotice = false,
  columns,
  cvs,
  coverLetters,
  analyses,
  onSaved,
  onRequestDelete,
}: ApplicationDossierDrawerProps) {
  const { t } = useI18n();
  const titleId = React.useId();
  const descId = React.useId();

  const dossier = useApplicationDossier({
    open,
    application,
    initialDraft,
    initialPartialNotice,
    columns,
    onClose,
    onSaved,
  });

  const stageOptions = React.useMemo(
    () =>
      buildStageOptionsForStatus(
        dossier.form.status,
        [...columns].sort((a, b) => a.order - b.order),
        t,
      ),
    [columns, dossier.form.status, t],
  );

  const selectedCv = cvs.find((c) => c.id === dossier.form.cvId);
  const selectedLetter = coverLetters.find((l) => l.id === dossier.form.coverLetterId);
  const selectedAnalysis = analyses.find((a) => a.id === dossier.form.jobAnalysisId);
  const analysisMatch = computeAnalysisMatchStats(selectedAnalysis);
  const generateCoverLetterHref = buildCoverLetterCreateHref(dossier.form, application?.id);
  const createTailoredCvHref = buildTailoredCvCreateHref(dossier.form, application?.id);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="presentation">
      <div
        className="fixed inset-0 bg-[var(--overlay-scrim)] backdrop-blur-sm"
        aria-hidden="true"
        onClick={dossier.requestClose}
      />
      <div
        ref={dossier.panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        tabIndex={-1}
        className={cn(
          'relative z-10 flex h-dvh w-full max-w-2xl flex-col overflow-hidden',
          'border-l border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--ink-primary)] shadow-[var(--shadow-elevated)] focus:outline-none',
        )}
      >
        <DossierDrawerHeader
          titleId={titleId}
          descId={descId}
          isEditing={Boolean(application)}
          busy={dossier.busy}
          onClose={dossier.requestClose}
        />

        <form
          id="application-dossier-form"
          noValidate
          onSubmit={dossier.handleSubmit}
          className="flex-1 overflow-y-auto px-5 py-5 sm:px-6 space-y-6"
        >
          {dossier.partialNotice && <DossierPartialNotice />}

          <DossierOpportunityFields
            form={dossier.form}
            formErrors={dossier.formErrors}
            stageOptions={stageOptions}
            extracting={dossier.extracting}
            saving={dossier.saving}
            isEditing={Boolean(application)}
            onUpdateForm={dossier.setForm}
            onClearError={(field) =>
              dossier.setFormErrors((prev) => ({ ...prev, [field]: undefined }))
            }
            onExtract={dossier.handleExtractFromUrl}
          />

          <DossierConnectedDocs
            cvId={dossier.form.cvId}
            coverLetterId={dossier.form.coverLetterId}
            jobAnalysisId={dossier.form.jobAnalysisId}
            cvs={cvs}
            coverLetters={coverLetters}
            analyses={analyses}
            selectedCv={selectedCv}
            selectedLetter={selectedLetter}
            selectedAnalysis={selectedAnalysis}
            analysisMatch={analysisMatch}
            createTailoredCvHref={createTailoredCvHref}
            generateCoverLetterHref={generateCoverLetterHref}
            onChangeCv={(val) => dossier.setForm((p) => ({ ...p, cvId: val }))}
            onChangeLetter={(val) => dossier.setForm((p) => ({ ...p, coverLetterId: val }))}
            onChangeAnalysis={(val) => dossier.setForm((p) => ({ ...p, jobAnalysisId: val }))}
          />
        </form>

        <DossierDrawerFooter
          application={application}
          busy={dossier.busy}
          saving={dossier.saving}
          extracting={dossier.extracting}
          onClose={dossier.requestClose}
          onRequestDelete={onRequestDelete}
        />
      </div>
      <ConfirmDialog
        open={dossier.discardConfirmOpen}
        onClose={dossier.cancelDiscard}
        onConfirm={dossier.confirmDiscard}
        title={t('applications.discardConfirmTitle')}
        description={t('applications.discardConfirmDesc')}
        confirmLabel={t('applications.discardConfirmBtn')}
        destructive
      />
    </div>
  );
}
