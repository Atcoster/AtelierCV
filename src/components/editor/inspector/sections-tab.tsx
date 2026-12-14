import * as React from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CVDesignConfig, CVLayoutConfig, CVVisibilityConfig } from '@/types';
import { getSectionLabel } from '../types';
import {
  addCustomSectionInDesign,
  buildOrderedSectionKeys,
  deleteCustomSectionInDesign,
  duplicateCustomSectionInDesign,
  isSectionKeyHidden,
  moveSectionKeyByDelta,
  reorderSectionKeys,
  toggleSectionKeyHidden,
} from './section-order-helpers';
import {
  resolveSectionColumn,
  toggleSectionColumnPlacement,
} from './section-placement-helpers';
import { SectionOrderItem } from './section-order-item';
import { SectionsHeaderPartsCard } from './sections-header-parts-card';

export interface SectionsTabProps {
  design: CVDesignConfig;
  visibility: CVVisibilityConfig;
  onChange: (next: CVDesignConfig) => void;
  onUpdateLayout: (patch: Partial<CVLayoutConfig>) => void;
  onUpdateVisibility: (patch: Partial<CVVisibilityConfig>) => void;
}

/**
 * Sections inspector tab for header parts, section order, column placement, manual page breaks, and custom sections.
 */
export function SectionsTab({
  design,
  visibility,
  onChange,
  onUpdateLayout,
  onUpdateVisibility,
}: SectionsTabProps) {
  const { locale, t } = useI18n();
  const [draggedSection, setDraggedSection] = React.useState<string | null>(null);
  const orderedSections = React.useMemo(() => buildOrderedSectionKeys(design), [design]);

  const handleMove = (index: number, delta: number) => {
    const nextOrder = moveSectionKeyByDelta(orderedSections, index, delta);
    if (nextOrder) onChange({ ...design, sectionOrder: nextOrder });
  };

  const handleDrop = (targetKey: string) => {
    if (draggedSection) {
      const nextOrder = reorderSectionKeys(orderedSections, draggedSection, targetKey);
      if (nextOrder) onChange({ ...design, sectionOrder: nextOrder });
    }
    setDraggedSection(null);
  };

  return (
    <div className="space-y-4">
      <SectionsHeaderPartsCard
        visibility={visibility}
        onUpdateVisibility={onUpdateVisibility}
      />

      <div>
        <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">
          {t('editor.sectionsOrderTitle')}
        </h3>
        <p className="text-[12px] text-[var(--ink-secondary)]">
          {t('editor.sectionsOrderSubtitle')}
        </p>
      </div>

      <ul className="space-y-2">
        {orderedSections.map((key, idx) => {
          const customSec = design.customSections.find(
            (s) => s.id === key || `custom:${s.id}` === key,
          );
          const hasManualBreak = design.layout.manualBreakBeforeSections.includes(key);
          return (
            <SectionOrderItem
              key={key}
              sectionKey={key}
              sectionLabel={getSectionLabel(key, design, locale)}
              index={idx}
              totalCount={orderedSections.length}
              isHidden={isSectionKeyHidden(design, key)}
              isDragged={draggedSection === key}
              isManualPageBreaks={design.layout.pageBreaks === 'manual'}
              hasManualBreak={hasManualBreak}
              columnPlacement={
                design.layout.columns === 2
                  ? resolveSectionColumn(key, design, orderedSections)
                  : undefined
              }
              customSection={customSec}
              onDragStart={() => setDraggedSection(key)}
              onDrop={() => handleDrop(key)}
              onToggleVisibility={() =>
                onChange({
                  ...design,
                  hiddenSections: toggleSectionKeyHidden(design, key),
                })
              }
              onMove={(delta) => handleMove(idx, delta)}
              onToggleColumn={() =>
                onChange(toggleSectionColumnPlacement(design, key, orderedSections))
              }
              onToggleManualBreak={() => {
                const nextBreaks = hasManualBreak
                  ? design.layout.manualBreakBeforeSections.filter((b) => b !== key)
                  : [...design.layout.manualBreakBeforeSections, key];
                onUpdateLayout({ manualBreakBeforeSections: nextBreaks });
              }}
              onDuplicateCustom={(sec) =>
                onChange(
                  duplicateCustomSectionInDesign(
                    design,
                    orderedSections,
                    sec,
                    t('editor.sectionCopyTitle', { title: sec.title }),
                  ),
                )
              }
              onDeleteCustom={(id) =>
                onChange(deleteCustomSectionInDesign(design, orderedSections, id))
              }
            />
          );
        })}
      </ul>

      <Button
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() =>
          onChange(
            addCustomSectionInDesign(
              design,
              orderedSections,
              t('editor.defaultCustomSectionName'),
              t('editor.defaultHighlightTitle'),
              t('editor.defaultHighlightSubheading'),
            ),
          )
        }
        leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
      >
        {t('editor.addCustomSection')}
      </Button>
    </div>
  );
}
