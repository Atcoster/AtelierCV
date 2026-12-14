import * as React from 'react';
import type { CoverLetter, CustomCoverLetterTemplate } from '@/types';
import { useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

interface UseCoverLettersDeletionsOptions {
  setLetters: React.Dispatch<React.SetStateAction<CoverLetter[]>>;
  setCustomTemplates: React.Dispatch<React.SetStateAction<CustomCoverLetterTemplate[]>>;
  selectedTemplateId: string;
  onResetSelectedTemplateId: () => void;
}

/**
 * Manages delete confirmation state and API calls for cover letters and custom templates.
 */
export function useCoverLettersDeletions({
  setLetters,
  setCustomTemplates,
  selectedTemplateId,
  onResetSelectedTemplateId,
}: UseCoverLettersDeletionsOptions) {
  const { t } = useI18n();
  const { pushToast } = useToast();

  const [deleteTarget, setDeleteTarget] = React.useState<CoverLetter | null>(null);
  const [deleting, setDeleting] = React.useState(false);
  const [deleteTemplateTarget, setDeleteTemplateTarget] =
    React.useState<CustomCoverLetterTemplate | null>(null);
  const [deletingTemplate, setDeletingTemplate] = React.useState(false);

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/cover-letters/${deleteTarget.id}`, { method: 'DELETE' });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || t('coverLetters.deleteFailedDesc'));
      }
      setLetters((prev) => prev.filter((l) => l.id !== deleteTarget.id));
      pushToast({
        title: t('coverLetters.deleteToastTitle'),
        description: t('coverLetters.deleteToastDesc', { title: deleteTarget.title }),
        tone: 'success',
      });
      setDeleteTarget(null);
    } catch (err) {
      pushToast({
        title: t('coverLetters.deleteFailedTitle'),
        description: err instanceof Error ? err.message : t('coverLetters.deleteFailedDesc'),
        tone: 'error',
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleConfirmDeleteTemplate = async () => {
    if (!deleteTemplateTarget || deletingTemplate) return;
    setDeletingTemplate(true);
    try {
      const res = await fetch(`/api/cover-letters/templates/${deleteTemplateTarget.id}`, {
        method: 'DELETE',
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(err.error || t('coverLetters.deleteTemplateFailedDesc'));
      }
      setCustomTemplates((prev) => prev.filter((tpl) => tpl.id !== deleteTemplateTarget.id));
      if (selectedTemplateId === deleteTemplateTarget.id) {
        onResetSelectedTemplateId();
      }
      pushToast({
        title: t('coverLetters.deleteTemplateToastTitle'),
        description: t('coverLetters.deleteTemplateToastDesc', {
          name: deleteTemplateTarget.name,
        }),
        tone: 'success',
      });
      setDeleteTemplateTarget(null);
    } catch (err) {
      pushToast({
        title: t('coverLetters.deleteFailedTitle'),
        description:
          err instanceof Error ? err.message : t('coverLetters.deleteTemplateFailedDesc'),
        tone: 'error',
      });
    } finally {
      setDeletingTemplate(false);
    }
  };

  return {
    deleteTarget,
    setDeleteTarget,
    deleting,
    handleConfirmDelete,
    deleteTemplateTarget,
    setDeleteTemplateTarget,
    deletingTemplate,
    handleConfirmDeleteTemplate,
  };
}
