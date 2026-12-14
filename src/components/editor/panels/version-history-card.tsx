import type * as React from 'react';
import { Camera, History, RotateCcw } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Input,
  Skeleton,
} from '@/components/ui';
import { LOCALE_META, useI18n } from '@/lib/i18n';
import type { CVVersion } from '@/types';

export interface VersionHistoryCardProps {
  versions: CVVersion[];
  loadingVersions: boolean;
  versionsError: string | null;
  snapshotLabel: string;
  savingSnapshot: boolean;
  snapshotInputRef: React.RefObject<HTMLInputElement | null>;
  onSnapshotLabelChange: (val: string) => void;
  onSaveSnapshot: (e: React.FormEvent) => void;
  onRetryLoad: () => void;
  onSelectRestore: (ver: CVVersion) => void;
}

/**
 * Snapshot creation form and scrollable version history list with restore triggers.
 */
export function VersionHistoryCard({
  versions,
  loadingVersions,
  versionsError,
  snapshotLabel,
  savingSnapshot,
  snapshotInputRef,
  onSnapshotLabelChange,
  onSaveSnapshot,
  onRetryLoad,
  onSelectRestore,
}: VersionHistoryCardProps) {
  const { locale, t } = useI18n();

  return (
    <>
      <Card surface="tile" padding="sm" className="space-y-3">
        <div className="flex items-center gap-2">
          <Camera className="h-4 w-4 text-[var(--accent-fg)]" aria-hidden="true" />
          <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">
            {t('editor.verSaveSnapshotTitle')}
          </h3>
        </div>
        <form onSubmit={onSaveSnapshot} className="space-y-2.5">
          <Input
            ref={snapshotInputRef}
            label={t('editor.verSnapshotLabel')}
            placeholder={t('editor.verSnapshotPlaceholder')}
            value={snapshotLabel}
            onChange={(e) => onSnapshotLabelChange(e.target.value)}
          />
          <Button
            type="submit"
            variant="primary"
            size="sm"
            className="w-full"
            loading={savingSnapshot}
            leftIcon={<Camera className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            {t('editor.verSaveSnapshotBtn')}
          </Button>
        </form>
      </Card>

      <Card surface="tile" padding="sm" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[var(--accent-fg)]" aria-hidden="true" />
            <h3 className="text-[14px] font-semibold text-[var(--ink-primary)]">
              {t('editor.verHistoryTitle')}
            </h3>
          </div>
          <Badge tone="neutral" className="tabular-nums">
            {versions.length}
          </Badge>
        </div>

        {loadingVersions && (
          <div className="space-y-2">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-14 w-full" />
          </div>
        )}

        {!loadingVersions && versionsError && (
          <ErrorBanner
            title={t('errors.loadFailed')}
            message={versionsError}
            onRetry={onRetryLoad}
          />
        )}

        {!loadingVersions && !versionsError && versions.length === 0 && (
          <EmptyState
            title={t('editor.verEmptyTitle')}
            description={t('editor.verEmptyDesc')}
          />
        )}

        {!loadingVersions && !versionsError && versions.length > 0 && (
          <ul className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {versions.map((ver) => (
              <li
                key={ver.id}
                className="flex items-center justify-between gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-3 py-2.5"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <Badge tone="neutral" className="tabular-nums">
                      v{ver.versionNumber}
                    </Badge>
                    <p className="truncate text-[13px] font-semibold text-[var(--ink-primary)]">
                      {ver.label}
                    </p>
                  </div>
                  <p className="mt-0.5 text-[11.5px] text-[var(--ink-muted)] tabular-nums">
                    {new Date(ver.createdAt).toLocaleString(LOCALE_META[locale].bcp47)}
                  </p>
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onSelectRestore(ver)}
                  leftIcon={<RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
                >
                  {t('editor.verRestoreBtn')}
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
