import * as React from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router';
import { ErrorBoundary } from '@/pages/error-boundary';
import { LoadingPage } from '@/pages/loading-page';
import { NotFoundPage } from '@/pages/not-found-page';

const LandingPage = React.lazy(() => import('@/pages/landing-page'));
const WelcomeShowcasePage = React.lazy(() =>
  import('@/pages/landing-page').then((m) => ({ default: m.WelcomeShowcasePage })),
);
const LoginPage = React.lazy(() =>
  import('@/pages/auth-pages').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = React.lazy(() =>
  import('@/pages/auth-pages').then((m) => ({ default: m.RegisterPage })),
);
const StudioLayoutPage = React.lazy(() => import('@/pages/studio-layout-page'));

const DashboardPage = React.lazy(() => import('@/pages/dashboard-page'));
const CreateCvPage = React.lazy(() => import('@/pages/create-cv-page'));
const ProfilePage = React.lazy(() => import('@/pages/profile-page'));
const CvsPage = React.lazy(() => import('@/pages/cvs-page'));
const EditorPage = React.lazy(() => import('@/pages/editor-page'));
const CoverLettersPage = React.lazy(() => import('@/pages/cover-letters-page'));
const CoverLetterDetailPage = React.lazy(() => import('@/pages/cover-letter-detail-page'));
const TemplatesPage = React.lazy(() => import('@/pages/templates-page'));
const ApplicationsPage = React.lazy(() => import('@/pages/applications-page'));
const ToolsPage = React.lazy(() => import('@/pages/tools-page'));
const SettingsPage = React.lazy(() => import('@/pages/settings-page'));
const PrintCvPage = React.lazy(() => import('@/pages/print-cv-page'));
const PrintCoverLetterPage = React.lazy(() => import('@/pages/print-cover-letter-page'));
const PrintTemplatePreviewPage = React.lazy(() => import('@/pages/print-template-preview-page'));

function RoutedTree() {
  const location = useLocation();

  return (
    <ErrorBoundary key={location.pathname}>
      <React.Suspense fallback={<LoadingPage />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/welcome" element={<WelcomeShowcasePage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route element={<StudioLayoutPage />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/create" element={<CreateCvPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/cvs" element={<CvsPage />} />
            <Route path="/editor/:id" element={<EditorPage />} />
            <Route path="/cover-letters" element={<CoverLettersPage />} />
            <Route path="/cover-letters/:id" element={<CoverLetterDetailPage />} />
            <Route path="/templates" element={<TemplatesPage />} />
            <Route path="/applications" element={<ApplicationsPage />} />
            <Route path="/tools" element={<ToolsPage />} />
            <Route path="/settings" element={<SettingsPage />} />
          </Route>

          <Route path="/print/cv/:id" element={<PrintCvPage />} />
          <Route path="/print/cover-letter/:id" element={<PrintCoverLetterPage />} />
          <Route path="/print/template-preview/:token" element={<PrintTemplatePreviewPage />} />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </React.Suspense>
    </ErrorBoundary>
  );
}

/**
 * Root React Router configuration for AtelierCV public, studio, print, and fallback routes.
 */
export function AppRouter() {
  return (
    <BrowserRouter>
      <RoutedTree />
    </BrowserRouter>
  );
}
