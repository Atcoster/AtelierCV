import type * as React from 'react';
import type { SafeUser } from '@/types';
import { AppShell } from '@/components/layout';

export interface StudioShellProps {
  user: SafeUser;
  children: React.ReactNode;
}

/** Studio shell wrapping protected routes; uses the single 4-tab AppShell navigation source of truth. */
export function StudioShell({ user, children }: StudioShellProps) {
  return <AppShell user={user}>{children}</AppShell>;
}
