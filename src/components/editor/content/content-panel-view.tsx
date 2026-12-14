import * as React from 'react';
import { ChevronDown } from 'lucide-react';
import { Badge } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile, CVDesignConfig } from '@/types';
import { buildAccordionSections, resolveAccordionSection } from './section-config';
import { SECTION_RENDERERS } from './section-registry';
import type { AccordionSectionId, ContentPanelProps, SectionBodyProps } from './types';

export function ContentPanel({
  cvId,
  profile,
  design,
  selectedSection,
  sectionSelectNonce = 0,
  onSelectSection,
  onProfileChange,
  onDesignChange,
  onProfileAndDesignChange,
  onOpenPhotoStudio,
}: ContentPanelProps) {
  const { t } = useI18n();
  const [openSection, setOpenSection] =
    React.useState<AccordionSectionId | null>('personalDetails');
  const [interestInput, setInterestInput] = React.useState('');
  const sectionRefs = React.useRef<Record<string, HTMLDivElement | null>>({});

  React.useEffect(() => {
    if (!selectedSection) return;
    const resolved = resolveAccordionSection(selectedSection, design.customSections);
    if (resolved) {
      setOpenSection(resolved);
      window.setTimeout(() => {
        sectionRefs.current[resolved]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }, 60);
    }
  }, [selectedSection, sectionSelectNonce, design.customSections]);

  const ensureSectionInOrderAndSave = (
    sectionKey: string,
    nextProfile: CareerProfile,
  ) => {
    const needsOrder = !design.sectionOrder.includes(sectionKey);
    const needsUnhide = design.hiddenSections.includes(sectionKey);
    if (!needsOrder && !needsUnhide) {
      onProfileChange(nextProfile);
      return;
    }
    const nextDesign: CVDesignConfig = {
      ...design,
      sectionOrder: needsOrder
        ? [...design.sectionOrder, sectionKey]
        : design.sectionOrder,
      hiddenSections: design.hiddenSections.filter((k) => k !== sectionKey),
    };
    if (onProfileAndDesignChange) {
      onProfileAndDesignChange(nextProfile, nextDesign);
    } else {
      onProfileChange(nextProfile);
      onDesignChange(nextDesign);
    }
  };

  const toggleSectionVisibility = (sectionKey: string) => {
    const rawId = sectionKey.startsWith('custom:') ? sectionKey.slice(7) : null;
    const isHidden =
      design.hiddenSections.includes(sectionKey) ||
      (rawId !== null && design.hiddenSections.includes(rawId));
    const hasInOrder =
      design.sectionOrder.includes(sectionKey) ||
      (rawId !== null && design.sectionOrder.includes(rawId));
    const nextOrder =
      isHidden && !hasInOrder
        ? [...design.sectionOrder, sectionKey]
        : design.sectionOrder;
    const stripped = design.hiddenSections.filter(
      (k) => k !== sectionKey && (rawId === null || k !== rawId),
    );
    onDesignChange({
      ...design,
      sectionOrder: nextOrder,
      hiddenSections: isHidden ? stripped : [...stripped, sectionKey],
    });
  };

  const toggleSection = (id: AccordionSectionId) => {
    const next = openSection === id ? null : id;
    setOpenSection(next);
    onSelectSection(id);
  };

  const sections = buildAccordionSections(profile, design, t);
  const bodyProps: SectionBodyProps = {
    cvId,
    profile,
    design,
    onProfileChange,
    onDesignChange,
    ensureSectionInOrderAndSave,
    toggleSectionVisibility,
    onOpenPhotoStudio,
    interestInput,
    onInterestInputChange: setInterestInput,
  };

  return (
    <div className="@container space-y-2.5">
      {sections.map((sec) => {
        const isOpen = openSection === sec.id;
        const isHidden = design.hiddenSections.includes(sec.id);
        const SectionBody = SECTION_RENDERERS[sec.id];
        return (
          <div
            key={sec.id}
            ref={(el) => {
              sectionRefs.current[sec.id] = el;
            }}
            className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tile)] overflow-hidden"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() => toggleSection(sec.id)}
              className={cn(
                'w-full flex items-center justify-between gap-2 px-3.5 min-h-[46px] text-left',
                'transition-colors duration-150',
                isOpen
                  ? 'bg-[var(--bg-tray)] border-b border-[var(--border-hairline)]'
                  : 'hover:bg-[var(--bg-tray)]/70',
              )}
            >
              <span className="text-[13.5px] font-semibold text-[var(--ink-primary)] truncate">
                {sec.title}
              </span>
              <div className="flex items-center gap-2 shrink-0">
                {isHidden && <Badge tone="warning">{t('editor.sectionHiddenBadge')}</Badge>}
                {sec.count !== undefined && (
                  <Badge tone="neutral" className="tabular-nums">
                    {sec.count}
                  </Badge>
                )}
                <ChevronDown
                  className={cn(
                    'h-4 w-4 text-[var(--ink-muted)] transition-transform duration-150',
                    isOpen && 'rotate-180',
                  )}
                  aria-hidden="true"
                />
              </div>
            </button>

            {isOpen && (
              <div className="p-3.5 space-y-3.5">
                <SectionBody {...bodyProps} />
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
