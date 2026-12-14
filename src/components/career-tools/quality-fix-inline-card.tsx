import * as React from 'react';
import { Plus, Save } from 'lucide-react';
import { Button, Input } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile } from '@/types';
import { BulletQuantifyEditor } from './quality-bullet-quantify-editor';
import type { InlineFieldFix } from './types';

export interface QualityFixInlineCardProps {
  checkId: string;
  targetProfile: CareerProfile | null;
  missingKeywords: string[];
  busy: boolean;
  onInlineFix: (fix: InlineFieldFix) => Promise<void>;
}

const CONTACT_FIELD_MAP: Record<
  string,
  {
    inputField: 'phone' | 'email' | 'location' | 'linkedin';
    profileField: 'phone' | 'email' | 'location' | 'linkedinUrl';
    placeholderKey: string;
    type?: string;
  }
> = {
  'ats-contact-phone': { inputField: 'phone', profileField: 'phone', placeholderKey: 'tools.qualityPhonePlaceholder', type: 'tel' },
  'ats-contact-email': { inputField: 'email', profileField: 'email', placeholderKey: 'tools.qualityEmailPlaceholder', type: 'email' },
  'ats-contact-location': { inputField: 'location', profileField: 'location', placeholderKey: 'tools.qualityLocationPlaceholder' },
  'ats-contact-links': { inputField: 'linkedin', profileField: 'linkedinUrl', placeholderKey: 'tools.qualityLinkPlaceholder', type: 'url' },
};

function ContactQuickEditor({
  checkId,
  targetProfile,
  busy,
  onInlineFix,
}: {
  checkId: string;
  targetProfile: CareerProfile | null;
  busy: boolean;
  onInlineFix: (fix: InlineFieldFix) => Promise<void>;
}) {
  const { t } = useI18n();
  const cfg = CONTACT_FIELD_MAP[checkId];
  const current = cfg && targetProfile ? targetProfile.personalDetails[cfg.profileField] : '';
  const [value, setValue] = React.useState(current || '');
  React.useEffect(() => {
    setValue(current || '');
  }, [current, checkId]);

  if (!cfg) return null;
  const handleSave = () => {
    if (!value.trim() || busy) return;
    void onInlineFix({ kind: 'contact', [cfg.inputField]: value.trim() });
  };

  return (
    <div className="pl-6 pt-1 space-y-1.5">
      <p className="text-[11.5px] text-[var(--ink-muted)]">{t('tools.qualityGuidedContactHint')}</p>
      <div className="flex flex-col sm:flex-row sm:items-center gap-1.5">
        <div className="flex-1 min-w-0">
          <Input
            type={cfg.type ?? 'text'}
            aria-label={t(cfg.placeholderKey)}
            placeholder={t(cfg.placeholderKey)}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleSave(); } }}
          />
        </div>
        <Button type="button" variant="secondary" size="sm" disabled={!value.trim() || busy} onClick={handleSave} leftIcon={<Save className="h-3.5 w-3.5" aria-hidden="true" />}>
          {t('tools.qualitySaveFieldBtn')}
        </Button>
      </div>
    </div>
  );
}

export function QualityFixInlineCard({
  checkId,
  targetProfile,
  missingKeywords,
  busy,
  onInlineFix,
}: QualityFixInlineCardProps) {
  const { t } = useI18n();

  if (checkId in CONTACT_FIELD_MAP) {
    return <ContactQuickEditor checkId={checkId} targetProfile={targetProfile} busy={busy} onInlineFix={onInlineFix} />;
  }

  if (checkId === 'content-quantification' || checkId === 'content-achievement-density') {
    return <BulletQuantifyEditor targetProfile={targetProfile} busy={busy} onInlineFix={onInlineFix} />;
  }

  if ((checkId === 'ats-keywords' || checkId === 'ats-must-have-skills') && missingKeywords.length > 0) {
    return (
      <div className="pl-6 pt-1 space-y-1.5">
        <p className="text-[11.5px] text-[var(--ink-muted)]">{t('tools.qualityAddKeywordHint')}</p>
        <div className="flex flex-wrap gap-1.5">
          {missingKeywords.slice(0, 6).map((kw) => (
            <Button
              key={kw}
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => void onInlineFix({ kind: 'add-skills', skills: [kw] })}
              leftIcon={<Plus className="h-3 w-3" aria-hidden="true" />}
            >
              {kw}
            </Button>
          ))}
        </div>
      </div>
    );
  }

  return null;
}
