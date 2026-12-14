import * as React from 'react';
import { useNavigate } from 'react-router';
import { FilePlus2, LayoutTemplate, Mail, Plus } from 'lucide-react';
import { Button, ErrorBanner, Skeleton, Tabs } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CoverLetterTemplate } from '@/lib/templates/cover-letter-templates';
import { CoverLettersModals } from './list/cover-letters-modals';
import { GenerateLetterModal } from './list/generate-letter-modal';
import { MyLettersSection } from './list/my-letters-section';
import { TemplatesGallerySection } from './list/templates-gallery-section';
import type { CoverLettersTab } from './list/types';
import { useCoverLettersData } from './list/use-cover-letters-data';
import { useCoverLettersDeletions } from './list/use-cover-letters-deletions';
import { useGenerateLetterModal } from './list/use-generate-letter-modal';

/**
 * Cover letters collection & template gallery client workspace.
 */
export function CoverLettersListClient() {
  const navigate = useNavigate();
  const { t } = useI18n();

  const data = useCoverLettersData();
  const genModal = useGenerateLetterModal({
    loading: data.loading,
    cvs: data.cvs,
    cvMap: data.cvMap,
    customTemplates: data.customTemplates,
    setAnalyses: data.setAnalyses,
  });
  const deletions = useCoverLettersDeletions({
    setLetters: data.setLetters,
    setCustomTemplates: data.setCustomTemplates,
    selectedTemplateId: genModal.form.selectedTemplateId,
    onResetSelectedTemplateId: () =>
      genModal.updateForm({ selectedTemplateId: 'editorial-classic' }),
  });

  const [previewTemplate, setPreviewTemplate] = React.useState<CoverLetterTemplate | null>(null);
  const [templateModalOpen, setTemplateModalOpen] = React.useState(false);

  if (data.loading) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between gap-4 border-b border-[var(--border-hairline)] pb-3">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-8 w-44" />
        </div>
        <Skeleton className="h-9 w-72" rounded="lg" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-64 w-full" rounded="lg" />
          ))}
        </div>
      </div>
    );
  }

  if (data.loadError) {
    return (
      <ErrorBanner
        title={t('coverLetters.loadErrorTitle')}
        message={data.loadError}
        onRetry={data.loadAll}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
        <div>
          <h1 className="font-display text-[22px] font-semibold tracking-tight text-[var(--ink-primary)] tabular-nums">
            {t('coverLetters.title')} ({data.letters.length})
          </h1>
          <p className="mt-0.5 text-[13px] text-[var(--ink-secondary)]">
            {t('coverLetters.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setTemplateModalOpen(true)}
            leftIcon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('coverLetters.aiTemplateButton')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => genModal.openGenerateModal()}
            leftIcon={<FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('coverLetters.generateLetter')}
          </Button>
        </div>
      </div>

      <Tabs
        ariaLabel={t('coverLetters.title')}
        value={data.activeTab}
        onChange={(val) => data.setActiveTab(val as CoverLettersTab)}
        items={[
          {
            id: 'letters',
            label: t('coverLetters.myLettersHeading'),
            icon: <Mail className="h-3.5 w-3.5" aria-hidden="true" />,
            badge: data.letters.length,
          },
          {
            id: 'templates',
            label: t('coverLetters.templatesHeading'),
            icon: <LayoutTemplate className="h-3.5 w-3.5" aria-hidden="true" />,
            badge: data.allTemplates.length,
          },
        ]}
      />

      {data.activeTab === 'templates' && (
        <TemplatesGallerySection
          allTemplatesCount={data.allTemplates.length}
          filteredTemplates={data.filteredTemplates}
          customTemplates={data.customTemplates}
          templateSearch={data.templateSearch}
          onTemplateSearchChange={data.setTemplateSearch}
          layoutFilter={data.layoutFilter}
          onLayoutFilterChange={data.setLayoutFilter}
          onUseTemplate={(templateId) => genModal.openGenerateModal(templateId, null)}
          onPreviewTemplate={setPreviewTemplate}
          onDeleteCustomTemplate={deletions.setDeleteTemplateTarget}
        />
      )}

      {data.activeTab === 'letters' && (
        <MyLettersSection
          totalLettersCount={data.letters.length}
          filteredLetters={data.filteredLetters}
          searchQuery={data.searchQuery}
          onSearchQueryChange={data.setSearchQuery}
          cvMap={data.cvMap}
          customTemplates={data.customTemplates}
          onCreateLetter={() => genModal.openGenerateModal()}
          onEditLetter={(letterId) => navigate(`/cover-letters/${letterId}`)}
          onDeleteLetter={deletions.setDeleteTarget}
        />
      )}

      <GenerateLetterModal
        modal={genModal}
        cvs={data.cvs}
        allTemplates={data.allTemplates}
        analyses={data.analyses}
      />

      <CoverLettersModals
        previewTemplate={previewTemplate}
        onClosePreview={() => setPreviewTemplate(null)}
        onUsePreviewTemplate={(tpl, accentColor) => {
          setPreviewTemplate(null);
          genModal.openGenerateModal(tpl.id, accentColor);
        }}
        templateModalOpen={templateModalOpen}
        onCloseTemplateModal={() => setTemplateModalOpen(false)}
        onTemplateCreated={(created) => {
          data.setCustomTemplates((prev) => [created, ...prev]);
          genModal.updateForm({ selectedTemplateId: created.id });
          data.setActiveTab('templates');
          data.setTemplateSearch('');
          data.setLayoutFilter('all');
        }}
        deleteTarget={deletions.deleteTarget}
        deleting={deletions.deleting}
        onCloseDelete={() => deletions.setDeleteTarget(null)}
        onConfirmDelete={deletions.handleConfirmDelete}
        deleteTemplateTarget={deletions.deleteTemplateTarget}
        deletingTemplate={deletions.deletingTemplate}
        onCloseDeleteTemplate={() => deletions.setDeleteTemplateTarget(null)}
        onConfirmDeleteTemplate={deletions.handleConfirmDeleteTemplate}
      />
    </div>
  );
}
