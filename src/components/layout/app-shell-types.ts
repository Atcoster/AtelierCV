import type * as React from 'react';
import type { SafeUser } from '@/types';
import type { useProfileManager } from './use-profile-manager';

export interface StudioNavItem {
  href: string;
  label: string;
  mobileLabel?: string;
  icon: React.ReactNode;
  mobileQuick?: boolean;
  groupKey?: string;
}

export interface AppShellProps {
  user: SafeUser | null;
  children: React.ReactNode;
  navItems?: StudioNavItem[];
  onLogout?: () => Promise<void> | void;
  pageTitle?: string;
  headerActions?: React.ReactNode;
}

export interface GroupedNavSection {
  groupKey?: string;
  items: StudioNavItem[];
}

export interface ShellIdentityInfo {
  displayName: string;
  initials: string;
  showLocalIdentity: boolean;
  localBadgeLabel: string;
  localDescLabel: string;
  userIdentitySubtitle: string;
  logoutLabel: string;
  showLogoutAction: boolean;
  settingsActive: boolean;
}

export type ProfileManagerState = ReturnType<typeof useProfileManager>;
