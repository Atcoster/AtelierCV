import * as React from 'react';
import { useParams } from 'react-router';
import type { CareerProfile, CVDesignConfig } from '@/types';
import { usePageTitle } from '@/contexts/auth-context';
import { useI18n, type AppLocale } from '@/lib/i18n';
import { ensureCvFontsLoaded } from '@/lib/fonts';
import { CVDocumentRenderer } from '@/components/cv-renderer';
import { ErrorFallback } from './error-boundary';
import { NotFoundPage } from './not-found-page';
import { buildPrintPageCss, usePrintReady } from './print-shared';

interface PrintTemplatePreviewPayload {
  designConfig: CVDesignConfig;
  profile: CareerProfile;
  locale: AppLocale;
  error?: string;
}

/**
 * Standalone ephemeral calibration route (`/print/template-preview/:token`) rendering
 * strictly synthetic `SAMPLE_DEMO_PROFILE` data for Playwright visual polish.
 */
export function PrintTemplatePreviewPage() {
  const { token } = useParams<{ token: string }>();
  const { t } = useI18n();

  const [payload, setPayload] = React.useState<PrintTemplatePreviewPayload | null>(null);
  const [status, setStatus] = React.useState<'loading' | 'ready' | 'not-found' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = React.useState('');
  const [fontsReady, setFontsReady] = React.useState(false);

  usePageTitle('templates.title');

  const fetchPreview = React.useCallback(async (signal?: AbortSignal) => {
    if (!token) { setStatus('not-found'); return; }
    setStatus('loading');
    setErrorMsg('');
    try {
      const res = await fetch(`/api/print/template-preview/${encodeURIComponent(token)}`, {
        method: 'GET',
        cache: 'no-store',
        signal,
      });
      if (res.status === 404) { setStatus('not-found'); return; }
      const data = (await res.json().catch(() => ({}))) as Partial<PrintTemplatePreviewPayload>;
      if (!res.ok || !data.designConfig || !data.profile) {
        setErrorMsg(data.error || t('errors.loadFailed'));
        setStatus('error');
        return;
      }
      setPayload({ designConfig: data.designConfig, profile: data.profile, locale: data.locale ?? 'en' });
      setStatus('ready');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setErrorMsg(t('errors.network'));
      setStatus('error');
    }
  }, [token, t]);

  React.useEffect(() => {
    const controller = new AbortController();
    void fetchPreview(controller.signal);
    return () => controller.abort();
  }, [fetchPreview]);

  React.useEffect(() => {
    if (!payload?.designConfig) {
      setFontsReady(false);
      return;
    }
    let cancelled = false;
    void ensureCvFontsLoaded([
      payload.designConfig.typography.headingFont,
      payload.designConfig.typography.bodyFont,
    ]).then(() => {
      if (!cancelled) setFontsReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [payload]);

  const printReady = usePrintReady(
    status === 'ready' && Boolean(payload?.designConfig) && fontsReady,
    payload?.designConfig.paperSize.heightMm || 297,
  );

  if (status === 'not-found') {
    return <NotFoundPage />;
  }

  if (status === 'error') {
    return (
      <ErrorFallback
        error={new Error(errorMsg || t('errors.loadFailed'))}
        onReset={() => void fetchPreview()}
      />
    );
  }

  if (status === 'loading' || !payload) {
    return <main className="min-h-screen bg-white m-0 p-0" aria-busy="true" />;
  }

  const widthMm = payload.designConfig.paperSize.widthMm || 210;
  const heightMm = payload.designConfig.paperSize.heightMm || 297;

  return (
    <main
      data-print-ready={printReady ? 'true' : undefined}
      className="bg-white m-0 p-0"
    >
      <style>{buildPrintPageCss(widthMm, heightMm)}</style>
      <CVDocumentRenderer
        profile={payload.profile}
        design={payload.designConfig}
        isPrint={true}
      />
    </main>
  );
}

export default PrintTemplatePreviewPage;
