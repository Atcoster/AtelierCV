import * as React from 'react';
import { Save } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile } from '@/types';
import type { InlineFieldFix } from './types';

export function BulletQuantifyEditor({
  targetProfile,
  busy,
  onInlineFix,
}: {
  targetProfile: CareerProfile | null;
  busy: boolean;
  onInlineFix: (fix: InlineFieldFix) => Promise<void>;
}) {
  const { t } = useI18n();
  const candidates = React.useMemo(() => {
    if (!targetProfile) return [];
    const list: Array<{ workId: string; role: string; bulletIndex: number; text: string }> = [];
    for (const exp of targetProfile.workExperience) {
      exp.highlights.forEach((h, idx) => {
        if (h.trim() && !/\d/.test(h) && list.length < 3) {
          list.push({ workId: exp.id, role: exp.role || exp.company, bulletIndex: idx, text: h });
        }
      });
    }
    return list;
  }, [targetProfile]);

  const [selectedIdx, setSelectedIdx] = React.useState(0);
  const active = candidates[selectedIdx] ?? candidates[0] ?? null;
  const [draft, setDraft] = React.useState(active?.text ?? '');
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    setDraft(active?.text ?? '');
  }, [active?.workId, active?.bulletIndex, active?.text]);

  if (!active) return null;

  const appendHint = (snippet: string) => {
    setDraft((prev) => `${prev.replace(/[.\s]+$/, '')} (${snippet})`);
    inputRef.current?.focus();
  };

  return (
    <div className="pl-6 pt-1 space-y-1.5">
      <p className="text-[11.5px] text-[var(--ink-muted)]">{t('tools.qualityQuantifyHint')}</p>
      {candidates.length > 1 && (
        <div className="flex flex-wrap gap-1">
          {candidates.map((c, idx) => (
            <button
              key={`${c.workId}-${c.bulletIndex}`}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`rounded-md border px-2 py-0.5 text-[11px] font-medium transition-colors duration-150 ${
                idx === selectedIdx
                  ? 'border-[var(--accent)] bg-[var(--accent-tint)] text-[var(--accent-fg)]'
                  : 'border-[var(--border-hairline)] bg-[var(--bg-tile)] text-[var(--ink-secondary)]'
              }`}
            >
              {c.role} #{c.bulletIndex + 1}
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap gap-1">
        {[
          { label: t('tools.qualityMetricPromptPct'), hint: 'by __%' },
          { label: t('tools.qualityMetricPromptUsers'), hint: 'for __+ users' },
          { label: t('tools.qualityMetricPromptTeam'), hint: 'with a team of __' },
          { label: t('tools.qualityMetricPromptLatency'), hint: 'cutting time by __%' },
        ].map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={() => appendHint(chip.hint)}
            className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-tile)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--ink-primary)]"
          >
            {chip.label}
          </button>
        ))}
      </div>
      <div className="flex flex-col sm:flex-row sm:items-center gap-1.5">
        <div className="flex-1 min-w-0">
          <Input
            ref={inputRef}
            aria-label={t('tools.qualitySaveBulletBtn')}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
          />
        </div>
        <Button
          type="button"
          variant="secondary"
          size="sm"
          disabled={draft.trim().length < 5 || draft.trim() === active.text.trim() || busy}
          onClick={() => void onInlineFix({ kind: 'update-bullet', workId: active.workId, bulletIndex: active.bulletIndex, text: draft.trim() })}
          leftIcon={<Save className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('tools.qualitySaveBulletBtn')}
        </Button>
      </div>
    </div>
  );
}
