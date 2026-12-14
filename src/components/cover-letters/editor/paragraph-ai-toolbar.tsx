import * as React from 'react';
import { Minimize2, Sparkles } from 'lucide-react';
import { Button, Textarea, useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export interface ParagraphAiToolbarProps {
  letterId: string;
  text: string;
  onApplyText: (nextText: string) => void;
}

/**
 * Compact per-paragraph AI polish & tighten controls for Cover Letters.
 */
export function ParagraphAiToolbar({
  letterId,
  text,
  onApplyText,
}: ParagraphAiToolbarProps) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [busyAction, setBusyAction] = React.useState<'make_impactful' | 'make_shorter' | null>(null);

  const runAction = async (action: 'make_impactful' | 'make_shorter') => {
    if (busyAction || text.trim().length < 10) return;
    setBusyAction(action);
    try {
      const res = await fetch(`/api/cover-letters/${letterId}/assist`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, paragraphText: text }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        suggestions?: Array<{ text?: string }>;
      };
      if (!res.ok) throw new Error(data.error || t('coverLetters.polishErrorFallback'));
      const candidate = data.suggestions?.[0]?.text?.trim();
      if (!candidate) throw new Error(t('coverLetters.polishErrorFallback'));
      onApplyText(candidate);
      pushToast({
        tone: 'success',
        title: t('coverLetters.paragraphAiSuccessTitle'),
        description: t('coverLetters.paragraphAiSuccessDesc'),
      });
    } catch (err) {
      pushToast({
        tone: 'error',
        title: t('coverLetters.polishErrorTitle'),
        description: err instanceof Error ? err.message : t('coverLetters.polishErrorFallback'),
      });
    } finally {
      setBusyAction(null);
    }
  };

  const disabled = text.trim().length < 10;

  return (
    <div className="flex items-center gap-1">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={disabled || busyAction !== null}
        loading={busyAction === 'make_impactful'}
        onClick={() => void runAction('make_impactful')}
        leftIcon={<Sparkles className="h-3 w-3 text-[var(--accent-fg)]" aria-hidden="true" />}
      >
        {t('coverLetters.paragraphAiPolishBtn')}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={disabled || busyAction !== null}
        loading={busyAction === 'make_shorter'}
        onClick={() => void runAction('make_shorter')}
        leftIcon={<Minimize2 className="h-3 w-3" aria-hidden="true" />}
      >
        {t('coverLetters.paragraphAiTightenBtn')}
      </Button>
    </div>
  );
}

export function CoverLetterParagraphField({
  letterId,
  label,
  placeholder,
  rows,
  value,
  onChange,
  extraAction,
}: {
  letterId: string;
  label: string;
  placeholder: string;
  rows: number;
  value: string;
  onChange: (next: string) => void;
  extraAction?: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-[var(--ink-primary)]">{label}</span>
        <div className="flex items-center gap-1">
          <ParagraphAiToolbar letterId={letterId} text={value} onApplyText={onChange} />
          {extraAction}
        </div>
      </div>
      <Textarea
        aria-label={label}
        placeholder={placeholder}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
