import * as React from 'react';
import { AlertCircle, AlertTriangle, ArrowUpRight, Check, Info, Lightbulb, X } from 'lucide-react';
import type { CareerProfile, WorkMode } from '@/types';
import { Button, Input, Textarea, useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/cn';
import {
  addDetectedSkills, applyCoachBullet, applyCoachBullets, buildCoachProfileSnapshot,
  fixLowercaseBullet, mergeExperienceIntoPrevious, mergeSameCompanyRoles,
  type CoachApiResponse, type SmartCoachItem, type SmartCoachTab,
} from './smart-coach-utils';
import { resolveCoachItemCopy } from './unassigned-inbox-utils';

export { resolveCoachItemCopy } from './unassigned-inbox-utils';

const WORK_MODE_PILLS: ReadonlyArray<{ value: Exclude<WorkMode, ''>; labelKey: string }> = [
  { value: 'remote', labelKey: 'profile.workModeRemote' },
  { value: 'hybrid', labelKey: 'profile.workModeHybrid' },
  { value: 'onsite', labelKey: 'profile.workModeOnsite' },
];

export interface SmartCoachCardProps {
  item: SmartCoachItem;
  profile: CareerProfile;
  highlighted?: boolean;
  onChangeProfile: (updater: (prev: CareerProfile) => CareerProfile) => void;
  onJumpToTarget: (tab: SmartCoachTab, targetId: string) => void;
  onDismiss: (id: string) => void;
}

export function SmartCoachCard({ item, profile, highlighted, onChangeProfile, onJumpToTarget, onDismiss }: SmartCoachCardProps) {
  const { t, locale } = useI18n();
  const { pushToast } = useToast();
  const [dateValue, setDateValue] = React.useState('');
  const [userContext, setUserContext] = React.useState('');
  const [aiLoading, setAiLoading] = React.useState(false);
  const [aiError, setAiError] = React.useState<string | null>(null);
  const [aiResult, setAiResult] = React.useState<CoachApiResponse | null>(null);
  const [editableSuggestions, setEditableSuggestions] = React.useState<string[]>([]);

  const copy = resolveCoachItemCopy(item, t);
  const applyFix = (updater: (prev: CareerProfile) => CareerProfile) => {
    onChangeProfile(updater);
    pushToast({ title: t('profile.coachAppliedToast'), tone: 'success' });
  };

  const runAiCoach = async () => {
    setAiLoading(true);
    setAiError(null);
    const action =
      item.kind === 'weak-role-desc'
        ? 'suggest-role-bullets'
        : item.kind === 'weak-phrasing'
          ? 'polish-bullet'
          : item.kind === 'detected-skills'
            ? 'suggest-skills'
            : 'draft-summary';
    const exp = item.expId ? profile.workExperience.find((e) => e.id === item.expId) : undefined;
    try {
      const res = await fetch('/api/profile/coach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action, locale,
          role: exp?.role.slice(0, 160) ?? item.role?.slice(0, 160), company: exp?.company.slice(0, 160) ?? item.company?.slice(0, 160),
          technologies: (exp?.technologies ?? item.technologies ?? []).slice(0, 25),
          existingSummary: exp?.summary.slice(0, 1200) ?? profile.summary.slice(0, 1200),
          existingBullets: exp?.highlights.filter((h) => h.trim()).slice(0, 15),
          userContext: userContext.trim().slice(0, 600) || undefined, bulletText: item.bulletText?.slice(0, 400),
          profileSnapshot: buildCoachProfileSnapshot(profile),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as Partial<CoachApiResponse> & { error?: string };
      if (!res.ok || !Array.isArray(data.suggestions)) throw new Error(data.error || t('profile.coachErrorFallback'));
      const result: CoachApiResponse = { action, mode: data.mode ?? 'smart-local', providerUsed: data.providerUsed, guidance: data.guidance ?? '', questions: data.questions ?? [], suggestions: data.suggestions, suggestedHeadline: data.suggestedHeadline };
      setAiResult(result);
      setEditableSuggestions(result.suggestions);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : t('profile.coachErrorFallback'));
    } finally {
      setAiLoading(false);
    }
  };

  const saveInlineDate = () => {
    const clean = dateValue.trim();
    if (!clean) return;
    if (item.kind === 'missing-start-date' && item.expId) applyFix((p) => ({ ...p, workExperience: p.workExperience.map((e) => (e.id === item.expId ? { ...e, startDate: clean } : e)) }));
    else if (item.kind === 'missing-end-date' && item.expId) applyFix((p) => ({ ...p, workExperience: p.workExperience.map((e) => (e.id === item.expId ? { ...e, endDate: clean, isCurrent: false } : e)) }));
    else if (item.kind === 'missing-edu-dates' && item.eduId) applyFix((p) => ({ ...p, education: p.education.map((e) => (e.id === item.eduId ? { ...e, endDate: clean } : e)) }));
    setDateValue('');
  };

  const isDateKind = item.kind === 'missing-start-date' || item.kind === 'missing-end-date' || item.kind === 'missing-edu-dates';
  const isSummaryKind = item.kind === 'missing-summary' || item.kind === 'missing-headline';
  const isAiKind = item.kind === 'weak-role-desc' || isSummaryKind || item.kind === 'weak-phrasing' || item.kind === 'detected-skills';
  const SeverityIcon = item.severity === 'error' ? AlertCircle : item.severity === 'warning' ? AlertTriangle : Info;
  const iconTone = item.severity === 'error' ? 'text-[var(--semantic-danger)]' : item.severity === 'warning' ? 'text-[var(--semantic-warning)]' : 'text-[var(--semantic-info)]';

  return (
    <div className={cn('flex flex-col justify-between gap-3 rounded-xl border bg-[var(--bg-tile)] p-3.5', highlighted ? 'border-[var(--accent)]' : 'border-[var(--border-hairline)]')}>
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 min-w-0">
          <SeverityIcon className={cn('h-4 w-4 shrink-0 mt-0.5', iconTone)} aria-hidden="true" />
          <div className="min-w-0 space-y-0.5">
            <p className="text-[13px] font-semibold text-[var(--ink-primary)] leading-snug">{copy.title}</p>
            <p className="text-[12.5px] text-[var(--ink-secondary)] leading-relaxed">{copy.desc}</p>
            {copy.hint && <p className="text-[12px] font-medium text-[var(--accent-fg)]">{copy.hint}</p>}
          </div>
        </div>
        <Button variant="ghost" size="icon" className="shrink-0 -mr-1 -mt-1" aria-label={t('profile.coachDismiss')} title={t('profile.coachDismiss')} onClick={() => onDismiss(item.id)}>
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </Button>
      </div>

      {isDateKind && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="w-48 shrink-0"><Input aria-label={t('profile.coachDatePlaceholder')} placeholder={t('profile.coachDatePlaceholder')} value={dateValue} onChange={(e) => setDateValue(e.target.value)} className="font-mono-tabular text-[13px]" /></div>
          <Button variant="primary" size="sm" disabled={!dateValue.trim()} onClick={saveInlineDate}>{t('profile.coachSaveDateBtn')}</Button>
          {item.kind === 'missing-end-date' && item.expId && (
            <Button variant="outline" size="sm" onClick={() => applyFix((p) => ({ ...p, workExperience: p.workExperience.map((e) => (e.id === item.expId ? { ...e, isCurrent: true, endDate: 'Present' } : e)) }))}>{t('profile.coachMarkCurrentBtn')}</Button>
          )}
        </div>
      )}

      {item.kind === 'weak-role-desc' && <Textarea rows={1} aria-label={t('profile.coachContextPlaceholder')} placeholder={t('profile.coachContextPlaceholder')} value={userContext} onChange={(e) => setUserContext(e.target.value)} />}

      {aiError && <p role="alert" className="rounded-lg border border-[var(--semantic-danger)]/30 bg-[var(--semantic-danger-bg)] px-2.5 py-2 text-[12px] text-[var(--semantic-danger)]">{aiError}</p>}

      {aiResult && (
        <div className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3 space-y-2.5 text-[12.5px]">
          {aiResult.guidance && <p className="text-[var(--ink-secondary)] leading-relaxed">{aiResult.guidance}</p>}
          {aiResult.questions.length > 0 && (
            <div className="space-y-1">
              <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">{t('profile.coachQuestionsLabel')}</p>
              <ul className="list-disc pl-4 space-y-0.5 text-[var(--ink-secondary)]">{aiResult.questions.map((q, i) => <li key={i}>{q}</li>)}</ul>
            </div>
          )}
          {editableSuggestions.length > 0 && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11.5px] font-semibold uppercase tracking-[0.06em] text-[var(--ink-muted)]">{t('profile.coachSuggestionsLabel')}</p>
                {item.kind === 'weak-role-desc' && item.expId && editableSuggestions.length > 1 && (
                  <Button variant="outline" size="sm" onClick={() => { applyFix((p) => applyCoachBullets(p, item.expId!, editableSuggestions)); setAiResult(null); }}>{t('profile.coachApplyAllBulletsBtn')}</Button>
                )}
              </div>
              {editableSuggestions.map((text, idx) => (
                <div key={idx} className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-start">
                  <div className="flex-1 min-w-0"><Textarea rows={1} aria-label={`${t('profile.coachSuggestionsLabel')} ${idx + 1}`} value={text} onChange={(e) => setEditableSuggestions((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))} /></div>
                  <Button variant="primary" size="sm" leftIcon={<Check className="h-3.5 w-3.5" aria-hidden="true" />} onClick={() => {
                    if (isSummaryKind) applyFix((p) => ({ ...p, summary: item.kind === 'missing-summary' || p.summary.trim().length < 40 ? text.trim() : p.summary, headline: p.headline.trim() || aiResult.suggestedHeadline?.trim() || (item.kind === 'missing-headline' ? text.trim().slice(0, 120) : p.headline) }));
                    else if (item.kind === 'detected-skills') applyFix((p) => addDetectedSkills(p, text.split(/[,;\n]+/).map((s) => s.trim()).filter(Boolean)));
                    else if (item.expId) applyFix((p) => applyCoachBullet(p, item.expId!, text, item.kind === 'weak-phrasing' ? item.bulletIndex : undefined));
                    setAiResult(null);
                  }}>
                    {isSummaryKind ? t('profile.coachApplySummaryBtn') : item.kind === 'detected-skills' ? t('tools.addSkillBtn') : t('profile.coachApplyBulletBtn')}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 pt-0.5">
        {item.kind === 'missing-work-mode' && item.expId && WORK_MODE_PILLS.map((pill) => (
          <Button
            key={pill.value}
            variant="outline"
            size="sm"
            onClick={() => applyFix((p) => ({ ...p, workExperience: p.workExperience.map((e) => (e.id === item.expId ? { ...e, workMode: pill.value } : e)) }))}
          >
            {t(pill.labelKey)}
          </Button>
        ))}
        {item.kind === 'same-company-merge' && item.expId && item.secondaryExpId && <Button variant="primary" size="sm" onClick={() => applyFix((p) => mergeSameCompanyRoles(p, item.expId!, item.secondaryExpId!))}>{t('profile.coachMergeSameCompanyBtn')}</Button>}
        {item.kind === 'suspicious-split' && item.expId && item.previousExpId && <Button variant="primary" size="sm" onClick={() => applyFix((p) => mergeExperienceIntoPrevious(p, item.expId!))}>{t('profile.coachMergePrevBtn')}</Button>}
        {item.kind === 'suspicious-split' && item.expId && <Button variant="outline" size="sm" onClick={() => applyFix((p) => ({ ...p, workExperience: p.workExperience.filter((e) => e.id !== item.expId) }))}>{t('profile.coachRemoveBrokenBtn')}</Button>}
        {item.kind === 'detected-skills' && item.skills && <Button variant="primary" size="sm" onClick={() => applyFix((p) => addDetectedSkills(p, item.skills!))}>{t('profile.coachAddSkillsBtn', { count: item.skills.length })}</Button>}
        {item.kind === 'lowercase-bullet' && item.expId && typeof item.bulletIndex === 'number' && <Button variant="primary" size="sm" onClick={() => applyFix((p) => fixLowercaseBullet(p, item.expId!, item.bulletIndex!))}>{t('profile.coachFixNowBtn')}</Button>}
        {item.kind === 'duplicate-role' && item.expId && <Button variant="primary" size="sm" onClick={() => applyFix((p) => ({ ...p, workExperience: p.workExperience.filter((e) => e.id !== item.expId) }))}>{t('profile.coachFixNowBtn')}</Button>}
        {isAiKind && (
          <Button variant="primary" size="sm" loading={aiLoading} leftIcon={<Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />} onClick={() => void runAiCoach()}>
            {aiLoading ? t('profile.coachAiLoading') : t('profile.coachAiSuggestBtn')}
          </Button>
        )}
        <Button variant="ghost" size="sm" rightIcon={<ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />} onClick={() => onJumpToTarget(item.tab, item.targetId)}>{t('profile.coachJumpToField')}</Button>
      </div>
    </div>
  );
}
