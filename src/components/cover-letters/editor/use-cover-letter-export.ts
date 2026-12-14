import * as React from 'react';
import type { CoverLetter } from '@/types';
import { useToast } from '@/components/ui';
import { triggerExportDownload } from '@/components/dashboard/formatters';
import { useI18n } from '@/lib/i18n';

interface UseCoverLetterExportOptions {
  letter: CoverLetter | null;
  dirty: boolean;
  persistLetter: (target: CoverLetter, showToast?: boolean) => Promise<void>;
}

/**
 * Handles saving pending changes and downloading PDF, DOCX, or TXT exports.
 */
export function useCoverLetterExport({
  letter,
  dirty,
  persistLetter,
}: UseCoverLetterExportOptions) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [exportingFormat, setExportingFormat] = React.useState<string | null>(null);

  const handleExport = async (format: 'pdf' | 'docx' | 'txt') => {
    if (!letter || exportingFormat) return;
    setExportingFormat(format);
    const formatUpper = format.toUpperCase();
    try {
      if (dirty) {
        await persistLetter(letter, false);
      }
      const safeName =
        letter.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48) || 'cover-letter';
      await triggerExportDownload(
        `/api/cover-letters/${letter.id}/export?format=${format}`,
        `${safeName}.${format}`,
        { method: 'POST' },
      );
      pushToast({
        title: t('coverLetters.exportSuccessTitle', { format: formatUpper }),
        description: t('coverLetters.exportSuccessDesc', { title: letter.title }),
        tone: 'success',
      });
    } catch (err) {
      pushToast({
        title: t('coverLetters.exportFailedTitle'),
        description:
          err instanceof Error
            ? err.message
            : t('coverLetters.exportFailedDesc', { format: formatUpper }),
        tone: 'error',
      });
    } finally {
      setExportingFormat(null);
    }
  };

  return { exportingFormat, handleExport };
}
