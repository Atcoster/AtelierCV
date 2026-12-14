import * as React from 'react';
import { useParams, useSearchParams } from 'react-router';
import type { CareerProfile, CVDocument } from '@/types';
import { usePageTitle } from '@/contexts/auth-context';
import { useI18n, type AppLocale } from '@/lib/i18n';
import { ensureCvFontsLoaded } from '@/lib/fonts';
import { CVDocumentRenderer } from '@/components/cv-renderer';
import { ErrorFallback } from './error-boundary';
import { NotFoundPage } from './not-found-page';
import {
  buildPrintPageCss,
  UnauthorizedPrintView,
  usePrintReady,
} from './print-shared';

interface PrintCvPayload {
  cv: CVDocument;
  printableProfile?: CareerProfile;
  locale?: AppLocale;
  error?: string;
}

/**
 * Standalone print-safe CV route (`/print/cv/:id`) consumed by Playwright PDF export.
 */
export function PrintCvPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const paperParam = searchParams.get('paper') ?? '';
  const localeParam = searchParams.get('locale') ?? '';
  const { t } = useI18n();

  const [payload, setPayload] = React.useState<PrintCvPayload | null>(null);
  const [status, setStatus] = React.useState<'loading' | 'ready' | 'unauthorized' | 'not-found' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = React.useState<string>('');
  const [fontsReady, setFontsReady] = React.useState(false);

  usePageTitle(payload?.cv?.title || 'editor.title');

  const fetchPrintCv = React.useCallback(async () => {
    if (!id) {
      setStatus('not-found');
      return;
    }

    setStatus('loading');
    setErrorMsg('');
    try {
      const query = new URLSearchParams();
      if (token) query.set('token', token);
      if (paperParam) query.set('paper', paperParam);
      if (localeParam) query.set('locale', localeParam);
      const qs = query.toString() ? `?${query.toString()}` : '';
      const res = await fetch(`/api/print/cv/${encodeURIComponent(id)}${qs}`, {
        method: 'GET',
        credentials: 'same-origin',
        cache: 'no-store',
      });

      if (res.status === 401 || res.status === 403) {
        setStatus('unauthorized');
        return;
      }
      if (res.status === 404) {
        setStatus('not-found');
        return;
      }

      const data = (await res.json().catch(() => ({}))) as Partial<PrintCvPayload>;
      if (!res.ok || !data.cv) {
        setErrorMsg(data.error || t('errors.loadFailed'));
        setStatus('error');
        return;
      }

      setPayload({
        cv: data.cv,
        printableProfile: data.printableProfile ?? data.cv.profileSnapshot,
        locale: data.locale,
      });
      setStatus('ready');
    } catch {
      setErrorMsg(t('errors.network'));
      setStatus('error');
    }
  }, [id, token, paperParam, localeParam, t]);

  React.useEffect(() => {
    void fetchPrintCv();
  }, [fetchPrintCv]);

  React.useEffect(() => {
    if (!payload?.cv) {
      setFontsReady(false);
      return;
    }
    let cancelled = false;
    void ensureCvFontsLoaded([
      payload.cv.designConfig.typography.headingFont,
      payload.cv.designConfig.typography.bodyFont,
    ])
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setFontsReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [payload]);

  const printReady = usePrintReady(
    status === 'ready' && Boolean(payload?.cv) && fontsReady,
    payload?.cv.designConfig.paperSize.heightMm || 297,
  );

  if (status === 'unauthorized') {
    return (
      <div data-print-error="unauthorized">
        <UnauthorizedPrintView
          title={t('errors.printAuthTitle')}
          body={t('errors.printAuthBody')}
        />
      </div>
    );
  }

  if (status === 'not-found') {
    return (
      <div data-print-error="not-found">
        <NotFoundPage />
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div data-print-error="error">
        <ErrorFallback
          error={new Error(errorMsg || t('errors.loadFailed'))}
          onReset={() => void fetchPrintCv()}
        />
      </div>
    );
  }

  if (status === 'loading' || !payload) {
    return <main className="min-h-screen bg-white m-0 p-0" aria-busy="true" />;
  }

  const { cv } = payload;
  const printableProfile = payload.printableProfile ?? cv.profileSnapshot;
  const widthMm = cv.designConfig.paperSize.widthMm || 210;
  const heightMm = cv.designConfig.paperSize.heightMm || 297;

  return (
    <main
      lang={cv.designConfig.documentLocale || payload.locale || 'en'}
      data-print-ready={printReady ? 'true' : undefined}
      className="bg-white m-0 p-0"
    >
      <style>{buildPrintPageCss(widthMm, heightMm)}</style>
      <CVDocumentRenderer
        profile={printableProfile}
        design={cv.designConfig}
        isPrint={true}
      />
    </main>
  );
}

export default PrintCvPage;
