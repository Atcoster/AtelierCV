import './lib/fonts';
import './styles/globals.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { ToastProvider } from '@/components/ui/toast';
import { AuthProvider } from '@/contexts/auth-context';
import { I18nProvider } from '@/lib/i18n';
import { AppRouter } from '@/router';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element #root not found in index.html');
}

createRoot(rootElement).render(
  <StrictMode>
    <I18nProvider>
      <AuthProvider>
        <ToastProvider>
          <AppRouter />
        </ToastProvider>
      </AuthProvider>
    </I18nProvider>
  </StrictMode>,
);

const isDesktopShell = Boolean(
  (window as { atelierDesktop?: { isDesktop?: boolean } }).atelierDesktop?.isDesktop,
);
const isSecurePwaOrigin =
  window.location.protocol === 'https:' ||
  window.location.hostname === 'localhost' ||
  window.location.hostname === '127.0.0.1';

if (import.meta.env.PROD && !isDesktopShell && isSecurePwaOrigin && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined);
  });
}
