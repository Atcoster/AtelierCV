import {
  Briefcase,
  FileText,
  Layers,
  LayoutDashboard,
  Mail,
  UserCheck,
} from 'lucide-react';
import type { SafeUser } from '@/types';
import type { Messages } from '@/lib/i18n';
import { isGenericStudioName } from '@/components/dashboard/greeting-helpers';
import type {
  GroupedNavSection,
  ShellIdentityInfo,
  StudioNavItem,
} from './app-shell-types';

export { AtelierMark, type AtelierMarkProps } from '@/components/ui';

export function buildDefaultStudioNavItems(messages: Messages): StudioNavItem[] {
  return [
    {
      href: '/dashboard',
      label: messages.nav.dashboard,
      mobileLabel: messages.nav.dashboard,
      icon: <LayoutDashboard className="h-4 w-4 shrink-0" aria-hidden="true" />,
      mobileQuick: true,
    },
    {
      href: '/cvs',
      label: messages.nav.cvs,
      mobileLabel: messages.nav.homeAndCvsShort,
      icon: <FileText className="h-4 w-4 shrink-0" aria-hidden="true" />,
      mobileQuick: true,
    },
    {
      href: '/templates',
      label: messages.nav.templates,
      mobileLabel: messages.nav.templates,
      icon: <Layers className="h-4 w-4 shrink-0" aria-hidden="true" />,
      mobileQuick: true,
    },
    {
      href: '/profile',
      label: messages.nav.profile,
      mobileLabel: messages.nav.profileShort,
      icon: <UserCheck className="h-4 w-4 shrink-0" aria-hidden="true" />,
      mobileQuick: true,
    },
    {
      href: '/cover-letters',
      label: messages.nav.coverLetters,
      mobileLabel: messages.nav.coverLettersShort,
      icon: <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />,
      mobileQuick: false,
    },
    {
      href: '/applications',
      label: messages.nav.applications,
      mobileLabel: messages.nav.applicationsShort,
      icon: <Briefcase className="h-4 w-4 shrink-0" aria-hidden="true" />,
      mobileQuick: false,
    },
  ];
}

export function groupStudioNavSections(items: StudioNavItem[]): GroupedNavSection[] {
  const sections: GroupedNavSection[] = [];
  for (const item of items) {
    const last = sections[sections.length - 1];
    if (last && last.groupKey === item.groupKey) {
      last.items.push(item);
    } else {
      sections.push({ groupKey: item.groupKey, items: [item] });
    }
  }
  return sections;
}

const CVS_HUB_PATHS = ['/cvs', '/create', '/editor'] as const;
const APPLICATIONS_HUB_PATHS = ['/applications', '/tools'] as const;

function matchesPathGroup(pathname: string, prefixes: readonly string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function isStudioNavActive(pathname: string, href: string): boolean {
  if (href === '/dashboard') {
    return pathname === '/dashboard';
  }
  if (href === '/cvs') {
    return matchesPathGroup(pathname, CVS_HUB_PATHS);
  }
  if (href === '/applications') {
    return matchesPathGroup(pathname, APPLICATIONS_HUB_PATHS);
  }
  return pathname === href || (href !== '/' && pathname.startsWith(`${href}/`));
}

interface ResolveShellIdentityArgs {
  user: SafeUser | null;
  pathname: string;
  isLocalMode: boolean;
  isDemo: boolean;
  loggingOut: boolean;
  activeProfileName: string;
  messages: Messages;
  t: (key: string) => string;
}

export function resolveShellIdentity({
  user,
  pathname,
  isLocalMode,
  isDemo,
  loggingOut,
  activeProfileName,
  messages,
  t,
}: ResolveShellIdentityArgs): ShellIdentityInfo {
  const showLogoutAction = !isLocalMode || isDemo;
  const localBadgeLabel = t('nav.localStudioBadge');
  const localDescLabel = t('nav.localStudioDesc');
  const isInternalLocalEmail = user?.email === 'local@ateliercv.local';
  const showLocalIdentity = !isDemo && (isLocalMode || isInternalLocalEmail);
  const namedProfile = isGenericStudioName(activeProfileName, localBadgeLabel)
    ? ''
    : activeProfileName.trim();
  const isDefaultLocalName =
    !user?.name.trim() || isGenericStudioName(user.name, localBadgeLabel);
  const displayName =
    namedProfile ||
    (showLocalIdentity && isDefaultLocalName
      ? t('common.guestUser')
      : (user?.name ?? messages.common.userFallback));
  const initials =
    displayName
      .split(/\s+/)
      .map((part) => part[0] ?? '')
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'AC';
  const settingsActive = isStudioNavActive(pathname, '/settings');
  const logoutLabel = isDemo
    ? loggingOut
      ? t('common.exitingDemo')
      : t('common.exitDemo')
    : loggingOut
      ? messages.common.signingOut
      : messages.common.signOut;
  const userIdentitySubtitle = showLocalIdentity
    ? namedProfile
      ? localBadgeLabel
      : localDescLabel
    : (user?.email ?? '');

  return {
    displayName,
    initials,
    showLocalIdentity,
    localBadgeLabel,
    localDescLabel,
    userIdentitySubtitle,
    logoutLabel,
    showLogoutAction,
    settingsActive,
  };
}
