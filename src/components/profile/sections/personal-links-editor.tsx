import { Plus, Trash2 } from 'lucide-react';
import type { ProfileLink } from '@/types';
import { Button, Input } from '@/components/ui';
import { newItemId } from '@/components/dashboard/formatters';
import { useI18n } from '@/lib/i18n';
import { updateItemById } from './section-helpers';

export interface PersonalLinksEditorProps {
  links: ProfileLink[];
  onUpdateLinks: (links: ProfileLink[]) => void;
  onRequestRemove: (target: { id: string; label: string }) => void;
}

export function PersonalLinksEditor({
  links,
  onUpdateLinks,
  onRequestRemove,
}: PersonalLinksEditorProps) {
  const { t } = useI18n();

  const addCustomLink = () => {
    onUpdateLinks([
      ...links,
      { id: newItemId('lnk'), label: t('profile.defaultLinkLabel'), url: 'https://' },
    ]);
  };

  return (
    <div className="space-y-3 border-t border-[var(--border-hairline)] pt-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">
          {t('profile.additionalLinksTitle')}
        </h3>
        <Button
          variant="outline"
          size="sm"
          onClick={addCustomLink}
          leftIcon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('profile.addLink')}
        </Button>
      </div>
      {links.length === 0 ? (
        <p className="text-[12.5px] text-[var(--ink-muted)]">{t('profile.noLinksYet')}</p>
      ) : (
        <div className="space-y-2.5">
          {links.map((link, idx) => (
            <div key={link.id} className="flex flex-col sm:flex-row gap-2 sm:items-center">
              <Input
                aria-label={t('profile.linkLabelAria', { n: idx + 1 })}
                placeholder={t('profile.linkLabelPlaceholder')}
                value={link.label}
                onChange={(e) =>
                  onUpdateLinks(updateItemById(links, link.id, { label: e.target.value }))
                }
              />
              <Input
                aria-label={t('profile.linkUrlAria', { n: idx + 1 })}
                placeholder="https://..."
                value={link.url}
                onChange={(e) =>
                  onUpdateLinks(updateItemById(links, link.id, { url: e.target.value }))
                }
              />
              <Button
                variant="ghost"
                size="icon"
                aria-label={t('profile.removeLinkAria')}
                onClick={() =>
                  onRequestRemove({
                    id: link.id,
                    label: link.label || link.url || t('profile.thisLink'),
                  })
                }
              >
                <Trash2 className="h-4 w-4 text-[var(--semantic-danger)]" aria-hidden="true" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
