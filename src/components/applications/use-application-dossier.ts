import * as React from 'react';
import type { ApplicationPipelineColumn, JobApplication } from '@/types';
import { useToast } from '@/components/ui';
import { isTopModalLayer, registerModalLayer, trapFocusOnTab } from '@/components/ui/focus-trap';
import { useI18n } from '@/lib/i18n';
import { extractVacancyUrlRequest, saveApplicationDossierRequest } from './dossier-api';
import {
  applyExtractedVacancyToDraft, buildDossierDraftFromApp, EMPTY_DOSSIER_DRAFT,
  isDossierDraftEqual, isSafeHttpUrl, validateDossierDraft,
  type ApplicationDossierDraft, type DossierFormErrors,
} from './dossier-helpers';

export type { DossierFormErrors } from './dossier-helpers';

interface UseApplicationDossierOptions {
  open: boolean;
  application: JobApplication | null;
  initialDraft?: Partial<ApplicationDossierDraft>;
  initialPartialNotice: boolean;
  columns: ApplicationPipelineColumn[];
  onClose: () => void;
  onSaved: (saved: JobApplication, isNew: boolean) => void;
}

export function useApplicationDossier({
  open, application, initialDraft, initialPartialNotice, columns, onClose, onSaved,
}: UseApplicationDossierOptions) {
  const { locale, t } = useI18n();
  const { pushToast } = useToast();
  const panelRef = React.useRef<HTMLDivElement>(null);
  const initialFormRef = React.useRef<ApplicationDossierDraft>(EMPTY_DOSSIER_DRAFT);
  const [form, setForm] = React.useState<ApplicationDossierDraft>(EMPTY_DOSSIER_DRAFT);
  const [formErrors, setFormErrors] = React.useState<DossierFormErrors>({});
  const [saving, setSaving] = React.useState(false);
  const [extracting, setExtracting] = React.useState(false);
  const [partialNotice, setPartialNotice] = React.useState(false);
  const [discardConfirmOpen, setDiscardConfirmOpen] = React.useState(false);
  const busy = saving || extracting;
  const isDirty = React.useMemo(() => !isDossierDraftEqual(form, initialFormRef.current), [form]);

  const requestClose = React.useCallback(() => {
    if (busy) return;
    if (isDirty) setDiscardConfirmOpen(true);
    else onClose();
  }, [busy, isDirty, onClose]);

  const requestCloseRef = React.useRef(requestClose);
  requestCloseRef.current = requestClose;

  React.useEffect(() => {
    if (!open) { setDiscardConfirmOpen(false); return; }
    const seed = application
      ? buildDossierDraftFromApp(application)
      : { ...EMPTY_DOSSIER_DRAFT, status: columns[0]?.id ?? 'saved', ...initialDraft };
    initialFormRef.current = seed;
    setForm(seed);
    setPartialNotice(application ? false : initialPartialNotice);
    setFormErrors({});
    setDiscardConfirmOpen(false);
  }, [open, application, initialDraft, initialPartialNotice, columns]);

  React.useEffect(() => {
    if (!open) return;
    const layerId = Symbol('dossier-drawer');
    const unregisterLayer = registerModalLayer(layerId);
    const prevFocused = document.activeElement as HTMLElement | null;
    panelRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (!isTopModalLayer(layerId)) return;
      if (event.key === 'Escape') { event.preventDefault(); requestCloseRef.current(); return; }
      trapFocusOnTab(panelRef.current, event);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => { unregisterLayer(); window.removeEventListener('keydown', handleKeyDown); prevFocused?.focus?.(); };
  }, [open]);

  const handleExtractFromUrl = async () => {
    const rawUrl = form.jobUrl.trim();
    if (!isSafeHttpUrl(rawUrl)) { setFormErrors((prev) => ({ ...prev, jobUrl: t('applications.urlRequiredErr') })); return; }
    setFormErrors((prev) => ({ ...prev, jobUrl: undefined }));
    setExtracting(true);
    setPartialNotice(false);
    try {
      const data = await extractVacancyUrlRequest(rawUrl, locale, t);
      if (data.extracted) setForm((prev) => applyExtractedVacancyToDraft(prev, data.extracted!));
      if (data.partial) {
        setPartialNotice(true);
        pushToast({ title: t('applications.extractPartialTitle'), description: t('applications.extractPartialNotice'), tone: 'warning' });
      } else {
        pushToast({ title: t('applications.extractSuccessTitle'), description: t('applications.extractSuccessDesc'), tone: 'success' });
      }
    } catch (err) {
      pushToast({ title: t('applications.extractFailedTitle'), description: err instanceof Error ? err.message : t('applications.extractFailedFallback'), tone: 'error' });
    } finally {
      setExtracting(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const errs = validateDossierDraft(form, t);
    setFormErrors(errs);
    if (Object.keys(errs).length > 0 || busy) return;
    setSaving(true);
    try {
      const savedApp = await saveApplicationDossierRequest(application, form, columns, t);
      onSaved(savedApp, !application);
      onClose();
      pushToast({
        title: application ? t('applications.updatedToastTitle') : t('applications.addedToastTitle'),
        description: t('applications.roleAtCompany', { role: savedApp.roleTitle, company: savedApp.companyName }),
        tone: 'success',
      });
    } catch (err) {
      pushToast({ title: t('applications.saveFailedTitle'), description: err instanceof Error ? err.message : t('applications.saveErrorFallback'), tone: 'error' });
    } finally {
      setSaving(false);
    }
  };

  return {
    panelRef, form, setForm, formErrors, setFormErrors, saving, extracting, partialNotice,
    busy, isDirty, discardConfirmOpen, requestClose,
    confirmDiscard: () => { setDiscardConfirmOpen(false); onClose(); },
    cancelDiscard: () => setDiscardConfirmOpen(false),
    handleExtractFromUrl, handleSubmit,
  };
}
