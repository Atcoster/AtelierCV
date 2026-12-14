import * as React from 'react';
import { cn } from '@/lib/cn';
import { evaluateAtsCompatibility } from '@/lib/ats';
import { useI18n } from '@/lib/i18n';
import type { ATSReport, CVDocument, JobAnalysis } from '@/types';
import { ATSPanel } from '../ats-panel';
import { ContentPanel } from '../content/content-panel-view';
import { DesignInspector } from '../design-inspector';
import type {
  EditorSnapshotState,
  LeftSidebarTab,
  MobileEditorPane,
} from '../types/editor-types';
import { EditorSidebarTabs } from './editor-sidebar-tabs';
import { EditorStudioAiPane } from './editor-studio-ai-pane';
import type { CVMetaState } from './types';

export interface EditorStudioLeftSidebarProps {
  cvId: string;
  present: EditorSnapshotState;
  cvMeta: CVMetaState;
  jobAnalysis: JobAnalysis | null;
  leftTab: LeftSidebarTab;
  mobilePane: MobileEditorPane;
  selectedSection?: string;
  sectionSelectNonce?: number;
  snapshotTrigger: number;
  onLeftTabChange: (tab: LeftSidebarTab) => void;
  onSelectSection: (sectionKey: string) => void;
  onUpdateSnapshot: (
    updater: (cur: EditorSnapshotState) => EditorSnapshotState,
  ) => void;
  onEnsureSaved: () => Promise<boolean>;
  onReportUpdated: (nextReport: ATSReport | null) => void;
  onJobAnalysisLinked?: (nextJob: JobAnalysis) => void;
  onApplyRemoteCv: (remoteCv: CVDocument) => void;
  onOpenPhotoStudio: () => void;
}

export function EditorStudioLeftSidebar({
  cvId,
  present,
  cvMeta,
  jobAnalysis,
  leftTab,
  mobilePane,
  selectedSection,
  sectionSelectNonce,
  snapshotTrigger,
  onLeftTabChange,
  onSelectSection,
  onUpdateSnapshot,
  onEnsureSaved,
  onReportUpdated,
  onJobAnalysisLinked,
  onApplyRemoteCv,
  onOpenPhotoStudio,
}: EditorStudioLeftSidebarProps) {
  const { t } = useI18n();
  const isAiOrVersions = leftTab === 'ai' || leftTab === 'versions';
  const deferredProfile = React.useDeferredValue(present.profileSnapshot);
  const deferredDesign = React.useDeferredValue(present.designConfig);
  const liveAtsScore = React.useMemo(
    () =>
      evaluateAtsCompatibility({
        profile: deferredProfile,
        designConfig: deferredDesign,
        jobAnalysis,
        targetRole: present.targetRole,
      }).report.score,
    [deferredProfile, deferredDesign, jobAnalysis, present.targetRole],
  );

  return (
    <aside
      aria-label={t('editor.leftSidebarAria')}
      className={cn(
        'min-h-0 min-w-0 overflow-hidden flex-col border-r border-[var(--border-hairline)] bg-[var(--bg-tray)]',
        mobilePane === 'content' ? 'flex' : 'hidden lg:flex',
      )}
    >
      <EditorSidebarTabs
        leftTab={leftTab}
        atsScore={liveAtsScore}
        onLeftTabChange={onLeftTabChange}
      />

      {leftTab === 'design' ? (
        <div className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <DesignInspector
            design={present.designConfig}
            jobAnalysis={jobAnalysis}
            hasPhoto={Boolean(
              present.profileSnapshot.personalDetails.photoConfig.dataUrl ||
                present.profileSnapshot.personalDetails.photoConfig.assetId,
            )}
            onOpenPhotoStudio={onOpenPhotoStudio}
            onChange={(nextDesign) =>
              onUpdateSnapshot((cur) => ({ ...cur, designConfig: nextDesign }))
            }
          />
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto p-3">
          {leftTab === 'content' && (
            <ContentPanel
              cvId={cvId}
              profile={present.profileSnapshot}
              design={present.designConfig}
              selectedSection={selectedSection}
              sectionSelectNonce={sectionSelectNonce}
              onSelectSection={onSelectSection}
              onProfileChange={(nextProfile) =>
                onUpdateSnapshot((cur) => ({ ...cur, profileSnapshot: nextProfile }))
              }
              onDesignChange={(nextDesign) =>
                onUpdateSnapshot((cur) => ({ ...cur, designConfig: nextDesign }))
              }
              onProfileAndDesignChange={(nextProfile, nextDesign) =>
                onUpdateSnapshot((cur) => ({
                  ...cur,
                  profileSnapshot: nextProfile,
                  designConfig: nextDesign,
                }))
              }
              onOpenPhotoStudio={onOpenPhotoStudio}
            />
          )}

          {leftTab === 'ats' && (
            <ATSPanel
              cvId={cvId}
              report={cvMeta.atsReport}
              liveScore={liveAtsScore}
              profile={present.profileSnapshot}
              jobAnalysis={jobAnalysis}
              onEnsureSaved={onEnsureSaved}
              onReportUpdated={onReportUpdated}
              onApplyProfilePatch={(nextProfile, nextDesign) =>
                onUpdateSnapshot((cur) => ({
                  ...cur,
                  profileSnapshot: nextProfile,
                  designConfig: nextDesign ?? cur.designConfig,
                }))
              }
              onJobAnalysisLinked={onJobAnalysisLinked}
              onOpenAssistantTab={() => onLeftTabChange('ai')}
            />
          )}

          {isAiOrVersions && (
            <EditorStudioAiPane
              cvId={cvId}
              present={present}
              cvMeta={cvMeta}
              activeMode={leftTab === 'versions' ? 'versions' : 'ai'}
              snapshotTrigger={snapshotTrigger}
              onModeChange={onLeftTabChange}
              onUpdateSnapshot={onUpdateSnapshot}
              onEnsureSaved={onEnsureSaved}
              onApplyRemoteCv={onApplyRemoteCv}
            />
          )}
        </div>
      )}
    </aside>
  );
}
