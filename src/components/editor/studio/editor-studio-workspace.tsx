import * as React from 'react';
import { cn } from '@/lib/cn';
import type { ATSReport, CVDocument, JobAnalysis } from '@/types';
import { CanvasWorkspace } from '../canvas-workspace';
import type {
  EditorSnapshotState,
  LeftSidebarTab,
  MobileEditorPane,
} from '../types/editor-types';
import { EditorStudioLeftSidebar } from './editor-studio-sidebar';
import type { CVMetaState } from './types';

export interface EditorStudioWorkspaceProps {
  cvId: string;
  present: EditorSnapshotState;
  cvMeta: CVMetaState;
  jobAnalysis: JobAnalysis | null;
  leftTab: LeftSidebarTab;
  mobilePane: MobileEditorPane;
  selectedSection?: string;
  snapshotTrigger: number;
  onLeftTabChange: (tab: LeftSidebarTab) => void;
  onMobilePaneChange?: (pane: MobileEditorPane) => void;
  onSelectSection: (sectionKey: string) => void;
  onUpdateSnapshot: (
    updater: (cur: EditorSnapshotState) => EditorSnapshotState,
  ) => void;
  onEnsureSaved: () => Promise<boolean>;
  onReportUpdated: (nextReport: ATSReport | null) => void;
  onJobAnalysisLinked?: (nextJob: JobAnalysis) => void;
  onApplyRemoteCv: (remoteCv: CVDocument) => void;
  onOpenPhotoStudio: () => void;
  onFitOnePage?: () => void;
}

export function EditorStudioWorkspace({
  cvId,
  present,
  cvMeta,
  jobAnalysis,
  leftTab,
  mobilePane,
  selectedSection,
  snapshotTrigger,
  onLeftTabChange,
  onMobilePaneChange,
  onSelectSection,
  onUpdateSnapshot,
  onEnsureSaved,
  onReportUpdated,
  onJobAnalysisLinked,
  onApplyRemoteCv,
  onOpenPhotoStudio,
  onFitOnePage,
}: EditorStudioWorkspaceProps) {
  const [sectionSelectNonce, setSectionSelectNonce] = React.useState(0);

  const handleCanvasSelectSection = React.useCallback(
    (secKey: string) => {
      onSelectSection(secKey);
      onLeftTabChange('content');
      onMobilePaneChange?.('content');
      setSectionSelectNonce((c) => c + 1);
    },
    [onLeftTabChange, onMobilePaneChange, onSelectSection],
  );

  const handleCanvasDesignChange = React.useCallback(
    (nextDesign: CVDocument['designConfig']) => {
      onUpdateSnapshot((cur) => ({ ...cur, designConfig: nextDesign }));
    },
    [onUpdateSnapshot],
  );

  return (
    <div className="flex-1 min-h-0 overflow-hidden grid grid-cols-1 lg:grid-cols-[380px_minmax(0,1fr)] xl:grid-cols-[410px_minmax(0,1fr)]">
      <EditorStudioLeftSidebar
        cvId={cvId}
        present={present}
        cvMeta={cvMeta}
        jobAnalysis={jobAnalysis}
        leftTab={leftTab}
        mobilePane={mobilePane}
        selectedSection={selectedSection}
        sectionSelectNonce={sectionSelectNonce}
        snapshotTrigger={snapshotTrigger}
        onLeftTabChange={onLeftTabChange}
        onSelectSection={onSelectSection}
        onUpdateSnapshot={onUpdateSnapshot}
        onEnsureSaved={onEnsureSaved}
        onReportUpdated={onReportUpdated}
        onJobAnalysisLinked={onJobAnalysisLinked}
        onApplyRemoteCv={onApplyRemoteCv}
        onOpenPhotoStudio={onOpenPhotoStudio}
      />

      <div
        className={cn(
          'min-h-0 min-w-0 overflow-hidden flex-col',
          mobilePane === 'preview' ? 'flex' : 'hidden lg:flex',
        )}
      >
        <CanvasWorkspace
          profile={present.profileSnapshot}
          design={present.designConfig}
          selectedSection={selectedSection}
          onSelectSection={handleCanvasSelectSection}
          onDesignChange={handleCanvasDesignChange}
          onFitOnePage={onFitOnePage}
        />
      </div>
    </div>
  );
}
