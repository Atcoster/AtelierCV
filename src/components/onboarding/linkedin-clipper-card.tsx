import * as React from 'react';
import { Bookmark, Check, Copy, Puzzle } from 'lucide-react';
import { Badge, Button, Card, useToast } from '@/components/ui';
import { cn } from '@/lib/cn';
import { useI18n } from '@/lib/i18n';
import { buildLinkedInBookmarkletHref } from '@/lib/parsers/linkedin/clipper-protocol';

export interface LinkedInClipperCardProps {
  compact?: boolean;
}

/**
 * Zero-cost 1-click LinkedIn bookmarklet + Chrome/Edge extension card shown inside import guides.
 */
export function LinkedInClipperCard({ compact = false }: LinkedInClipperCardProps) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const bookmarkletRef = React.useRef<HTMLAnchorElement | null>(null);
  const [copied, setCopied] = React.useState(false);

  const bookmarkletHref = React.useMemo(() => {
    const origin =
      typeof window !== 'undefined' && window.location.origin.startsWith('http')
        ? window.location.origin
        : 'http://localhost:3000';
    try {
      return buildLinkedInBookmarkletHref(origin);
    } catch {
      return '';
    }
  }, []);

  React.useEffect(() => {
    const anchor = bookmarkletRef.current;
    if (!anchor || !bookmarkletHref) return;
    // Set javascript: bookmarklet URL via DOM attribute so users can drag it onto their bookmarks bar.
    anchor.setAttribute('href', bookmarkletHref);
  }, [bookmarkletHref]);

  const handleCopyBookmarklet = async () => {
    if (!bookmarkletHref || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(bookmarkletHref);
      setCopied(true);
      pushToast({
        tone: 'success',
        title: t('create.linkedinClipperCopiedTitle'),
        description: t('create.linkedinClipperCopiedDesc'),
      });
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      pushToast({
        tone: 'error',
        title: t('create.linkedinClipperCopyFailed'),
      });
    }
  };

  return (
    <Card
      surface="tray"
      padding={compact ? 'sm' : 'md'}
      className="space-y-2.5 border-[var(--border-strong)] bg-[var(--bg-tile)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Bookmark className="h-4 w-4 shrink-0 text-[var(--accent-fg)]" aria-hidden="true" />
          <h4 className="text-[13px] font-semibold text-[var(--ink-primary)]">
            {t('create.linkedinClipperTitle')}
          </h4>
        </div>
        <Badge tone="success">{t('create.linkedinClipperBadge')}</Badge>
      </div>

      <p className="text-[12.5px] leading-relaxed text-[var(--ink-secondary)]">
        {t('create.linkedinClipperDesc')}
      </p>

      <div className="flex flex-wrap items-center gap-2">
        <a
          ref={bookmarkletRef}
          href="#atelier-linkedin-clipper"
          draggable
          onClick={(e) => {
            e.preventDefault();
            void handleCopyBookmarklet();
          }}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg border px-3 min-h-[44px] sm:min-h-[32px] text-[12.5px] font-semibold cursor-grab active:cursor-grabbing',
            'border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-ink)] hover:bg-[var(--accent-hover)]',
            'transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]',
          )}
        >
          <Bookmark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{t('create.linkedinClipperDragBtn')}</span>
        </a>

        <Button
          type="button"
          variant="outline"
          size="sm"
          leftIcon={
            copied ? (
              <Check className="h-3.5 w-3.5 text-[var(--semantic-success)]" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
            )
          }
          onClick={() => void handleCopyBookmarklet()}
        >
          {copied ? t('create.linkedinClipperCopiedBtn') : t('create.linkedinClipperCopyBtn')}
        </Button>
      </div>

      <div className="flex items-start gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-2.5 py-2 text-[11.5px] text-[var(--ink-muted)] leading-snug">
        <Puzzle className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[var(--accent-fg)]" aria-hidden="true" />
        <span>{t('create.linkedinClipperExtHint')}</span>
      </div>
    </Card>
  );
}
