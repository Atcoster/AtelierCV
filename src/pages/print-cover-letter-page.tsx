import * as React from 'react';
import { useParams, useSearchParams } from 'react-router';
import type { CareerProfile, CoverLetter, CVDesignConfig } from '@/types';
import { usePageTitle } from '@/contexts/auth-context';
import { loadMessagesForLocale, useI18n, type AppLocale } from '@/lib/i18n';
import { ensureCvFontsLoaded } from '@/lib/fonts';
import { CoverLetterRenderer } from '@/components/cv-renderer';
import { ErrorFallback } from './error-boundary';
import { NotFoundPage } from './not-found-page';
import {
  buildPrintPageCss,
  UnauthorizedPrintView,
  usePrintReady,
} from './print-shared';

interface PrintCoverLetterPayload {
  coverLetter: CoverLetter;
  design: CVDesignConfig;
  profile?: CareerProfile | null;
  locale?: AppLocale;
  error?: string;
}

/**
 * Standalone print-safe Cover Letter route (`/print/cover-letter/:id`) consumed by Playwright PDF export.
 */
export function PrintCoverLetterPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const { locale: uiLocale, t } = useI18n();

  const [payload, setPayload] = React.useState<PrintCoverLetterPayload | null>(null);
  const [status, setStatus] = React.useState<'loading' | 'ready' | 'unauthorized' | 'not-found' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = React.useState<string>('');
  const [fontsReady, setFontsReady] = React.useState(false);

  usePageTitle(payload?.coverLetter?.title || 'coverLetters.title');

  const fetchPrintCoverLetter = React.useCallback(async () => {
    if (!id) {
      setStatus('not-found');
      return;
    }

    setStatus('loading');
    setErrorMsg('');
    try {
      const qs = token ? `?token=${encodeURIComponent(token)}` : '';
      const res = await fetch(`/api/print/cover-letter/${encodeURIComponent(id)}${qs}`, {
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

      const data = (await res.json().catch(() => ({}))) as Partial<PrintCoverLetterPayload>;
      if (!res.ok || !data.coverLetter || !data.design) {
        setErrorMsg(data.error || t('errors.loadFailed'));
        setStatus('error');
        return;
      }

      setPayload({
        coverLetter: data.coverLetter,
        design: data.design,
        profile: data.profile,
        locale: data.locale,
      });
      setStatus('ready');
    } catch {
      setErrorMsg(t('errors.network'));
      setStatus('error');
    }
  }, [id, token, t]);

  React.useEffect(() => {
    void fetchPrintCoverLetter();
  }, [fetchPrintCoverLetter]);

  React.useEffect(() => {
    if (!payload?.design) {
      setFontsReady(false);
      return;
    }
    let cancelled = false;
    const targetLocale =
      payload.coverLetter.content.documentLocale ?? payload.locale ?? 'en';
    void Promise.all([
      ensureCvFontsLoaded([
        payload.design.typography.headingFont,
        payload.design.typography.bodyFont,
      ]),
      loadMessagesForLocale(targetLocale),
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
    status === 'ready' && Boolean(payload?.coverLetter) && fontsReady,
    payload?.design.paperSize.heightMm || 297,
  );

  if (status === 'unauthorized') {
    return (
      <UnauthorizedPrintView
        lang={uiLocale}
        title={t('coverLetters.printAuthRequiredTitle')}
        body={t('coverLetters.printAuthRequiredDesc')}
      />
    );
  }

  if (status === 'not-found') {
    return <NotFoundPage />;
  }

  if (status === 'error') {
    return (
      <ErrorFallback
        error={new Error(errorMsg || t('errors.loadFailed'))}
        onReset={() => void fetchPrintCoverLetter()}
      />
    );
  }

  if (status === 'loading' || !payload) {
    return <main className="min-h-screen bg-white m-0 p-0" aria-busy="true" />;
  }

  const { coverLetter, design, profile } = payload;
  const effectiveLocale = coverLetter.content.documentLocale ?? payload.locale ?? 'en';
  const widthMm = design.paperSize.widthMm || 210;
  const heightMm = design.paperSize.heightMm || 297;

  return (
    <main
      lang={effectiveLocale}
      data-print-ready={printReady ? 'true' : undefined}
      className="bg-white m-0 p-0"
    >
      <style>{buildPrintPageCss(widthMm, heightMm)}</style>
      <CoverLetterRenderer
        coverLetter={coverLetter}
        design={design}
        profile={profile ?? undefined}
        isPrint={true}
      />
    </main>
  );
}

export default PrintCoverLetterPage;
