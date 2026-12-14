import * as React from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useToast } from '@/components/ui';
import { useAuth } from '@/contexts/auth-context';
import { useI18n } from '@/lib/i18n';

export interface AuthFieldErrors {
  name?: string;
  email?: string;
  password?: string;
}

export function useAuthCardForm(mode: 'login' | 'register') {
  const navigate = useNavigate();
  const location = useLocation();
  const { refreshUser } = useAuth();
  const { t } = useI18n();
  const { pushToast } = useToast();
  const isRegister = mode === 'register';

  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [fieldErrors, setFieldErrors] = React.useState<AuthFieldErrors>({});
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const updateName = (value: string) => {
    setName(value);
    if (fieldErrors.name) setFieldErrors((p) => ({ ...p, name: undefined }));
  };

  const updateEmail = (value: string) => {
    setEmail(value);
    if (fieldErrors.email) setFieldErrors((p) => ({ ...p, email: undefined }));
  };

  const updatePassword = (value: string) => {
    setPassword(value);
    if (fieldErrors.password) setFieldErrors((p) => ({ ...p, password: undefined }));
  };

  const validate = (): boolean => {
    const errors: AuthFieldErrors = {};
    if (isRegister && name.trim().length < 2) {
      errors.name = t('auth.nameValidation');
    }
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = t('auth.emailValidation');
    }
    if (!password) {
      errors.password = t('auth.passwordRequired');
    } else if (isRegister && password.length < 8) {
      errors.password = t('auth.passwordMinLength');
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setServerError(null);
    if (!validate() || submitting) return;

    setSubmitting(true);
    try {
      const endpoint = isRegister ? '/api/auth/register' : '/api/auth/login';
      const payload = isRegister
        ? { name: name.trim(), email: email.trim(), password }
        : { email: email.trim(), password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setServerError(
          data.error ||
            (isRegister ? t('auth.registerGenericError') : t('auth.invalidCredentials')),
        );
        return;
      }

      await refreshUser();
      pushToast({
        title: isRegister ? t('auth.workspaceCreatedToast') : t('auth.signedInToast'),
        description: isRegister ? t('auth.workspaceCreatedDesc') : t('auth.signedInDesc'),
        tone: 'success',
      });
      const rawFrom = (location.state as { from?: unknown } | null)?.from;
      const safeFrom =
        typeof rawFrom === 'string' && rawFrom.startsWith('/') && !rawFrom.startsWith('//')
          ? rawFrom
          : null;
      navigate(isRegister ? '/create' : (safeFrom ?? '/dashboard'));
    } catch {
      setServerError(t('errors.network'));
    } finally {
      setSubmitting(false);
    }
  };

  return {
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
  };
}
