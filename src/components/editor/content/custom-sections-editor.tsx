import { Plus } from 'lucide-react';
import { Button, Input, Textarea } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { createClientId } from '../types/sections';
import { removeById, updateById, updateItemById } from './list-helpers';
import { ListItemCardHeader, SectionVisibilityButton } from './shared-parts';
import type { SectionBodyProps } from './types';

export function CustomSectionsEditor({
  design,
  onDesignChange,
  toggleSectionVisibility,
}: SectionBodyProps) {
  const { t } = useI18n();

  return (
    <div className="space-y-3">
      {design.customSections.length === 0 ? (
        <p className="text-[12.5px] text-[var(--ink-muted)]">
          {t('editor.customSectionsEmpty')}
        </p>
      ) : (
        design.customSections.map((cSec) => {
          const isHidden =
            design.hiddenSections.includes(`custom:${cSec.id}`) ||
            design.hiddenSections.includes(cSec.id);

          return (
            <div
              key={cSec.id}
              className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3 space-y-2.5"
            >
              <ListItemCardHeader
                titleNode={
                  <Input
                    label={t('editor.fieldSectionTitle')}
                    value={cSec.title}
                    onChange={(e) =>
                      onDesignChange({
                        ...design,
                        customSections: updateById(design.customSections, cSec.id, {
                          title: e.target.value,
                        }),
                      })
                    }
                  />
                }
                extraActions={
                  <SectionVisibilityButton
                    surface="tile"
                    isHidden={isHidden}
                    onToggle={() => toggleSectionVisibility(`custom:${cSec.id}`)}
                  />
                }
                onRemove={() =>
                  onDesignChange({
                    ...design,
                    customSections: removeById(design.customSections, cSec.id),
                    sectionOrder: design.sectionOrder.filter(
                      (k) => k !== cSec.id && k !== `custom:${cSec.id}`,
                    ),
                    hiddenSections: design.hiddenSections.filter(
                      (k) => k !== cSec.id && k !== `custom:${cSec.id}`,
                    ),
                  })
                }
                removeLabel={t('editor.deleteCustomSection')}
              />

              {cSec.items.map((item) => (
                <div
                  key={item.id}
                  className="space-y-2 border-t border-[var(--border-hairline)] pt-2"
                >
                  <Input
                    label={t('editor.fieldItemHeading')}
                    value={item.heading}
                    onChange={(e) =>
                      onDesignChange({
                        ...design,
                        customSections: updateItemById(design.customSections, cSec.id, (s) => ({
                          ...s,
                          items: updateById(s.items, item.id, { heading: e.target.value }),
                        })),
                      })
                    }
                  />
                  <Textarea
                    label={t('editor.fieldDescription')}
                    rows={2}
                    value={item.description}
                    onChange={(e) =>
                      onDesignChange({
                        ...design,
                        customSections: updateItemById(design.customSections, cSec.id, (s) => ({
                          ...s,
                          items: updateById(s.items, item.id, { description: e.target.value }),
                        })),
                      })
                    }
                  />
                </div>
              ))}

              <Button
                variant="ghost"
                size="sm"
                onClick={() =>
                  onDesignChange({
                    ...design,
                    customSections: updateItemById(design.customSections, cSec.id, (s) => ({
                      ...s,
                      items: [
                        ...s.items,
                        {
                          id: createClientId(),
                          heading: t('editor.defaultNewEntry'),
                          subheading: '',
                          dateRange: '',
                          description: '',
                          bullets: [],
                        },
                      ],
                    })),
                  })
                }
                leftIcon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {t('profile.addEntry')}
              </Button>
            </div>
          );
        })
      )}

      <Button
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() => {
          const id = `custom-${createClientId().slice(0, 8)}`;
          onDesignChange({
            ...design,
            customSections: [
              ...design.customSections,
              {
                id,
                title: t('editor.defaultCustomSectionTitle'),
                placement: 'main',
                items: [
                  {
                    id: createClientId(),
                    heading: '',
                    subheading: '',
                    dateRange: '',
                    description: '',
                    bullets: [],
                  },
                ],
              },
            ],
            sectionOrder: [...design.sectionOrder, `custom:${id}`],
          });
        }}
        leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
      >
        {t('editor.addCustomSection')}
      </Button>
    </div>
  );
}
