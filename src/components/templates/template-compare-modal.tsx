import type { CareerProfile, TemplateMetadata } from '@/types';
import { Button, Dialog } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { TemplateCompareColumn } from './template-compare-column';
import { getTemplateGalleryCopy } from './template-i18n';

export interface TemplateCompareModalProps {
  templates: TemplateMetadata[];
  open: boolean;
  onClose: () => void;
  previewProfile: CareerProfile;
  onRemoveFromCompare: (templateId: string) => void;
  onUseTemplate: (template: TemplateMetadata) => void;
}

export function TemplateCompareModal({
  templates,
  open,
  onClose,
  previewProfile,
  onRemoveFromCompare,
  onUseTemplate,
}: TemplateCompareModalProps) {
  const { locale, t } = useI18n();
  const copy = getTemplateGalleryCopy(locale);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={copy.compareModalTitle}
      description={copy.compareModalDesc}
      size="xl"
      footer={
        <Button variant="outline" onClick={onClose}>
          {t('common.close')}
        </Button>
      }
    >
      {templates.length === 0 ? (
        <p className="py-8 text-center text-[14px] text-[var(--ink-secondary)]">
          {copy.compareEmpty}
        </p>
      ) : (
        <div className={cnGrid(templates.length)}>
          {templates.map((tpl) => (
            <TemplateCompareColumn
              key={tpl.id}
              template={tpl}
              previewProfile={previewProfile}
              onRemoveFromCompare={onRemoveFromCompare}
              onUseTemplate={onUseTemplate}
            />
          ))}
        </div>
      )}
    </Dialog>
  );
}

function cnGrid(count: number): string {
  if (count === 1) return 'grid grid-cols-1 max-w-md mx-auto gap-4';
  if (count === 2) return 'grid grid-cols-1 md:grid-cols-2 gap-4';
  return 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4';
}
