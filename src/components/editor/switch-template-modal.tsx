import * as React from 'react';
import { Check, Search, Sparkles } from 'lucide-react';
import { CVDocumentRenderer } from '@/components/cv-renderer';
import { filterBuiltInTemplates } from '@/components/templates/gallery-filters';
import { CATEGORY_MESSAGE_KEY, getLocalizedJobRole, getLocalizedTemplateTagline } from '@/components/templates/template-i18n';
import { Badge, Button, Dialog, EmptyState, Input, Select } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { applyTemplateToDesign, JOB_ROLE_FILTERS, TEMPLATE_CATEGORIES, TEMPLATES, type TemplateCategory } from '@/lib/templates';
import type { CareerProfile, CustomCVTemplate, CVDesignConfig } from '@/types';

export interface SwitchTemplateModalProps {
  open: boolean;
  onClose: () => void;
  profile: CareerProfile;
  currentDesign: CVDesignConfig;
  onSelectTemplate: (templateId: string, nextDesign: CVDesignConfig) => void;
}

export function SwitchTemplateModal({ open, onClose, profile, currentDesign, onSelectTemplate }: SwitchTemplateModalProps) {
  const { locale, t } = useI18n();
  const [search, setSearch] = React.useState('');
  const deferredSearch = React.useDeferredValue(search);
  const [category, setCategory] = React.useState<'all' | TemplateCategory>('all');
  const [jobRole, setJobRole] = React.useState('all');
  const [customTemplates, setCustomTemplates] = React.useState<CustomCVTemplate[]>([]);

  React.useEffect(() => {
    if (!open) return;
    let cancelled = false;
    void fetch('/api/templates/custom', { credentials: 'same-origin' })
      .then((res) => (res.ok ? (res.json() as Promise<{ templates?: CustomCVTemplate[] }>) : { templates: [] }))
      .then((data) => { if (!cancelled && Array.isArray(data.templates)) setCustomTemplates(data.templates); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [open]);

  const jobRoleOptions = React.useMemo(() => {
    const roles = new Set<string>(JOB_ROLE_FILTERS);
    for (const tpl of TEMPLATES) for (const role of tpl.jobRoles ?? []) roles.add(role);
    return [{ value: 'all', label: t('editor.switchAllJobRoles') }, ...Array.from(roles).map((role) => ({ value: role, label: getLocalizedJobRole(role, locale) }))];
  }, [locale, t]);

  const cardItems = React.useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    const docLocale = currentDesign.documentLocale ?? locale;
    const matchedCustom = jobRole !== 'all' ? [] : customTemplates
      .filter((c) => (!q || c.name.toLowerCase().includes(q) || (c.description || '').toLowerCase().includes(q)) && (category === 'all' || category === c.category))
      .map((c) => ({
        id: `custom:${c.id}`,
        selectId: c.designConfig.templateId || 'editorial-classic',
        name: c.name,
        tagline: c.description || t('editor.switchCustomDesc'),
        badgeLabel: t('editor.switchCustomBadge'),
        isCustom: true,
        isCurrent: false,
        previewDesign: {
          ...c.designConfig,
          paperSize: currentDesign.paperSize,
          customSections: currentDesign.customSections,
          sectionOrder: currentDesign.sectionOrder,
          hiddenSections: currentDesign.hiddenSections,
          sectionPlacementOverrides: currentDesign.sectionPlacementOverrides,
          documentLocale: docLocale,
        },
      }));
    const builtIn = filterBuiltInTemplates({
      category, jobRole, visualStyle: 'all', searchQuery: deferredSearch, atsHighestOnly: false, favoritesOnly: false, photoFriendlyOnly: false, favoriteIds: [], locale,
    }).map((tpl) => ({
      id: tpl.id,
      selectId: tpl.id,
      name: tpl.name,
      tagline: getLocalizedTemplateTagline(tpl, locale),
      badgeLabel: t(CATEGORY_MESSAGE_KEY[tpl.category as TemplateCategory] ?? 'templates.categoryAll'),
      isCustom: false,
      isCurrent: tpl.id === currentDesign.templateId,
      previewDesign: { ...applyTemplateToDesign(tpl.id, currentDesign), documentLocale: docLocale },
    }));
    return [...matchedCustom, ...builtIn];
  }, [category, currentDesign, customTemplates, deferredSearch, jobRole, locale, t]);

  return (
    <Dialog open={open} onClose={onClose} size="xl" title={t('editor.switchModalTitle')} description={t('editor.switchModalDesc')} footer={<Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button>}>
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-[1fr_180px_200px] gap-3">
          <Input aria-label={t('editor.switchSearchAria')} placeholder={t('editor.switchSearchPlaceholder')} leftAddon={<Search className="h-4 w-4" aria-hidden="true" />} value={search} onChange={(e) => setSearch(e.target.value)} />
          <Select aria-label={t('editor.switchCategoryAria')} value={category} onChange={(e) => setCategory(e.target.value as 'all' | TemplateCategory)} options={TEMPLATE_CATEGORIES.map((c) => ({ value: c.id, label: t(CATEGORY_MESSAGE_KEY[c.id as 'all' | TemplateCategory] ?? 'templates.categoryAll') }))} />
          <Select aria-label={t('editor.switchRoleAria')} value={jobRole} onChange={(e) => setJobRole(e.target.value)} options={jobRoleOptions} />
        </div>

        {cardItems.length === 0 ? (
          <EmptyState icon={<Search className="h-5 w-5" aria-hidden="true" />} title={t('editor.switchEmptyTitle')} description={t('editor.switchEmptyDesc')} action={<Button variant="outline" size="sm" onClick={() => { setSearch(''); setCategory('all'); setJobRole('all'); }}>{t('editor.switchResetFilters')}</Button>} />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-h-[56dvh] overflow-y-auto pr-1">
            {cardItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => { onSelectTemplate(item.selectId, item.previewDesign); onClose(); }}
                className={cn(
                  'flex flex-col overflow-hidden rounded-xl border text-left transition-colors duration-150',
                  item.isCurrent ? 'border-[var(--accent)] bg-[var(--accent-tint)]/30 ring-2 ring-[var(--accent)]/25' : 'border-[var(--border-hairline)] bg-[var(--bg-tray)] hover:border-[var(--border-strong)]',
                )}
              >
                <div className="w-full aspect-[210/297] overflow-hidden border-b border-[var(--border-hairline)] bg-[var(--bg-desk)] p-2.5 flex items-start justify-center">
                  <div inert className="pointer-events-none select-none shadow-sm">
                    <CVDocumentRenderer profile={profile} design={item.previewDesign} scale={0.28} asPreview clipToSinglePage />
                  </div>
                </div>
                <div className="p-3 space-y-1 w-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate text-[13.5px] font-semibold text-[var(--ink-primary)]">{item.name}</span>
                    {item.isCurrent ? (
                      <Badge tone="accent"><Check className="h-3 w-3" aria-hidden="true" />{t('editor.switchActiveBadge')}</Badge>
                    ) : (
                      <Badge tone={item.isCustom ? 'accent' : 'neutral'}>{item.isCustom && <Sparkles className="h-3 w-3" aria-hidden="true" />}{item.badgeLabel}</Badge>
                    )}
                  </div>
                  <p className="text-[12px] text-[var(--ink-secondary)] line-clamp-2">{item.tagline}</p>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </Dialog>
  );
}
