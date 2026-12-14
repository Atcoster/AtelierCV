import { FileUp, PenLine, UserCheck, UserPlus, Users } from 'lucide-react';
import { Tabs, type TabItem } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import type { ProfileSourceMode } from '../types';

export interface SourceTargetBarProps {
  selectedMode: ProfileSourceMode;
  onSelectMode: (mode: ProfileSourceMode) => void;
  importTargetMode: 'active' | 'new';
  onImportTargetModeChange?: (mode: 'active' | 'new') => void;
  hasExistingProfile?: boolean;
  activePersonName: string;
}

export function SourceTargetBar({
  selectedMode,
  onSelectMode,
  importTargetMode,
  onImportTargetModeChange,
  hasExistingProfile = true,
  activePersonName,
}: SourceTargetBarProps) {
  const { t } = useI18n();

  const sourceTabs: TabItem[] = [
    {
      id: 'upload',
      label: t('create.sourceUpload'),
      icon: <FileUp className="h-3.5 w-3.5" aria-hidden="true" />,
      badge: t('create.badgeFastest'),
    },
    ...(hasExistingProfile
      ? [
          {
            id: 'existing',
            label: t('create.sourceProfile'),
            icon: <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />,
          },
        ]
      : []),
    {
      id: 'scratch',
      label: t('create.sourceScratch'),
      icon: <PenLine className="h-3.5 w-3.5" aria-hidden="true" />,
    },
  ];

  return (
    <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2.5 space-y-2">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <Tabs
          items={sourceTabs}
          value={selectedMode}
          onChange={(id) => onSelectMode(id as ProfileSourceMode)}
          ariaLabel={t('create.chooseSourceAria')}
          scrollable
        />

        {onImportTargetModeChange && (
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--ink-secondary)]">
              <Users className="h-3.5 w-3.5 shrink-0 text-[var(--accent-fg)]" aria-hidden="true" />
              <span>{t('create.whoIsThisCvFor')}</span>
            </span>
            <div
              role="radiogroup"
              aria-label={t('create.whoIsThisCvFor')}
              className="inline-flex flex-wrap items-center gap-1.5"
            >
              <button
                type="button"
                role="radio"
                aria-checked={importTargetMode === 'active'}
                onClick={() => onImportTargetModeChange('active')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg border px-2.5 min-h-[44px] sm:min-h-[32px] text-[12.5px] font-medium transition-colors duration-150',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
                  importTargetMode === 'active'
                    ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-fg)] font-semibold'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-tile)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)]',
                )}
              >
                <UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate max-w-[180px]">
                  {t('create.targetActiveProfile', { name: activePersonName })}
                </span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={importTargetMode === 'new'}
                onClick={() => onImportTargetModeChange('new')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg border px-2.5 min-h-[44px] sm:min-h-[32px] text-[12.5px] font-medium transition-colors duration-150',
                  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
                  importTargetMode === 'new'
                    ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-fg)] font-semibold'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-tile)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--border-strong)]',
                )}
              >
                <UserPlus className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t('create.targetNewPersonProfile')}</span>
              </button>
            </div>
          </div>
        )}
      </div>
      {onImportTargetModeChange && importTargetMode === 'new' && (
        <p className="text-[12px] text-[var(--ink-secondary)] px-1">
          {t('create.targetNewPersonHint')}
        </p>
      )}
    </div>
  );
}
