import type { CareerProfile } from '@/types';
import { Card, CardDescription, CardHeader, CardTitle, Input, Textarea } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

export interface PersonalHeadlineCardProps {
  headline: string;
  summary: string;
  onChange: (updater: (prev: CareerProfile) => CareerProfile) => void;
}

export function PersonalHeadlineCard({
  headline,
  summary,
  onChange,
}: PersonalHeadlineCardProps) {
  const { t } = useI18n();

  return (
    <Card surface="tile" padding="lg" data-coach-target="summary" className="space-y-4">
      <CardHeader className="mb-0">
        <div>
          <CardTitle>
            {t('profile.headline')} &amp; {t('profile.summary')}
          </CardTitle>
          <CardDescription>{t('profile.subtitle')}</CardDescription>
        </div>
      </CardHeader>

      <Input
        label={t('profile.fieldHeadline')}
        value={headline}
        onChange={(e) => onChange((prev) => ({ ...prev, headline: e.target.value }))}
        placeholder={t('profile.placeholderHeadline')}
      />

      <Textarea
        label={t('profile.summaryFieldLabel')}
        rows={5}
        value={summary}
        onChange={(e) => onChange((prev) => ({ ...prev, summary: e.target.value }))}
        placeholder={t('profile.summaryPlaceholder')}
        hint={t('profile.charCount', { count: summary.trim().length })}
      />
    </Card>
  );
}
