import * as React from 'react';
import { useNavigate } from 'react-router';
import { Languages } from 'lucide-react';
import { Button, Dialog, Select, useToast } from '@/components/ui';
import {
  LOCALE_META,
  SUPPORTED_LOCALES,
  useI18n,
  type AppLocale,
} from '@/lib/i18n';

export interface TranslateCvModalProps {
  open: boolean;
  onClose: () => void;
  cvId: string;
  currentLocale: AppLocale;
  onEnsureSaved: () => Promise<boolean>;
}

/**
 * Duplicates and translates the active CV into one of AtelierCV's 5 studio languages.
 */
export function TranslateCvModal({
  open,
  onClose,
  cvId,
  currentLocale,
  onEnsureSaved,
}: TranslateCvModalProps) {
  const navigate = useNavigate();
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [targetLocale, setTargetLocale] = React.useState<AppLocale>(() =>
    currentLocale === 'es' ? 'en' : 'es',
  );
  const [translating, setTranslating] = React.useState(false);

  React.useEffect(() => {
    if (!open) return;
    setTargetLocale((prev) =>
      prev === currentLocale
        ? (SUPPORTED_LOCALES.find((l) => l !== currentLocale) ?? 'en')
        : prev,
    );
  }, [open, currentLocale]);

  const handleTranslate = async () => {
    setTranslating(true);
    try {
      const savedOk = await onEnsureSaved();
      if (!savedOk) {
        throw new Error(t('editor.exportSaveBeforeFailed'));
      }

      const res = await fetch(`/api/cvs/${cvId}/translate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ targetLocale, duplicate: true }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        cv?: { id: string; title: string };
        error?: string;
      };
      if (!res.ok || !data.cv) {
        throw new Error(data.error || t('editor.translateFailed'));
      }

      pushToast({
        tone: 'success',
        title: t('editor.translateSuccessTitle'),
        description: t('editor.translateSuccessDesc', { title: data.cv.title }),
      });
      onClose();
      navigate(`/editor/${data.cv.id}`);
    } catch (err) {
      pushToast({
        tone: 'error',
        title: t('editor.translateFailedTitle'),
        description: err instanceof Error ? err.message : t('editor.translateFailed'),
      });
    } finally {
      setTranslating(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="sm"
      title={t('editor.translateModalTitle')}
      description={t('editor.translateModalDesc')}
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={translating}>
            {t('common.cancel')}
          </Button>
          <Button
            variant="primary"
            loading={translating}
            leftIcon={<Languages className="h-4 w-4" aria-hidden="true" />}
            onClick={() => void handleTranslate()}
          >
            {t('editor.translateSubmitButton')}
          </Button>
        </>
      }
    >
      <div className="space-y-3">
        <Select
          label={t('editor.translateTargetLabel')}
          value={targetLocale}
          onChange={(e) => setTargetLocale(e.target.value as AppLocale)}
          options={SUPPORTED_LOCALES.map((loc) => ({
            value: loc,
            label: `${LOCALE_META[loc].nativeName} (${LOCALE_META[loc].code})`,
          }))}
        />
        <p className="text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
          {t('editor.translateCopyNote')}
        </p>
      </div>
    </Dialog>
  );
}
