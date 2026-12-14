import { Link } from 'react-router';
import { Lock, Mail, User } from 'lucide-react';
import { Button, Card, ErrorBanner, Input } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { DemoEntryButton } from '@/components/dashboard/demo-entry-button';
import { AuthBrandHeader } from './auth-brand-header';
import { useAuthCardForm } from './use-auth-card-form';

interface AuthCardFormProps {
  mode: 'login' | 'register';
}

export function AuthCardForm({ mode }: AuthCardFormProps) {
  const { t } = useI18n();
  const {
    isRegister,
    name,
    email,
    password,
    fieldErrors,
    serverError,
    setServerError,
    submitting,
    updateName,
    updateEmail,
    updatePassword,
    handleSubmit,
  } = useAuthCardForm(mode);

  return (
    <div className="min-h-dvh flex flex-col bg-[var(--bg-canvas)] text-[var(--ink-primary)]">
      <a href="#auth-main" className="skip-link">
        {t('auth.skipToForm')}
      </a>

      <AuthBrandHeader isRegister={isRegister} />

      <main
        id="auth-main"
        className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12"
      >
        <div className="w-full max-w-md space-y-5">
          <div className="text-center space-y-1.5">
            <h1 className="font-display text-[30px] font-semibold tracking-tight text-[var(--ink-primary)]">
              {isRegister ? t('auth.registerTitle') : t('auth.loginTitle')}
            </h1>
            <p className="text-[14px] text-[var(--ink-secondary)]">
              {isRegister ? t('auth.registerSubtitle') : t('auth.loginSubtitle')}
            </p>
          </div>

          <Card surface="tile" padding="lg" className="space-y-5">
            {serverError && (
              <ErrorBanner
                title={isRegister ? t('auth.registerFailed') : t('auth.loginFailed')}
                message={serverError}
              />
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {isRegister && (
                <Input
                  label={t('auth.nameLabel')}
                  name="name"
                  type="text"
                  autoComplete="name"
                  placeholder={t('auth.namePlaceholder')}
                  value={name}
                  onChange={(e) => updateName(e.target.value)}
                  error={fieldErrors.name}
                  leftAddon={<User className="h-4 w-4" aria-hidden="true" />}
                  required
                />
              )}

              <Input
                label={t('auth.emailLabel')}
                name="email"
                type="email"
                autoComplete="email"
                placeholder={t('auth.emailPlaceholder')}
                value={email}
                onChange={(e) => updateEmail(e.target.value)}
                error={fieldErrors.email}
                leftAddon={<Mail className="h-4 w-4" aria-hidden="true" />}
                required
              />

              <Input
                label={t('auth.passwordLabel')}
                name="password"
                type="password"
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                placeholder={t('auth.passwordPlaceholder')}
                hint={isRegister ? t('auth.passwordHint') : undefined}
                value={password}
                onChange={(e) => updatePassword(e.target.value)}
                error={fieldErrors.password}
                leftAddon={<Lock className="h-4 w-4" aria-hidden="true" />}
                required
              />

              <Button
                type="submit"
                variant="primary"
                size="lg"
                loading={submitting}
                className="w-full"
              >
                {submitting
                  ? isRegister
                    ? t('auth.registeringButton')
                    : t('auth.signingInButton')
                  : isRegister
                    ? t('auth.registerButton')
                    : t('auth.signInButton')}
              </Button>
            </form>

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center" aria-hidden="true">
                <div className="w-full border-t border-[var(--border-hairline)]" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-[var(--bg-tile)] px-3 text-[12px] font-medium text-[var(--ink-muted)]">
                  {t('auth.demoDivider')}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              <DemoEntryButton
                variant="outline"
                size="md"
                className="w-full"
                label={t('auth.demoButton')}
                onErrorMessage={(msg) => setServerError(msg)}
              />
              <p className="text-center text-[12px] text-[var(--ink-muted)]">
                {t('landing.showcaseDisclaimer')}
              </p>
            </div>
          </Card>

          <p className="text-center text-[13.5px] text-[var(--ink-secondary)]">
            {isRegister ? t('auth.hasAccountPrompt') : t('auth.noAccountPrompt')}{' '}
            <Link
              to={isRegister ? '/login' : '/register'}
              className="font-semibold text-[var(--accent-fg)] underline underline-offset-4 hover:opacity-80"
            >
              {isRegister ? t('auth.signInLink') : t('auth.createAccountLink')}
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
