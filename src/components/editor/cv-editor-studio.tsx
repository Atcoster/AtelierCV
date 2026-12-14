import * as React from 'react';
import { EditorToolbar } from './editor-toolbar';
import { EditorStudioModals } from './studio/editor-studio-modals';
import {
  EditorStudioErrorState,
  EditorStudioLoadingSkeleton,
} from './studio/editor-studio-states';
import { EditorStudioWorkspace } from './studio/editor-studio-workspace';
import type { CVEditorStudioProps } from './studio/types';
import { useEditorDocument } from './studio/use-editor-document';
import { useEditorShortcuts } from './studio/use-editor-shortcuts';
import { useFitOnePage } from './studio/use-fit-one-page';
import type { LeftSidebarTab, MobileEditorPane } from './types/editor-types';

export type { CVEditorStudioProps } from './studio/types';

export function CVEditorStudio({ cvId }: CVEditorStudioProps) {
  const [leftTab, setLeftTab] = React.useState<LeftSidebarTab>('content');
  const [mobilePane, setMobilePane] = React.useState<MobileEditorPane>('preview');
  const [selectedSection, setSelectedSection] = React.useState<string | undefined>(
    undefined,
  );
  const [photoStudioOpen, setPhotoStudioOpen] = React.useState(false);
  const [exportOpen, setExportOpen] = React.useState(false);
  const [switchTemplateOpen, setSwitchTemplateOpen] = React.useState(false);
  const [translateOpen, setTranslateOpen] = React.useState(false);
  const [snapshotTrigger, setSnapshotTrigger] = React.useState(0);

  const doc = useEditorDocument(cvId);

  const { isTightened, handleFitOnePage, handleResetDensity } = useFitOnePage({
    mobilePane,
    setMobilePane,
    latestStateRef: doc.latestStateRef,
    editSeqRef: doc.editSeqRef,
    dirtyRef: doc.dirtyRef,
    updateSnapshot: doc.updateSnapshot,
    replacePresent: doc.replacePresent,
  });

  useEditorShortcuts({
    canUndo: doc.canUndo,
    canRedo: doc.canRedo,
    onUndo: doc.handleUndo,
    onRedo: doc.handleRedo,
  });

  if (doc.loading) {
    return <EditorStudioLoadingSkeleton />;
  }

  if (doc.loadError || !doc.present) {
    return (
      <EditorStudioErrorState
        loadError={doc.loadError}
        onRetry={() => void doc.loadDocument()}
      />
    );
  }

  return (
    <div className="h-full flex-1 min-h-0 flex flex-col overflow-hidden bg-[var(--bg-canvas)]">
      <EditorToolbar
        cvId={cvId}
        title={doc.present.title}
        targetRole={doc.present.targetRole}
        targetCompany={doc.present.targetCompany}
        saveStatus={doc.saveStatus}
        canUndo={doc.canUndo}
        canRedo={doc.canRedo}
        duplicating={doc.duplicating}
        isTightened={isTightened}
        mobilePane={mobilePane}
        onMobilePaneChange={setMobilePane}
        onTitleChange={(nextTitle) =>
          doc.updateSnapshot((cur) => ({ ...cur, title: nextTitle }))
        }
        onUndo={doc.handleUndo}
        onRedo={doc.handleRedo}
        onOpenSaveSnapshot={() => {
          setLeftTab('versions');
          setMobilePane('content');
          setSnapshotTrigger((c) => c + 1);
        }}
        onFitOnePage={() => void handleFitOnePage()}
        onResetDensity={handleResetDensity}
        onOpenSwitchTemplate={() => setSwitchTemplateOpen(true)}
        onOpenTranslateModal={() => setTranslateOpen(true)}
        onDuplicate={() => void doc.handleDuplicate()}
        onOpenExport={() => setExportOpen(true)}
      />

      <EditorStudioWorkspace
        cvId={cvId}
        present={doc.present}
        cvMeta={doc.cvMeta}
        jobAnalysis={doc.jobAnalysis}
        leftTab={leftTab}
        mobilePane={mobilePane}
        selectedSection={selectedSection}
        snapshotTrigger={snapshotTrigger}
        onLeftTabChange={setLeftTab}
        onMobilePaneChange={setMobilePane}
        onSelectSection={setSelectedSection}
        onUpdateSnapshot={doc.updateSnapshot}
        onEnsureSaved={doc.ensureSaved}
        onReportUpdated={(nextReport) =>
          doc.setCvMeta((prev) => ({ ...prev, atsReport: nextReport }))
        }
        onJobAnalysisLinked={(nextJob) => {
          doc.setJobAnalysis(nextJob);
          doc.setCvMeta((prev) => ({ ...prev, jobAnalysisId: nextJob.id }));
        }}
        onApplyRemoteCv={doc.applyRemoteCvSnapshot}
        onOpenPhotoStudio={() => setPhotoStudioOpen(true)}
        onFitOnePage={() => void handleFitOnePage()}
      />

      <EditorStudioModals
        cvId={cvId}
        present={doc.present}
        photoStudioOpen={photoStudioOpen}
        exportOpen={exportOpen}
        switchTemplateOpen={switchTemplateOpen}
        translateOpen={translateOpen}
        onClosePhotoStudio={() => setPhotoStudioOpen(false)}
        onCloseExport={() => setExportOpen(false)}
        onCloseSwitchTemplate={() => setSwitchTemplateOpen(false)}
        onCloseTranslate={() => setTranslateOpen(false)}
        onUpdateSnapshot={doc.updateSnapshot}
        onEnsureSaved={doc.ensureSaved}
      />
    </div>
  );
}
