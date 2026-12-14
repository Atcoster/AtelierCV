import * as React from 'react';
import { ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import { Button, Card } from '@/components/ui';
import { getLocalizedSectionTitle, useI18n } from '@/lib/i18n';

const SYNCABLE_SECTION_IDS = [
  'personalDetails',
  'summary',
  'workExperience',
  'education',
  'skills',
  'projects',
  'certifications',
  'languages',
  'keyAchievements',
  'strengths',
  'myTime',
  'lifePhilosophy',
  'interests',
] as const;

export interface ProfileSyncCardProps {
  selectedSyncSections: string[];
  syncingDirection: 'profile-to-cv' | 'cv-to-profile' | null;
  onToggleSection: (id: string) => void;
  onSync: (direction: 'profile-to-cv' | 'cv-to-profile') => void;
}

/**
 * Master Career Profile bidirectional sync checklist and push/pull actions.
 */
export function ProfileSyncCard({
  selectedSyncSections,
  syncingDirection,
  onToggleSection,
  onSync,
}: ProfileSyncCardProps) {
  const { locale, t } = useI18n();

  const syncableSections = React.useMemo(
    () =>
      SYNCABLE_SECTION_IDS.map((id) => ({
        id,
        label:
          id === 'personalDetails'
            ? t('profile.personalDetails')
            : getLocalizedSectionTitle(id, locale),
      })),
    [locale, t],
  );

  return (
    <Card surface="tile" padding="sm" className="space-y-3">
      <div>
        <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">
          {t('editor.syncTitle')}
        </h3>
        <p className="mt-0.5 text-[12px] text-[var(--ink-secondary)]">
          {t('editor.syncDesc')}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-1.5">
        {syncableSections.map((sec) => {
          const checked = selectedSyncSections.includes(sec.id);
          return (
            <label
              key={sec.id}
              className="flex items-center gap-2.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-3 min-h-[38px] cursor-pointer text-[13px] text-[var(--ink-primary)]"
            >
              <input
                type="checkbox"
                checked={checked}
                onChange={() => onToggleSection(sec.id)}
                className="h-4 w-4 accent-[var(--accent)]"
              />
              <span>{sec.label}</span>
            </label>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-2">
        <Button
          variant="outline"
          size="sm"
          loading={syncingDirection === 'profile-to-cv'}
          disabled={syncingDirection !== null}
          onClick={() => onSync('profile-to-cv')}
          leftIcon={<ArrowDownToLine className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('editor.syncPullBtn')}
        </Button>
        <Button
          variant="secondary"
          size="sm"
          loading={syncingDirection === 'cv-to-profile'}
          disabled={syncingDirection !== null}
          onClick={() => onSync('cv-to-profile')}
          leftIcon={<ArrowUpFromLine className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('editor.syncPushBtn')}
        </Button>
      </div>
    </Card>
  );
}
