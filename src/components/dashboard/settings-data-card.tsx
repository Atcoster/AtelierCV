import * as React from 'react';
import { useNavigate } from 'react-router';
import { Database, Download, KeyRound, Lock, RotateCcw, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';
import { useI18n } from '@/lib/i18n';
import { Button, Card, Dialog, Input, useToast } from '@/components/ui';
import { triggerExportDownload } from './formatters';

export function SettingsPrivacyAndDataSection() {
  const navigate = useNavigate();
  const { setUser, refreshUser, authMode } = useAuth();
  const isLocalMode = authMode === 'local';
  const { t } = useI18n();
  const { pushToast } = useToast();

  const [exporting, setExporting] = React.useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = React.useState('');
  const [deleting, setDeleting] = React.useState(false);

  const handleExportAll = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await triggerExportDownload('/api/settings/export-all', 'ateliercv-workspace-export.json');
      pushToast({ title: t('settings.workspaceExportedTitle'), description: t('settings.workspaceExportedDesc'), tone: 'success' });
    } catch (err) {
      pushToast({ title: t('settings.exportFailedTitle'), description: err instanceof Error ? err.message : t('settings.exportFailedFallback'), tone: 'error' });
    } finally {
      setExporting(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleting || deleteConfirmText.trim() !== 'DELETE') return;
    setDeleting(true);
    try {
      const res = await fetch('/api/account', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirmation: 'DELETE' }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) throw new Error(data.error || t('settings.deleteAccountErrorFallback'));
      pushToast({
        title: isLocalMode ? t('settings.workspaceResetTitle') : t('settings.accountDeletedTitle'),
        description: isLocalMode ? t('settings.workspaceResetDesc') : t('settings.accountDeletedDesc'),
        tone: 'success',
      });
      setDeleteDialogOpen(false);
      setDeleteConfirmText('');
      if (isLocalMode) {
        await refreshUser();
        navigate('/dashboard');
      } else {
        setUser(null);
        navigate('/');
      }
    } catch (err) {
      pushToast({ title: t('settings.deleteAccountErrorTitle'), description: err instanceof Error ? err.message : t('settings.deleteAccountErrorFallback'), tone: 'error' });
    } finally {
      setDeleting(false);
    }
  };

  const dangerTitle = isLocalMode ? t('settings.resetWorkspace') : t('settings.deleteAccount');
  const dangerDescription = isLocalMode ? t('settings.resetWorkspaceDesc') : t('settings.deleteAccountDesc');
  const confirmTitle = isLocalMode ? t('settings.resetConfirmTitle') : t('settings.deleteConfirmTitle');
  const confirmDescription = isLocalMode ? t('settings.resetConfirmDesc') : t('settings.deleteConfirmDesc');
  const confirmButtonLabel = isLocalMode ? t('settings.resetConfirmBtn') : t('settings.deleteForever');

  return (
    <>
      <Card surface="tray" padding="md" className="space-y-3">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--accent-tint)] text-[var(--accent-fg)]">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="font-display text-[17px] font-semibold text-[var(--ink-primary)]">{t('settings.privacyHandlingTitle')}</h2>
            <p className="mt-0.5 text-[13px] leading-relaxed text-[var(--ink-secondary)]">{t('settings.privacyHandlingBody')}</p>
          </div>
        </div>

        <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[12.5px] text-[var(--ink-secondary)]">
          <li className="flex items-start gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-2.5">
            <Database className="h-4 w-4 shrink-0 text-[var(--accent-fg)] mt-0.5" aria-hidden="true" />
            <span><strong className="text-[var(--ink-primary)]">{t('settings.privacyCardLocalTitle')}</strong> {t('settings.privacyCardLocalBody')}</span>
          </li>
          <li className="flex items-start gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-2.5">
            <KeyRound className="h-4 w-4 shrink-0 text-[var(--accent-fg)] mt-0.5" aria-hidden="true" />
            <span><strong className="text-[var(--ink-primary)]">{t('settings.privacyCardKeysTitle')}</strong> {t('settings.privacyCardKeysBody')}</span>
          </li>
          <li className="flex items-start gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-2.5">
            <Lock className="h-4 w-4 shrink-0 text-[var(--accent-fg)] mt-0.5" aria-hidden="true" />
            <span><strong className="text-[var(--ink-primary)]">{t('settings.privacyCardPrintTitle')}</strong> {t('settings.privacyCardPrintBody')}</span>
          </li>
        </ul>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <Card surface="tile" padding="md" className="flex flex-col justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-semibold text-[var(--ink-primary)]">{t('settings.exportAllJson')}</h2>
            <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">{t('settings.exportAllDesc')}</p>
          </div>
          <div>
            <Button variant="outline" className="w-full sm:w-auto whitespace-normal text-center" loading={exporting} onClick={handleExportAll} leftIcon={<Download className="h-4 w-4" aria-hidden="true" />}>
              {t('settings.exportAllJson')}
            </Button>
          </div>
        </Card>

        <Card surface="tile" padding="md" className="flex flex-col justify-between gap-3 border-[var(--semantic-danger)]/35">
          <div>
            <h2 className="text-[16px] font-semibold text-[var(--semantic-danger)]">{dangerTitle}</h2>
            <p className="mt-1 text-[13px] text-[var(--ink-secondary)]">{dangerDescription}</p>
          </div>
          <div>
            <Button
              variant="danger"
              className="w-full sm:w-auto whitespace-normal text-center"
              onClick={() => { setDeleteConfirmText(''); setDeleteDialogOpen(true); }}
              leftIcon={
                isLocalMode
                  ? <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  : <Trash2 className="h-4 w-4" aria-hidden="true" />
              }
            >
              {dangerTitle}
            </Button>
          </div>
        </Card>
      </div>

      <Dialog
        open={deleteDialogOpen}
        onClose={() => !deleting && setDeleteDialogOpen(false)}
        title={confirmTitle}
        description={confirmDescription}
        size="sm"
        closeDisabled={deleting}
        footer={
          <>
            <Button variant="outline" disabled={deleting} onClick={() => setDeleteDialogOpen(false)}>{t('common.cancel')}</Button>
            <Button variant="danger" loading={deleting} disabled={deleteConfirmText.trim() !== 'DELETE'} onClick={handleDeleteAccount}>
              {deleting ? t('common.deleting') : confirmButtonLabel}
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <p className="text-[13.5px] text-[var(--ink-secondary)]">{t('settings.deleteConfirmPrompt')}</p>
          <Input label={t('settings.confirmationLabel')} placeholder={t('settings.typeDeletePlaceholder')} value={deleteConfirmText} onChange={(e) => setDeleteConfirmText(e.target.value)} autoFocus />
        </div>
      </Dialog>
    </>
  );
}
