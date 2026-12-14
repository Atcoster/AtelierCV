import * as React from 'react';
import { FileText, User } from 'lucide-react';
import type { CareerProfile, CVDesignConfig } from '@/types';
import { Tabs } from '@/components/ui';
import { CVDocumentRenderer } from '@/components/cv-renderer';
import { useI18n } from '@/lib/i18n';
import { getTemplateGalleryCopy } from './template-i18n';

export function TemplatePreviewToolbar({
  contentMode,
  onContentModeChange,
  hasRealProfileContent,
  paperFormat,
  onPaperFormatChange,
}: {
  contentMode: 'user' | 'sample';
  onContentModeChange: (mode: 'user' | 'sample') => void;
  hasRealProfileContent: boolean;
  paperFormat: 'A4' | 'Letter';
  onPaperFormatChange: (format: 'A4' | 'Letter') => void;
}) {
  const { locale } = useI18n();
  const copy = getTemplateGalleryCopy(locale);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3">
      <div className="flex flex-wrap items-center gap-2">
        <Tabs
          ariaLabel={copy.previewAriaSource}
          value={contentMode}
          onChange={(val) => onContentModeChange(val as 'user' | 'sample')}
          items={[
            {
              id: 'user',
              label: copy.myProfileTab,
              icon: <User className="h-3.5 w-3.5" aria-hidden="true" />,
              disabled: !hasRealProfileContent,
            },
            {
              id: 'sample',
              label: copy.samplePersonaTab,
              icon: <FileText className="h-3.5 w-3.5" aria-hidden="true" />,
            },
          ]}
        />
        {!hasRealProfileContent && (
          <span className="text-[12px] text-[var(--ink-muted)]">
            {copy.samplePersonaHint}
          </span>
        )}
      </div>

      <Tabs
        ariaLabel={copy.paperAria}
        value={paperFormat}
        onChange={(val) => onPaperFormatChange(val as 'A4' | 'Letter')}
        items={[
          { id: 'A4', label: copy.paperA4 },
          { id: 'Letter', label: copy.paperLetter },
        ]}
      />
    </div>
  );
}

export function TemplatePreviewStage({
  stageRef,
  profile,
  design,
  scale,
}: {
  stageRef: React.RefObject<HTMLDivElement | null>;
  profile: CareerProfile;
  design: CVDesignConfig;
  scale: number;
}) {
  return (
    <div
      ref={stageRef}
      className="min-w-0 w-full overflow-x-hidden lg:overflow-y-auto lg:max-h-[72dvh] rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-desk)] p-3.5 sm:p-5"
    >
      <div className="flex w-full min-w-0 justify-center items-start">
        <div className="shrink-0">
          <CVDocumentRenderer
            profile={profile}
            design={design}
            scale={scale}
            asPreview={true}
            clipToSinglePage={false}
          />
        </div>
      </div>
    </div>
  );
}
