import * as React from 'react';
import {
  Briefcase, FileText, FolderKanban, GraduationCap, Inbox, Languages, Layers, Trash2, Wrench, X,
} from 'lucide-react';
import type { CareerProfile, UnassignedImportItem, UnassignedTarget } from '@/types';
import { Badge, Button, Card, Dialog, Select, Textarea, useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import {
  assignUnassignedToAdditionalSection, assignUnassignedToEducation, assignUnassignedToExperience,
  assignUnassignedToLanguages, assignUnassignedToProject, assignUnassignedToSkills,
  assignUnassignedToSummary, dismissUnassignedItem, updateUnassignedItemText,
} from './unassigned-inbox-utils';

export interface UnassignedInboxProps {
  profile: CareerProfile;
  onChangeProfile: (updater: (prev: CareerProfile) => CareerProfile) => void;
}

const TARGET_DEFS: ReadonlyArray<{
  id: UnassignedTarget;
  labelKey: string;
  Icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
}> = [
  { id: 'workExperience', labelKey: 'profile.unassignedTargetWork', Icon: Briefcase },
  { id: 'projects', labelKey: 'profile.unassignedTargetProjects', Icon: FolderKanban },
  { id: 'education', labelKey: 'profile.unassignedTargetEducation', Icon: GraduationCap },
  { id: 'skills', labelKey: 'profile.unassignedTargetSkills', Icon: Wrench },
  { id: 'languages', labelKey: 'profile.unassignedTargetLanguages', Icon: Languages },
  { id: 'summary', labelKey: 'profile.unassignedTargetSummary', Icon: FileText },
  { id: 'additionalSections', labelKey: 'profile.unassignedTargetAdditional', Icon: Layers },
];

export function UnassignedInbox({ profile, onChangeProfile }: UnassignedInboxProps) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const items = profile.unassignedItems ?? [];
  const [selectedRoles, setSelectedRoles] = React.useState<Record<string, string>>({});
  const [discardAllOpen, setDiscardAllOpen] = React.useState(false);

  if (items.length === 0) return null;

  const defaultExpId = profile.workExperience[0]?.id ?? '__new__';
  const roleOptions = [
    ...profile.workExperience.map((exp) => ({
      value: exp.id,
      label: `${t('profile.unassignedAddToRole')}: ${[exp.role, exp.company].filter(Boolean).join(' — ') || t('profile.untitledRole')}`,
    })),
    { value: '__new__', label: t('profile.unassignedNewRoleOption') },
  ];

  const getTargetLabel = (target: UnassignedTarget) => {
    const def = TARGET_DEFS.find((entry) => entry.id === target);
    return def ? t(def.labelKey) : t('profile.unassignedTargetAdditional');
  };

  const assignItem = (item: UnassignedImportItem, target: UnassignedTarget) => {
    const expId = selectedRoles[item.id] ?? defaultExpId;
    const updaters: Record<UnassignedTarget, (prev: CareerProfile) => CareerProfile> = {
      workExperience: (p) => assignUnassignedToExperience(p, item.id, item.text, expId),
      projects: (p) => assignUnassignedToProject(p, item.id, item.text),
      education: (p) => assignUnassignedToEducation(p, item.id, item.text),
      skills: (p) => assignUnassignedToSkills(p, item.id, item.text),
      languages: (p) => assignUnassignedToLanguages(p, item.id, item.text),
      summary: (p) => assignUnassignedToSummary(p, item.id, item.text),
      additionalSections: (p) => assignUnassignedToAdditionalSection(p, item.id, item.text, item.sourceHint || undefined),
    };
    onChangeProfile(updaters[target]);
    pushToast({ title: t('profile.unassignedAssignedToast'), tone: 'success' });
  };

  const handleDiscardOne = (itemId: string) => {
    onChangeProfile((p) => dismissUnassignedItem(p, itemId));
    pushToast({ title: t('profile.unassignedDiscardedToast'), tone: 'info' });
  };

  return (
    <>
      <Card
        surface="tray"
        padding="md"
        data-coach-target="unassigned-inbox"
        className="space-y-4 border-[var(--semantic-warning)]/40"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Inbox className="h-4 w-4 text-[var(--semantic-warning)] shrink-0" aria-hidden="true" />
              <h2 className="text-[15px] font-semibold text-[var(--ink-primary)]">
                {t('profile.unassignedInboxTitle', { count: items.length })}
              </h2>
            </div>
            <p className="text-[13px] text-[var(--ink-secondary)] leading-relaxed">{t('profile.unassignedInboxDesc')}</p>
          </div>
          {items.length > 1 && (
            <Button
              variant="outline"
              size="sm"
              className="shrink-0"
              leftIcon={<Trash2 className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => setDiscardAllOpen(true)}
            >
              {t('profile.unassignedDiscardAllBtn', { count: items.length })}
            </Button>
          )}
        </div>

        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                  {item.sourceHint && <Badge tone="neutral">{item.sourceHint}</Badge>}
                  <Badge tone="accent">
                    {t('profile.unassignedSuggestedBadge', { target: getTargetLabel(item.suggestedTarget) })}
                  </Badge>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={<X className="h-3.5 w-3.5" aria-hidden="true" />}
                  onClick={() => handleDiscardOne(item.id)}
                >
                  {t('profile.unassignedDiscardBtn')}
                </Button>
              </div>

              <Textarea
                rows={2}
                aria-label={t('profile.unassignedTextAria')}
                value={item.text}
                onChange={(e) => onChangeProfile((p) => updateUnassignedItemText(p, item.id, e.target.value))}
              />

              <div className="flex flex-col gap-2.5 pt-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="w-full sm:w-auto sm:min-w-[260px] sm:max-w-[380px]">
                    <Select
                      aria-label={t('profile.unassignedRoleTargetAria')}
                      value={selectedRoles[item.id] ?? defaultExpId}
                      onChange={(e) => setSelectedRoles((prev) => ({ ...prev, [item.id]: e.target.value }))}
                      options={roleOptions}
                    />
                  </div>
                  {TARGET_DEFS.map(({ id, labelKey, Icon }) => (
                    <Button
                      key={id}
                      variant={item.suggestedTarget === id ? 'primary' : 'outline'}
                      size="sm"
                      leftIcon={<Icon className="h-3.5 w-3.5" aria-hidden={true} />}
                      onClick={() => assignItem(item, id)}
                    >
                      {t(labelKey)}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <Dialog
        open={discardAllOpen}
        onClose={() => setDiscardAllOpen(false)}
        title={t('profile.unassignedDiscardAllTitle')}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDiscardAllOpen(false)}>{t('common.cancel')}</Button>
            <Button
              variant="danger"
              onClick={() => {
                onChangeProfile((p) => ({ ...p, unassignedItems: [] }));
                setDiscardAllOpen(false);
                pushToast({ title: t('profile.unassignedDiscardedToast'), tone: 'info' });
              }}
            >
              {t('profile.unassignedDiscardAllBtn', { count: items.length })}
            </Button>
          </>
        }
      >
        <p className="text-[13.5px] leading-relaxed text-[var(--ink-secondary)]">
          {t('profile.unassignedDiscardAllDesc', { count: items.length })}
        </p>
      </Dialog>
    </>
  );
}
