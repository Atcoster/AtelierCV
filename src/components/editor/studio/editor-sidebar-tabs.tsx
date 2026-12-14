import type * as React from 'react';
import { Palette, PenLine, ShieldCheck, Sparkles } from 'lucide-react';
import { cn } from '@/lib/cn';
import { useRovingTabs } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { LeftSidebarTab } from '../types/editor-types';

export interface EditorSidebarTabsProps {
  leftTab: LeftSidebarTab;
  atsScore: number | null;
  onLeftTabChange: (tab: LeftSidebarTab) => void;
}

/**
 * 4-tab studio sidebar header (Content, Design, Audit with score, AI).
 */
export function EditorSidebarTabs({
  leftTab,
  atsScore,
  onLeftTabChange,
}: EditorSidebarTabsProps) {
  const { t } = useI18n();
  const onTabListKeyDown = useRovingTabs();
  const isAiOrVersions = leftTab === 'ai' || leftTab === 'versions';

  const tabs: Array<{
    id: LeftSidebarTab;
    label: string;
    icon: React.ReactNode;
    active: boolean;
    badge?: number | null;
  }> = [
    {
      id: 'content',
      label: t('editor.tabContent'),
      icon: <PenLine className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
      active: leftTab === 'content',
    },
    {
      id: 'design',
      label: t('editor.tabDesign'),
      icon: <Palette className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
      active: leftTab === 'design',
    },
    {
      id: 'ats',
      label: t('editor.tabAuditShort'),
      icon: <ShieldCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
      active: leftTab === 'ats',
      badge: atsScore,
    },
    {
      id: 'ai',
      label: t('editor.tabAiShort'),
      icon: <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />,
      active: isAiOrVersions,
    },
  ];

  return (
    <div
      role="tablist"
      aria-label={t('editor.leftTabsAria')}
      tabIndex={-1}
      onKeyDown={onTabListKeyDown}
      className="shrink-0 grid grid-cols-4 border-b border-[var(--border-hairline)] bg-[var(--bg-tray)] p-1.5 gap-1"
    >
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={tab.active}
          tabIndex={tab.active ? 0 : -1}
          onClick={() => {
            if (tab.id === 'ai' && isAiOrVersions) return;
            onLeftTabChange(tab.id);
          }}
          className={cn(
            'flex flex-col min-[380px]:flex-row items-center justify-center gap-0.5 min-[380px]:gap-1 rounded-lg px-1.5 min-h-[44px] sm:min-h-[36px] sm:h-9 text-[11px] min-[380px]:text-[12px] font-medium transition-colors duration-150 min-w-0',
            tab.active
              ? 'bg-[var(--bg-tile)] text-[var(--accent-fg)] shadow-[var(--shadow-tile)] border border-[var(--border-hairline)] font-semibold'
              : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] border border-transparent',
          )}
        >
          {tab.icon}
          <span className="truncate">{tab.label}</span>
          {typeof tab.badge === 'number' && (
            <span
              className={cn(
                'tabular-nums text-[11px] font-semibold',
                tab.badge >= 80
                  ? 'text-[var(--semantic-success)]'
                  : tab.badge >= 60
                    ? 'text-[var(--semantic-warning)]'
                    : 'text-[var(--semantic-danger)]',
              )}
            >
              {tab.badge}%
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
