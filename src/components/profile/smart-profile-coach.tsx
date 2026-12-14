import * as React from 'react';
import { Link } from 'react-router';
import { ArrowRight, CheckCircle2, ChevronDown, ChevronUp, Compass, FileText, Mail, Sparkles } from 'lucide-react';
import type { CareerProfile } from '@/types';
import { Badge, Button, Card } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import { analyzeProfileCoachItems, type SmartCoachTab } from './smart-coach-utils';
import { resolveCoachItemCopy, SmartCoachCard } from './smart-coach-card';

export interface SmartProfileCoachProps {
  profile: CareerProfile;
  displayedScore: number;
  onChangeProfile: (updater: (prev: CareerProfile) => CareerProfile) => void;
  onJumpToTarget: (tab: SmartCoachTab, targetId: string) => void;
  compactHeader?: boolean;
  defaultExpanded?: boolean;
}

const CTA_BASE =
  'inline-flex items-center justify-center gap-1.5 min-h-[44px] sm:min-h-[32px] px-2.5 text-[12.5px] font-medium rounded-lg border transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]';

export function SmartProfileCoach({
  profile,
  displayedScore,
  onChangeProfile,
  onJumpToTarget,
  defaultExpanded = false,
}: SmartProfileCoachProps) {
  const { t } = useI18n();
  const [dismissedIds, setDismissedIds] = React.useState<Record<string, boolean>>({});
  const [expanded, setExpanded] = React.useState(defaultExpanded);

  const allItems = React.useMemo(() => analyzeProfileCoachItems(profile), [profile]);
  const activeItems = React.useMemo(
    () => allItems.filter((item) => !dismissedIds[item.id]),
    [allItems, dismissedIds],
  );

  const clampedScore = Math.max(0, Math.min(100, Math.round(displayedScore)));
  const topItem = activeItems[0];
  const topCopy = topItem ? resolveCoachItemCopy(topItem, t) : null;

  const handleDismiss = React.useCallback((id: string) => {
    setDismissedIds((prev) => ({ ...prev, [id]: true }));
  }, []);

  return (
    <Card surface="tray" padding="sm" className="space-y-2.5">
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <h2 className="text-[14px] font-semibold text-[var(--ink-primary)]">
            {t('profile.completenessLabel')}
          </h2>
          <Badge tone={clampedScore >= 80 ? 'success' : 'accent'} className="font-mono-tabular tabular-nums">
            {clampedScore}%
          </Badge>
          <div
            role="progressbar"
            aria-label={t('profile.completenessLabel')}
            aria-valuenow={clampedScore}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-2 w-24 shrink-0 overflow-hidden rounded-full bg-[var(--border-hairline)]"
          >
            <div
              className="h-full w-full rounded-full bg-[var(--accent)] origin-left transition-transform duration-200 ease-[var(--ease-atelier)]"
              style={{ transform: `scaleX(${clampedScore / 100})` }}
            />
          </div>
          {topItem && topCopy && (
            <div
              className={cn(
                'flex items-center gap-1.5 min-w-0 rounded-lg border px-2.5 py-1',
                topItem.severity === 'error'
                  ? 'border-[var(--semantic-danger)]/35 bg-[var(--semantic-danger-bg)]'
                  : 'border-[var(--accent)]/30 bg-[var(--accent-tint)]',
              )}
            >
              <Compass
                className={cn(
                  'h-3.5 w-3.5 shrink-0',
                  topItem.severity === 'error' ? 'text-[var(--semantic-danger)]' : 'text-[var(--accent-fg)]',
                )}
                aria-hidden="true"
              />
              <span className="text-[12.5px] font-semibold text-[var(--ink-primary)] truncate">
                {topCopy.title}
              </span>
            </div>
          )}
        </div>

        {topItem && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!expanded && (
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
                onClick={() => setExpanded(true)}
              >
                {t('profile.coachQuickImproveBtn')}
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />}
              onClick={() => onJumpToTarget(topItem.tab, topItem.targetId)}
            >
              {t('profile.coachJumpToField')}
            </Button>
            {activeItems.length > 0 && (
              <Button
                variant="outline"
                size="sm"
                aria-expanded={expanded}
                onClick={() => setExpanded((p) => !p)}
                rightIcon={expanded ? <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />}
              >
                {expanded ? t('profile.coachShowLess') : t('profile.coachShowAll', { count: activeItems.length })}
              </Button>
            )}
          </div>
        )}
      </div>

      {!topItem && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border border-[var(--semantic-success)]/35 bg-[var(--semantic-success-bg)] p-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--semantic-success)]" aria-hidden="true" />
            <div className="min-w-0">
              <p className="text-[13px] font-semibold text-[var(--ink-primary)]">{t('profile.coachAllDoneTitle')}</p>
              <p className="text-[12px] text-[var(--ink-secondary)]">{t('profile.coachAllDoneDesc')}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            <Link to="/create?source=existing" className={cn(CTA_BASE, 'bg-[var(--accent)] text-[var(--accent-ink)] border-[var(--accent)] hover:bg-[var(--accent-hover)]')}>
              <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {t('profile.coachCtaCreateCv')}
            </Link>
            <Link to="/cover-letters" className={cn(CTA_BASE, 'bg-[var(--bg-tile)] text-[var(--ink-primary)] border-[var(--border-strong)] hover:bg-[var(--bg-tray)]')}>
              <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {t('profile.coachCtaCoverLetter')}
            </Link>
          </div>
        </div>
      )}

      {expanded && activeItems.length > 0 && (
        <div className="border-t border-[var(--border-hairline)] pt-2.5">
          <div className="grid grid-cols-1 md:grid-cols-2 items-start gap-3">
            {activeItems.map((item, idx) => (
              <SmartCoachCard
                key={item.id}
                item={item}
                profile={profile}
                highlighted={idx === 0}
                onChangeProfile={onChangeProfile}
                onJumpToTarget={onJumpToTarget}
                onDismiss={handleDismiss}
              />
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
