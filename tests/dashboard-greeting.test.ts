import { describe, expect, it } from 'vite-plus/test';
import {
  isGenericStudioName,
  resolveStudioGreetingName,
} from '@/components/dashboard/greeting-helpers';
import { resolveShellIdentity } from '@/components/layout/app-shell-nav-utils';
import { getMessages, translateMessage } from '@/lib/i18n/messages';

describe('Dashboard greeting and shell guest identity', () => {
  it('identifies generic studio labels cleanly', () => {
    expect(isGenericStudioName('', 'Local Studio')).toBe(true);
    expect(isGenericStudioName('Local Studio', 'Local Studio')).toBe(true);
    expect(isGenericStudioName('Local', 'Local Studio')).toBe(true);
    expect(isGenericStudioName('Invitado', 'Estudio Local')).toBe(true);
    expect(isGenericStudioName('Estudio Local', 'Estudio Local')).toBe(true);
    expect(isGenericStudioName('Carlos Pérez', 'Local Studio')).toBe(false);
  });

  it('prefers active profile name, then latest CV name, then real account name, returning null for generic local identity', () => {
    expect(
      resolveStudioGreetingName({
        activeProfileName: 'Ana Martínez',
        latestCvName: 'Carlos Pérez',
        accountName: 'Local Studio',
        localBadgeLabel: 'Local Studio',
      }),
    ).toBe('Ana');

    expect(
      resolveStudioGreetingName({
        activeProfileName: '',
        latestCvName: 'Carlos Pérez',
        accountName: 'Local Studio',
        localBadgeLabel: 'Local Studio',
      }),
    ).toBe('Carlos');

    expect(
      resolveStudioGreetingName({
        activeProfileName: '',
        latestCvName: 'Elena Vance',
        accountName: 'Local Studio',
        localBadgeLabel: 'Local Studio',
      }),
    ).toBeNull();

    expect(
      resolveStudioGreetingName({
        activeProfileName: '',
        latestCvName: 'Elena Vance',
        accountName: 'Elena Vance',
        localBadgeLabel: 'Local Studio',
        isDemo: true,
      }),
    ).toBe('Elena');
  });

  it('uses localized Guest/Invitado fallback in bottom-left shell identity until a real profile name is set', () => {
    const esMessages = getMessages('es');
    const guestIdentity = resolveShellIdentity({
      user: {
        id: 'local-1',
        email: 'local@ateliercv.local',
        name: 'Local Studio',
        role: 'member',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      pathname: '/dashboard',
      isLocalMode: true,
      isDemo: false,
      loggingOut: false,
      activeProfileName: '',
      messages: esMessages,
      t: (key) => translateMessage(esMessages, key),
    });

    expect(guestIdentity.displayName).toBe('Invitado');

    const namedIdentity = resolveShellIdentity({
      user: {
        id: 'local-1',
        email: 'local@ateliercv.local',
        name: 'Local Studio',
        role: 'member',
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
      pathname: '/dashboard',
      isLocalMode: true,
      isDemo: false,
      loggingOut: false,
      activeProfileName: 'Sofía Ruiz',
      messages: esMessages,
      t: (key) => translateMessage(esMessages, key),
    });

    expect(namedIdentity.displayName).toBe('Sofía Ruiz');
    expect(namedIdentity.initials).toBe('SR');
  });
});
