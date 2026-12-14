import * as React from 'react';
import { Link } from 'react-router';
import { ArrowLeft } from 'lucide-react';
import { ErrorBanner, Skeleton, useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { customToCoverLetterTemplate } from '@/lib/templates/cover-letter-templates';
import { CoverLetterTemplateModal } from './cover-letter-template-modal';
import { AiReviewDiffCard } from './editor/ai-review-diff-card';
import { AiUndoBar } from './editor/ai-undo-bar';
import { EditorTopBar } from './editor/editor-top-bar';
import { LivePreviewPane } from './editor/live-preview-pane';
import { MetadataEditorCard } from './editor/metadata-editor-card';
import { ParagraphsEditorCard } from './editor/paragraphs-editor-card';
import { TemplateSwitcherStrip } from './editor/template-switcher-strip';
import type { CoverLetterEditorClientProps, MobileEditorPane } from './editor/types';
import { useCoverLetterAiPolish } from './editor/use-cover-letter-ai-polish';
import { useCoverLetterEditorData } from './editor/use-cover-letter-editor-data';
import { useCoverLetterExport } from './editor/use-cover-letter-export';

/**
 * Split-pane cover letter editor studio with live A4 preview, AI polish review, and export.
 */
export function CoverLetterEditorClient({ id }: CoverLetterEditorClientProps) {
  const { locale, t } = useI18n();
  const { pushToast } = useToast();

  const [mobilePane, setMobilePane] = React.useState<MobileEditorPane>('edit');
  const [templateModalOpen, setTemplateModalOpen] = React.useState(false);

  const data = useCoverLetterEditorData(id);
  const aiPolish = useCoverLetterAiPolish({
    letter: data.letter,
    setLetter: data.setLetter,
    setDirty: data.setDirty,
    setSaveStatus: data.setSaveStatus,
    activeTemplate: data.activeTemplate,
    persistLetter: data.persistLetter,
    initialAiApplyMode: data.initialAiApplyMode,
  });
  const exporter = useCoverLetterExport({
    letter: data.letter,
    dirty: data.dirty,
    persistLetter: data.persistLetter,
  });

  if (data.loading || !data.letter) {
    if (data.loadError) {
      return (
        <div className="space-y-4">
          <Link
            to="/cover-letters"
            className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[var(--accent-fg)] hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {t('coverLetters.backToLetters')}
          </Link>
          <ErrorBanner
            title={t('errors.loadFailed')}
            message={data.loadError}
            onRetry={data.loadData}
          />
        </div>
      );
    }
    return (
      <div className="space-y-4">
        <Skeleton className="h-12 w-full" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Skeleton className="h-[520px] w-full" rounded="lg" />
          <Skeleton className="h-[520px] w-full" rounded="lg" />
        </div>
      </div>
    );
  }

  const { letter } = data;

  return (
    <div className="space-y-5">
      <EditorTopBar
        letter={letter}
        saveStatus={data.saveStatus}
        mobilePane={mobilePane}
        onMobilePaneChange={setMobilePane}
        canUndo={data.canUndo}
        canRedo={data.canRedo}
        onUndo={data.handleUndo}
        onRedo={data.handleRedo}
        exportingFormat={exporter.exportingFormat}
        onExport={exporter.handleExport}
        onSave={() => void data.persistLetter(letter, true)}
      />

      <TemplateSwitcherStrip
        letter={letter}
        allTemplates={data.allTemplates}
        activeTemplate={data.activeTemplate}
        activeLayoutLabel={data.activeLayoutLabel}
        hasLinkedCv={Boolean(data.linkedCv)}
        isMirroringLinkedCv={data.isMirroringLinkedCv}
        onMirrorLinkedCv={() => {
          data.setMatchLinkedCvTheme(true);
          if (data.linkedCv) {
            data.updateLetter((prev) => ({
              ...prev,
              content: { ...prev.content, accentColor: undefined },
            }));
          }
        }}
        aiApplyMode={aiPolish.aiApplyMode}
        polishing={aiPolish.polishing}
        onSelectTemplate={data.handleSelectTemplate}
        onOpenTemplateModal={() => setTemplateModalOpen(true)}
        onAiPolish={() => void aiPolish.handleAiPolishWithTemplate()}
        onUpdateAccent={(hex) =>
          data.updateLetter((prev) => ({
            ...prev,
            content: { ...prev.content, accentColor: hex },
          }))
        }
      />

      {aiPolish.polishError && (
        <ErrorBanner
          title={t('coverLetters.polishErrorTitle')}
          message={aiPolish.polishError}
          onRetry={aiPolish.handleAiPolishWithTemplate}
        />
      )}

      {aiPolish.undoSnapshot && (
        <AiUndoBar
          templateName={aiPolish.undoSnapshot.templateName}
          onUndo={aiPolish.handleUndoPolish}
          onDismiss={() => aiPolish.setUndoSnapshot(null)}
        />
      )}

      {aiPolish.pendingDraft && (
        <AiReviewDiffCard
          letter={letter}
          pendingDraft={aiPolish.pendingDraft}
          onDiscard={() => aiPolish.setPendingDraft(null)}
          onApply={() => {
            const draft = aiPolish.pendingDraft;
            if (!draft) return;
            aiPolish.applyDraftToLetter(draft, true);
            pushToast({
              title: t('coverLetters.appliedToastTitle'),
              description: t('coverLetters.appliedToastDesc', {
                template: draft.templateName,
              }),
              tone: 'success',
            });
          }}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div
          className={`lg:col-span-6 space-y-4 ${
            mobilePane === 'preview' ? 'hidden lg:block' : 'block'
          }`}
        >
          <MetadataEditorCard
            letter={letter}
            cvs={data.cvs}
            onUpdateLetter={data.updateLetter}
          />
          <ParagraphsEditorCard
            letter={letter}
            onUpdateLetter={data.updateLetter}
          />
        </div>

        <LivePreviewPane
          letter={letter}
          linkedCv={data.linkedCv}
          previewDesign={data.previewDesign}
          activeTemplate={data.activeTemplate}
          activeLayoutLabel={data.activeLayoutLabel}
          isMirroringLinkedCv={data.isMirroringLinkedCv}
          mobilePane={mobilePane}
        />
      </div>

      <CoverLetterTemplateModal
        open={templateModalOpen}
        onClose={() => setTemplateModalOpen(false)}
        onCreated={(created) => {
          data.setCustomTemplates((prev) => [created, ...prev]);
          data.handleSelectTemplate(customToCoverLetterTemplate(created, locale));
        }}
      />
    </div>
  );
}
