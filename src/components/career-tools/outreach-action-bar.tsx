import * as React from 'react';
import { BookmarkCheck, Check, ClipboardCopy, Mail, ShieldCheck } from 'lucide-react';
import type { JobApplication } from '@/types';
import { Badge, Button, Card, useToast } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { CharLimitBar } from './tool-metrics-primitives';
import type { OutreachKitResult, OutreachScenario, ToolsStudioContext } from './types';

export function resolveScenarioForStatus(status: string): OutreachScenario {
  if (status === 'offer') return 'offer-negotiation';
  if (status === 'interviewing') return 'interview-followup';
  return 'recruiter-outreach';
}

export function pickPriorityApplication(applications: JobApplication[]): JobApplication | null {
  if (applications.length === 0) return null;
  const offer = applications.find((a) => a.status === 'offer');
  if (offer) return offer;
  const interviewing = applications.find((a) => a.status === 'interviewing');
  if (interviewing) return interviewing;
  const screening = applications.find((a) => a.status === 'screening' || a.status === 'applied');
  if (screening) return screening;
  return applications.find((a) => a.status !== 'archived' && a.status !== 'rejected') ?? applications[0] ?? null;
}

export function OutreachActionBar({
  context,
  result,
  scenario,
  applicationId,
  selectedApp,
  targetRole,
  companyName,
}: {
  context: ToolsStudioContext;
  result: OutreachKitResult;
  scenario: OutreachScenario;
  applicationId: string;
  selectedApp: JobApplication | null;
  targetRole: string;
  companyName: string;
}) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [logging, setLogging] = React.useState(false);
  const [logged, setLogged] = React.useState(false);

  React.useEffect(() => {
    setLogged(false);
  }, [result, applicationId]);

  const handleOpenMail = () => {
    const to = encodeURIComponent(selectedApp?.recruiterEmail?.trim() || '');
    const subject = encodeURIComponent(result.subjectLine || `${targetRole || companyName} follow-up`);
    const body = encodeURIComponent(result.primaryMessage.text);
    window.location.href = `mailto:${to}?subject=${subject}&body=${body}`;
  };

  const handleLogTracker = async () => {
    if (!applicationId || logging || logged) return;
    setLogging(true);
    try {
      const summary = `${scenario}: ${result.subjectLine || targetRole || companyName}`.trim();
      const ok = await context.logApplicationOutreach(applicationId, summary);
      if (ok) {
        setLogged(true);
        pushToast({ title: t('tools.outreachLoggedTrackerToast'), tone: 'success' });
      }
    } finally {
      setLogging(false);
    }
  };

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={handleOpenMail}
        leftIcon={<Mail className="h-3.5 w-3.5" aria-hidden="true" />}
      >
        {t('tools.outreachOpenMail')}
      </Button>
      {applicationId && (
        <Button
          type="button"
          variant={logged ? 'secondary' : 'outline'}
          size="sm"
          loading={logging}
          disabled={logging || logged}
          onClick={() => void handleLogTracker()}
          leftIcon={logged ? <Check className="h-3.5 w-3.5" aria-hidden="true" /> : <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          {t('tools.outreachLogTracker')}
        </Button>
      )}
    </div>
  );
}

export function OutreachSecondaryCards({
  result,
  context,
}: {
  result: OutreachKitResult;
  context: ToolsStudioContext;
}) {
  const { t } = useI18n();
  return (
    <>
      {result.shortNote.text && (
        <Card surface="tile" padding="sm" className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Badge tone="neutral">{t('tools.tabLinkedin')}</Badge>
            <Button variant="outline" size="sm" onClick={() => void context.copyText(result.shortNote.text, t('tools.tabLinkedin'))} leftIcon={<ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />}>{t('tools.copyButton')}</Button>
          </div>
          <p className="whitespace-pre-line text-[13.5px] leading-relaxed text-[var(--ink-secondary)] select-text">{result.shortNote.text}</p>
          <CharLimitBar count={result.shortNote.charCount} maxChars={result.shortNote.maxChars} />
        </Card>
      )}
      {(result.talkingPoints.length > 0 || Boolean(result.negotiationLevers?.length)) && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {result.talkingPoints.length > 0 && (
            <Card surface="tray" padding="sm" className="space-y-1.5">
              <h3 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">{t('tools.outreachTalkingPoints')}</h3>
              <ul className="list-disc pl-4 space-y-1 text-[12.5px] text-[var(--ink-secondary)]">{result.talkingPoints.map((pt, i) => <li key={i}>{pt}</li>)}</ul>
            </Card>
          )}
          {Boolean(result.negotiationLevers?.length) && (
            <Card surface="tray" padding="sm" className="space-y-1.5">
              <h3 className="text-[13.5px] font-semibold text-[var(--ink-primary)]">{t('tools.outreachLeversTitle')}</h3>
              <ul className="list-disc pl-4 space-y-1 text-[12.5px] text-[var(--ink-secondary)]">{result.negotiationLevers?.map((lever, i) => <li key={i}>{lever}</li>)}</ul>
            </Card>
          )}
        </div>
      )}
      <p className="flex items-start gap-2 text-[12px] text-[var(--ink-muted)] px-1">
        <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--accent-fg)] mt-0.5" aria-hidden="true" />
        <span>{t('tools.outreachDisclaimer')}</span>
      </p>
    </>
  );
}
