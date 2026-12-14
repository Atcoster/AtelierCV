import * as React from 'react';
import {
  Layers,
  LayoutGrid,
  Palette,
  Shapes,
  SlidersHorizontal,
  Type,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { useRovingTabs } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type {
  CVDesignConfig,
  CVIconConfig,
  CVLayoutConfig,
  CVPhotoSettings,
  CVTypographyConfig,
  CVVisibilityConfig,
  JobAnalysis,
} from '@/types';
import { ColorsTab } from './inspector/colors-tab';
import { DEFAULT_VISIBILITY } from './inspector/inspector-constants';
import { LayoutTab } from './inspector/layout-tab';
import { PresetsTab } from './inspector/presets-tab';
import { SectionsTab } from './inspector/sections-tab';
import { StyleTab } from './inspector/style-tab';
import { TypographyTab } from './inspector/typography-tab';
import type { RightInspectorTab } from './types';

export interface DesignInspectorProps {
  design: CVDesignConfig;
  jobAnalysis: JobAnalysis | null;
  hasPhoto?: boolean;
  onOpenPhotoStudio?: () => void;
  onChange: (next: CVDesignConfig) => void;
}

/**
 * Right-hand design inspector pane switching between presets, typography, layout, colors, style, and sections.
 */
export function DesignInspector({
  design,
  jobAnalysis,
  hasPhoto = false,
  onOpenPhotoStudio,
  onChange,
}: DesignInspectorProps) {
  const { t } = useI18n();
  const [activeTab, setActiveTab] = React.useState<RightInspectorTab>('presets');
  const onTabListKeyDown = useRovingTabs();

  const visibility: CVVisibilityConfig = {
    ...DEFAULT_VISIBILITY,
    ...design.visibility,
  };

  const updateTypography = (patch: Partial<CVTypographyConfig>) => {
    onChange({ ...design, typography: { ...design.typography, ...patch } });
  };

  const updateLayout = (patch: Partial<CVLayoutConfig>) => {
    onChange({ ...design, layout: { ...design.layout, ...patch } });
  };

  const updateColors = (patch: Partial<CVDesignConfig['colors']>) => {
    onChange({ ...design, colors: { ...design.colors, ...patch } });
  };

  const updateIcons = (patch: Partial<CVIconConfig>) => {
    onChange({ ...design, icons: { ...design.icons, ...patch } });
  };

  const updatePhotoSettings = (patch: Partial<CVPhotoSettings>) => {
    onChange({
      ...design,
      photoSettings: { ...design.photoSettings, ...patch },
    });
  };

  const updateVisibility = (patch: Partial<CVVisibilityConfig>) => {
    onChange({ ...design, visibility: { ...visibility, ...patch } });
  };

  const tabs: Array<{ id: RightInspectorTab; label: string; icon: React.ReactNode }> = [
    { id: 'presets', label: t('editor.inspectorPresets'), icon: <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> },
    { id: 'colors', label: t('editor.inspectorColors'), icon: <Palette className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> },
    { id: 'typography', label: t('editor.inspectorTypography'), icon: <Type className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> },
    { id: 'layout', label: t('editor.inspectorLayout'), icon: <LayoutGrid className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> },
    { id: 'style', label: t('editor.inspectorIcons'), icon: <Shapes className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> },
    { id: 'sections', label: t('editor.inspectorSections'), icon: <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> },
  ];

  return (
    <div className="flex flex-col h-full min-h-0">
      <div
        role="tablist"
        aria-label={t('editor.designTabsAria')}
        tabIndex={-1}
        onKeyDown={onTabListKeyDown}
        className="shrink-0 grid grid-cols-3 border-b border-[var(--border-hairline)] bg-[var(--bg-tray)] p-1.5 gap-1"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              tabIndex={active ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                'flex items-center justify-center gap-1 sm:gap-1.5 rounded-lg px-1.5 sm:px-2 min-h-[44px] sm:min-h-[32px] sm:h-8 text-[11.5px] font-medium transition-colors duration-150 min-w-0',
                active
                  ? 'bg-[var(--bg-tile)] text-[var(--accent-fg)] shadow-[var(--shadow-tile)] border border-[var(--border-hairline)] font-semibold'
                  : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] border border-transparent',
              )}
            >
              {tab.icon}
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-3.5 @container">
        {activeTab === 'presets' && <PresetsTab design={design} onChange={onChange} />}
        {activeTab === 'typography' && (
          <TypographyTab
            typography={design.typography}
            onUpdateTypography={updateTypography}
          />
        )}
        {activeTab === 'layout' && (
          <LayoutTab
            design={design}
            onChange={onChange}
            onUpdateLayout={updateLayout}
          />
        )}
        {activeTab === 'colors' && (
          <ColorsTab
            colors={design.colors}
            jobAnalysis={jobAnalysis}
            onUpdateColors={updateColors}
          />
        )}
        {activeTab === 'style' && (
          <StyleTab
            design={design}
            visibility={visibility}
            hasPhoto={hasPhoto}
            onOpenPhotoStudio={onOpenPhotoStudio}
            onUpdatePhotoSettings={updatePhotoSettings}
            onUpdateIcons={updateIcons}
            onUpdateVisibility={updateVisibility}
          />
        )}
        {activeTab === 'sections' && (
          <SectionsTab
            design={design}
            visibility={visibility}
            onChange={onChange}
            onUpdateLayout={updateLayout}
            onUpdateVisibility={updateVisibility}
          />
        )}
      </div>
    </div>
  );
}
