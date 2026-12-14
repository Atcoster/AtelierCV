import * as React from 'react';
import { useNavigate } from 'react-router';
import { ArrowRight, LayoutDashboard, Sparkles } from 'lucide-react';
import { Button, type ButtonProps, useToast } from '@/components/ui';
import { useAuth } from '@/contexts/auth-context';
import { useI18n } from '@/lib/i18n';

export interface DemoEntryButtonProps extends Omit<ButtonProps, 'onClick' | 'loading'> {
  label?: string;
  redirectTo?: string;
  onErrorMessage?: (message: string) => void;
}

export function DemoEntryButton({
  label,
  redirectTo = '/dashboard',
  onErrorMessage,
  variant = 'primary',
  size = 'lg',
  className,
  ...props
}: DemoEntryButtonProps) {
  const navigate = useNavigate();
  const { authMode, refreshUser } = useAuth();
  const isLocalMode = authMode === 'local';
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [loading, setLoading] = React.useState(false);

  const resolvedLabel = isLocalMode
    ? t('common.openLocalStudio')
    : (label ?? t('dashboard.demoEnterDefault'));

  const handleEnterDemo = async () => {
    if (loading) return;
    setLoading(true);
    try {
      if (isLocalMode) {
        await refreshUser();
        navigate(redirectTo);
        return;
      }
      const res = await fetch('/api/auth/demo', { method: 'POST' });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        const msg = data.error || t('dashboard.demoLaunchFailedDesc');
        onErrorMessage?.(msg);
        pushToast({
          title: t('dashboard.demoLaunchFailedTitle'),
          description: msg,
          tone: 'error',
        });
        return;
      }
      await refreshUser();
      pushToast({
        title: t('dashboard.demoReadyTitle'),
        description: t('dashboard.demoReadyDesc'),
        tone: 'success',
      });
      navigate(redirectTo);
    } catch {
      const msg = t('dashboard.demoNetworkErrorDesc');
      onErrorMessage?.(msg);
      pushToast({
        title: t('dashboard.demoNetworkErrorTitle'),
        description: msg,
        tone: 'error',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      variant={variant}
      size={size}
      loading={loading}
      onClick={handleEnterDemo}
      leftIcon={
        isLocalMode ? (
          <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Sparkles className="h-4 w-4" aria-hidden="true" />
        )
      }
      rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
      className={className}
      {...props}
    >
      {loading ? t('common.loading') : resolvedLabel}
    </Button>
  );
}
