import * as React from 'react';
import { useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import {
  CLIP_READY_TYPE,
  CLIP_STORAGE_KEY,
  isAllowedClipOrigin,
  LINKEDIN_CLIP_QUERY_PARAM,
  type LinkedInClipPayload,
  parseClipperPayload,
} from '@/lib/parsers/linkedin/clipper-protocol';
import {
  requestLinkedInImportFromClip,
  type ImportPreviewState,
} from '../import/import-modal-helpers';

function clipSignature(payload: LinkedInClipPayload): string {
  return `${payload.text.length}:${payload.text.slice(0, 120)}:${payload.sourceUrl ?? ''}`;
}

function readStoredClipPayload(): LinkedInClipPayload | null {
  try {
    const raw = window.sessionStorage.getItem(CLIP_STORAGE_KEY);
    if (!raw) return null;
    window.sessionStorage.removeItem(CLIP_STORAGE_KEY);
    return parseClipperPayload(JSON.parse(raw));
  } catch {
    return null;
  }
}

/**
 * Listens for sanitized profile text posted from the LinkedIn bookmarklet, MV3 extension,
 * or sessionStorage fallback while `/profile` is mounted, feeding the reconciliation modal.
 */
export function useLinkedinClipReceiver(
  onReceivedPreview: (preview: ImportPreviewState) => void,
) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [clipImporting, setClipImporting] = React.useState(false);
  const mountedRef = React.useRef(false);
  const processingRef = React.useRef(false);
  const deliveredSigRef = React.useRef<string | null>(null);
  const deliveredAtRef = React.useRef<number>(0);
  const abortRef = React.useRef<AbortController | null>(null);
  const onReceivedRef = React.useRef(onReceivedPreview);
  const pushToastRef = React.useRef(pushToast);
  const tRef = React.useRef(t);

  onReceivedRef.current = onReceivedPreview;
  pushToastRef.current = pushToast;
  tRef.current = t;

  React.useEffect(() => {
    mountedRef.current = true;
    document.documentElement.dataset.atelierClipReady = '1';

    const stripQueryParam = () => {
      const params = new URLSearchParams(window.location.search);
      if (params.get(LINKEDIN_CLIP_QUERY_PARAM) !== '1') return false;
      params.delete(LINKEDIN_CLIP_QUERY_PARAM);
      const nextSearch = params.toString();
      const cleanUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState(null, '', cleanUrl);
      return true;
    };

    const deliverPayload = (payload: LinkedInClipPayload) => {
      const sig = clipSignature(payload);
      const now = Date.now();
      if (
        !mountedRef.current ||
        processingRef.current ||
        (deliveredSigRef.current === sig && now - deliveredAtRef.current < 3000)
      ) {
        return;
      }

      try {
        window.sessionStorage.removeItem(CLIP_STORAGE_KEY);
      } catch {
        // Ignore restricted storage environments
      }
      stripQueryParam();

      processingRef.current = true;
      deliveredSigRef.current = sig;
      deliveredAtRef.current = now;
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setClipImporting(true);
      pushToastRef.current({
        tone: 'info',
        title: tRef.current('profile.linkedinClipReceivingTitle'),
        description: tRef.current('profile.linkedinClipReceivingDesc'),
      });

      void requestLinkedInImportFromClip(payload, tRef.current, controller.signal)
        .then((preview) => {
          if (!mountedRef.current || controller.signal.aborted) return;
          onReceivedRef.current(preview);
        })
        .catch((err) => {
          deliveredSigRef.current = null;
          deliveredAtRef.current = 0;
          if (
            !mountedRef.current ||
            controller.signal.aborted ||
            (err instanceof DOMException && err.name === 'AbortError')
          ) {
            return;
          }
          pushToastRef.current({
            tone: 'error',
            title: tRef.current('profile.linkedinClipFailedTitle'),
            description:
              err instanceof Error ? err.message : tRef.current('profile.linkedinClipFailed'),
          });
        })
        .finally(() => {
          if (abortRef.current === controller) {
            abortRef.current = null;
          }
          processingRef.current = false;
          if (mountedRef.current) {
            setClipImporting(false);
          }
        });
    };

    const handleMessage = (event: MessageEvent) => {
      if (!isAllowedClipOrigin(event.origin, window.location.origin)) return;
      const payload = parseClipperPayload(event.data);
      if (payload) deliverPayload(payload);
    };

    window.addEventListener('message', handleMessage);

    const storedPayload = readStoredClipPayload();
    if (storedPayload) {
      deliverPayload(storedPayload);
    } else if (window.opener && window.opener !== window && stripQueryParam()) {
      // Ready signal contains zero user data; only notifies the bookmarklet window to send its payload.
      window.opener.postMessage({ type: CLIP_READY_TYPE }, '*');
    }

    return () => {
      mountedRef.current = false;
      delete document.documentElement.dataset.atelierClipReady;
      window.removeEventListener('message', handleMessage);
    };
  }, []);

  const cancelClipImport = React.useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    processingRef.current = false;
    deliveredSigRef.current = null;
    deliveredAtRef.current = 0;
    setClipImporting(false);
  }, []);

  return { clipImporting, cancelClipImport };
}
