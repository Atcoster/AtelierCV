import { ArrowDown, ArrowUp, CheckCircle2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { Button, Textarea, Tooltip } from '@/components/ui';
import type { EditorAIAction } from '@/lib/ai';
import { lintBulletText, type BulletLintFlag } from '@/lib/ats';
import { useI18n } from '@/lib/i18n';
import { moveItem, removeAtIndex, updateAtIndex } from './list-helpers';

const FLAG_KEY: Record<BulletLintFlag, string> = {
  missingMetric: 'editor.bulletHintMissingMetric',
  weakVerb: 'editor.bulletHintWeakVerb',
  cliche: 'editor.bulletHintCliche',
  repeatedVerb: 'editor.bulletHintRepeatedVerb',
  tooShort: 'editor.bulletHintTooShort',
  tooLong: 'editor.bulletHintTooLong',
};

const FLAG_ACTION: Record<BulletLintFlag, EditorAIAction> = {
  missingMetric: 'make_impactful',
  weakVerb: 'make_impactful',
  cliche: 'make_impactful',
  repeatedVerb: 'make_impactful',
  tooShort: 'improve_paragraph',
  tooLong: 'make_shorter',
};

export function HighlightsListEditor({
  highlights,
  onChange,
  allowReorder = false,
  verbFreq,
  rewritingIndex = null,
  onAiRewriteBullet,
}: {
  highlights: string[];
  onChange: (next: string[]) => void;
  allowReorder?: boolean;
  verbFreq?: Map<string, number>;
  rewritingIndex?: number | null;
  onAiRewriteBullet?: (index: number, bullet: string, action?: EditorAIAction) => void;
}) {
  const { t } = useI18n();

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-medium text-[var(--ink-primary)]">
          {t('editor.bulletsCount', { count: highlights.length })}
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => onChange([...highlights, ''])}
          leftIcon={<Plus className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('editor.addBullet')}
        </Button>
      </div>

      {highlights.map((bullet, bIdx) => {
        const lint = lintBulletText(bullet, verbFreq);
        const isRewriting = rewritingIndex === bIdx;
        const canRewrite = Boolean(onAiRewriteBullet) && bullet.trim().length >= 12;

        return (
          <div
            key={bIdx}
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tile)] p-2.5 space-y-2"
          >
            <Textarea
              rows={2}
              className="w-full"
              aria-label={t('editor.bulletNumber', { n: bIdx + 1 })}
              value={bullet}
              onChange={(e) => onChange(updateAtIndex(highlights, bIdx, e.target.value))}
            />

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
                {lint.status === 'strong' && (
                  <div className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--semantic-success)]">
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{t('editor.bulletStrengthStrong')}</span>
                  </div>
                )}

                {lint.status === 'hint' &&
                  lint.flags.slice(0, 2).map((flag) => {
                    const chipLabel =
                      flag === 'repeatedVerb'
                        ? t(FLAG_KEY[flag], {
                            verb: lint.repeatedVerb ?? '',
                            count: lint.repeatedCount ?? 3,
                          })
                        : t(FLAG_KEY[flag]);
                    return canRewrite && onAiRewriteBullet ? (
                      <button
                        key={flag}
                        type="button"
                        disabled={rewritingIndex !== null}
                        onClick={() => onAiRewriteBullet(bIdx, bullet, FLAG_ACTION[flag])}
                        className="inline-flex items-center gap-1 rounded-md border border-[var(--accent)]/35 bg-[var(--accent-tint)]/55 px-2 py-1 min-h-[28px] text-[11px] font-medium text-[var(--accent-fg)] hover:bg-[var(--accent-tint)] transition-colors duration-150 disabled:opacity-50"
                      >
                        <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
                        <span>{chipLabel}</span>
                      </button>
                    ) : (
                      <span
                        key={flag}
                        className="inline-flex items-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-tray)] px-2 py-0.5 text-[11px] text-[var(--ink-secondary)]"
                      >
                        {chipLabel}
                      </span>
                    );
                  })}
              </div>

              <div className="flex items-center gap-1 shrink-0">
                {allowReorder && (
                  <>
                    <Button
                      variant="ghost"
                      size="icon"
                      data-touch-target="icon"
                      aria-label={t('editor.moveBulletUp')}
                      disabled={bIdx === 0}
                      onClick={() => onChange(moveItem(highlights, bIdx, bIdx - 1))}
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      data-touch-target="icon"
                      aria-label={t('editor.moveBulletDown')}
                      disabled={bIdx === highlights.length - 1}
                      onClick={() => onChange(moveItem(highlights, bIdx, bIdx + 1))}
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </Button>
                  </>
                )}
                {canRewrite && onAiRewriteBullet && (
                  <Tooltip content={t('editor.rewriteBulletAi')}>
                    <Button
                      variant="ghost"
                      size="icon"
                      data-touch-target="icon"
                      loading={isRewriting}
                      disabled={rewritingIndex !== null && !isRewriting}
                      aria-label={t('editor.rewriteBulletAi')}
                      onClick={() => onAiRewriteBullet(bIdx, bullet)}
                    >
                      <Sparkles className="h-3.5 w-3.5 text-[var(--accent-fg)]" aria-hidden="true" />
                    </Button>
                  </Tooltip>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  data-touch-target="icon"
                  aria-label={t('editor.removeBullet')}
                  onClick={() => onChange(removeAtIndex(highlights, bIdx))}
                >
                  <Trash2 className="h-3.5 w-3.5 text-[var(--semantic-danger)]" aria-hidden="true" />
                </Button>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
