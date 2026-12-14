import * as React from 'react';
import { Check, ClipboardCopy, Plus, RotateCcw, Sparkles, Undo2 } from 'lucide-react';
import { Badge, Button, Card, useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { LinkedInOptimizationResult, ToolsStudioContext } from './types';

export function ApplyUndoActions({ applied, disabled, applyLabel, copyLabel, onApply, onUndo, onCopy }: {
  applied: boolean; disabled: boolean; applyLabel: string; copyLabel: string;
  onApply: () => void; onUndo: () => void; onCopy: () => void;
}) {
  const { t } = useI18n();
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {applied ? (
        <>
          <Badge tone="success"><Check className="h-3 w-3" aria-hidden="true" />{t('tools.appliedUndo')}</Badge>
          <Button variant="outline" size="sm" disabled={disabled} onClick={onUndo} leftIcon={<RotateCcw className="h-3 w-3" aria-hidden="true" />}>{t('tools.undo')}</Button>
        </>
      ) : (
        <Button variant="secondary" size="sm" disabled={disabled} onClick={onApply}>{applyLabel}</Button>
      )}
      <Button variant="outline" size="sm" onClick={onCopy} leftIcon={<ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />}>{copyLabel}</Button>
    </div>
  );
}

export function LinkedInApplyComboButton({
  context,
  result,
  patching,
  setPatching,
}: {
  context: ToolsStudioContext;
  result: LinkedInOptimizationResult;
  patching: boolean;
  setPatching: (v: boolean) => void;
}) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [comboPrev, setComboPrev] = React.useState<{ headline: string; summary: string } | null>(null);
  const topHeadline = result.headlines[0]?.text;
  const topAbout = result.aboutVariations[0]?.text;
  const topSkills = result.keywordCoverage.suggested.slice(0, 5);
  if (!context.profile || (!topHeadline && !topAbout && topSkills.length === 0)) return null;

  const handleApplyCombo = async () => {
    setPatching(true);
    try {
      const patched = await context.applyProfilePatch({
        headline: topHeadline,
        summary: topAbout,
        addSkills: topSkills.length > 0 ? topSkills : undefined,
      });
      if (patched) {
        setComboPrev(patched.previous);
        pushToast({ title: t('tools.linkedinComboApplied'), tone: 'success' });
      }
    } catch (err) {
      pushToast({ title: err instanceof Error ? err.message : t('tools.linkedinFailed'), tone: 'error' });
    } finally {
      setPatching(false);
    }
  };

  const handleUndoCombo = async () => {
    if (!comboPrev) return;
    setPatching(true);
    try {
      await context.applyProfilePatch({ headline: comboPrev.headline, summary: comboPrev.summary });
      setComboPrev(null);
      pushToast({ title: t('tools.qualityUndoneToast'), tone: 'info' });
    } catch (err) {
      pushToast({ title: err instanceof Error ? err.message : t('tools.linkedinFailed'), tone: 'error' });
    } finally {
      setPatching(false);
    }
  };

  return (
    <div className="inline-flex items-center gap-1.5">
      <Button
        type="button"
        variant="primary"
        size="sm"
        loading={patching}
        disabled={patching}
        onClick={() => void handleApplyCombo()}
        leftIcon={<Sparkles className="h-3.5 w-3.5" aria-hidden="true" />}
      >
        {t('tools.linkedinApplyCombo')}
      </Button>
      {comboPrev && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={patching}
          onClick={() => void handleUndoCombo()}
          leftIcon={<Undo2 className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('tools.qualityUndoFix')}
        </Button>
      )}
    </div>
  );
}

export function LinkedInKeywordsCard({
  result,
  context,
}: {
  result: LinkedInOptimizationResult;
  context: ToolsStudioContext;
}) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [savingSkill, setSavingSkill] = React.useState<string | null>(null);
  const [addedSkills, setAddedSkills] = React.useState<string[]>([]);

  const hasAny =
    result.featuredSkills.length > 0 ||
    result.keywordCoverage.matched.length > 0 ||
    result.keywordCoverage.suggested.length > 0;
  if (!hasAny) return null;

  const profileSkillSet = new Set(
    (context.profile?.skills ?? []).map((s) => s.name.trim().toLowerCase()),
  );

  const handleAddSkill = async (skill: string) => {
    setSavingSkill(skill);
    try {
      const patched = await context.applyProfilePatch({ addSkills: [skill] });
      if (patched) {
        setAddedSkills((prev) => (prev.includes(skill) ? prev : [...prev, skill]));
        pushToast({ title: t('tools.gapAddedAllToast', { count: 1 }), tone: 'success' });
      }
    } catch (err) {
      pushToast({ title: err instanceof Error ? err.message : t('tools.gapFailed'), tone: 'error' });
    } finally {
      setSavingSkill(null);
    }
  };

  return (
    <Card surface="tray" padding="sm" className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">{t('tools.linkedinFeaturedSkills')}</h3>
        {result.keywordCoverage.suggested.length > 0 && context.profile && (
          <span className="text-[11.5px] text-[var(--ink-muted)]">{t('tools.qualityAddKeywordHint')}</span>
        )}
      </div>
      <div className="flex flex-wrap gap-1.5">
        {result.featuredSkills.map((s) => (
          <Badge key={s} tone="accent">{s}</Badge>
        ))}
        {result.keywordCoverage.matched.map((k) => (
          <Badge key={`m-${k}`} tone="success">{k}</Badge>
        ))}
        {result.keywordCoverage.suggested.map((k) => {
          const alreadyAdded = addedSkills.includes(k) || profileSkillSet.has(k.trim().toLowerCase());
          if (!context.profile || alreadyAdded) {
            return (
              <Badge key={`s-${k}`} tone={alreadyAdded ? 'success' : 'neutral'}>
                {alreadyAdded ? (
                  <span className="inline-flex items-center gap-1">
                    <Check className="h-3 w-3" aria-hidden="true" />
                    {k}
                  </span>
                ) : `+ ${k}`}
              </Badge>
            );
          }
          return (
            <Button
              key={`s-${k}`}
              type="button"
              variant="outline"
              size="sm"
              loading={savingSkill === k}
              disabled={savingSkill !== null}
              onClick={() => void handleAddSkill(k)}
              leftIcon={<Plus className="h-3 w-3" aria-hidden="true" />}
              className="h-6 px-2 text-xs rounded-md"
            >
              {k}
            </Button>
          );
        })}
      </div>
    </Card>
  );
}
