import { Plus, Trash2 } from 'lucide-react';
import type { AdditionalSection, CareerProfile } from '@/types';
import { Button, Input, Select, Textarea } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { ProfileSectionCard } from './profile-entry-card';
import {
  createBlankAdditionalItem,
  createBlankAdditionalSection,
} from './section-factories';
import { updateItemById, type PendingRemoveState } from './section-helpers';

export interface AdditionalSectionsEditorProps {
  additionalSections: AdditionalSection[];
  onChange: (updater: (prev: CareerProfile) => CareerProfile) => void;
  onRequestRemove: (target: PendingRemoveState<'volunteer' | 'recommendation' | 'additional'>) => void;
}

export function AdditionalSectionsEditor({
  additionalSections,
  onChange,
  onRequestRemove,
}: AdditionalSectionsEditorProps) {
  const { t } = useI18n();

  const updateSection = (secId: string, patch: Partial<AdditionalSection>) => {
    onChange((prev) => ({
      ...prev,
      additionalSections: updateItemById(prev.additionalSections, secId, patch),
    }));
  };

  const updateEntry = (
    secId: string,
    entryId: string,
    patch: Partial<AdditionalSection['items'][number]>,
  ) => {
    onChange((prev) => ({
      ...prev,
      additionalSections: prev.additionalSections.map((s) =>
        s.id === secId ? { ...s, items: updateItemById(s.items, entryId, patch) } : s,
      ),
    }));
  };

  const addAdditionalSection = () => {
    const fresh = createBlankAdditionalSection(t('profile.defaultAdditionalTitle'));
    onChange((prev) => ({
      ...prev,
      additionalSections: [...prev.additionalSections, fresh],
    }));
  };

  const addEntryToSection = (secId: string) => {
    onChange((prev) => ({
      ...prev,
      additionalSections: prev.additionalSections.map((s) =>
        s.id === secId ? { ...s, items: [...s.items, createBlankAdditionalItem()] } : s,
      ),
    }));
  };

  return (
    <ProfileSectionCard
      title={`${t('profile.additionalSections')} (${additionalSections.length})`}
      description={t('profile.additionalSectionsDesc')}
      addLabel={t('profile.addEntry')}
      onAdd={addAdditionalSection}
    >
      {additionalSections.map((sec) => (
        <div
          key={sec.id}
          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 space-y-3"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
              <Input
                label={t('profile.fieldSectionTitle')}
                value={sec.title}
                onChange={(e) => updateSection(sec.id, { title: e.target.value })}
              />
              <Select
                label={t('profile.fieldCategory')}
                value={sec.sectionType}
                onChange={(e) =>
                  updateSection(sec.id, {
                    sectionType: e.target.value as AdditionalSection['sectionType'],
                  })
                }
                options={[
                  { value: 'publications', label: t('profile.sectionTypePublications') },
                  { value: 'awards', label: t('profile.sectionTypeAwards') },
                  { value: 'patents', label: t('profile.sectionTypePatents') },
                  { value: 'speaking', label: t('profile.sectionTypeSpeaking') },
                  { value: 'memberships', label: t('profile.sectionTypeMemberships') },
                  { value: 'custom', label: t('profile.sectionTypeCustom') },
                ]}
              />
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('profile.removeAdditionalAria')}
              onClick={() =>
                onRequestRemove({
                  type: 'additional',
                  id: sec.id,
                  label: sec.title || t('profile.thisAdditionalSection'),
                })
              }
            >
              <Trash2 className="h-4 w-4 text-[var(--semantic-danger)]" aria-hidden="true" />
            </Button>
          </div>

          {sec.items.map((entry) => (
            <div
              key={entry.id}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-3 space-y-2.5"
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <Input
                  label={t('profile.fieldTitle')}
                  value={entry.title}
                  onChange={(e) => updateEntry(sec.id, entry.id, { title: e.target.value })}
                />
                <Input
                  label={t('profile.fieldVenueSubtitle')}
                  value={entry.subtitle}
                  onChange={(e) => updateEntry(sec.id, entry.id, { subtitle: e.target.value })}
                />
                <Input
                  label={t('profile.fieldDate')}
                  value={entry.date}
                  onChange={(e) => updateEntry(sec.id, entry.id, { date: e.target.value })}
                />
              </div>
              <Textarea
                label={t('profile.fieldDescription')}
                rows={2}
                value={entry.description}
                onChange={(e) => updateEntry(sec.id, entry.id, { description: e.target.value })}
              />
            </div>
          ))}

          <Button
            variant="ghost"
            size="sm"
            onClick={() => addEntryToSection(sec.id)}
            leftIcon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('profile.addItemToSection', {
              section: sec.title || t('profile.sectionFallback'),
            })}
          </Button>
        </div>
      ))}
    </ProfileSectionCard>
  );
}
