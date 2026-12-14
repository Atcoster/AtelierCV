import type * as React from 'react';
import { Mail, UserRound } from 'lucide-react';
import { Input, Textarea } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { ApplicationDossierDraft } from './dossier-helpers';

export interface DossierContactNotesProps {
  form: ApplicationDossierDraft;
  recruiterEmailError?: string;
  onClearEmailError?: () => void;
  onUpdateForm: React.Dispatch<React.SetStateAction<ApplicationDossierDraft>>;
}

export function DossierContactNotes({
  form,
  recruiterEmailError,
  onClearEmailError,
  onUpdateForm,
}: DossierContactNotesProps) {
  const { t } = useI18n();

  return (
    <>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Input
          label={t('applications.recruiterNameLabel')}
          placeholder={t('applications.recruiterNamePlaceholder')}
          value={form.recruiterName}
          leftAddon={<UserRound className="h-4 w-4" aria-hidden="true" />}
          onChange={(e) =>
            onUpdateForm((prev) => ({ ...prev, recruiterName: e.target.value }))
          }
        />
        <Input
          label={t('applications.recruiterEmailLabel')}
          type="email"
          placeholder={t('applications.recruiterEmailPlaceholder')}
          value={form.recruiterEmail}
          error={recruiterEmailError}
          leftAddon={<Mail className="h-4 w-4" aria-hidden="true" />}
          onChange={(e) => {
            onUpdateForm((prev) => ({ ...prev, recruiterEmail: e.target.value }));
            if (recruiterEmailError) onClearEmailError?.();
          }}
        />
      </div>

      <Input
        label={t('applications.nextStepLabel')}
        placeholder={t('applications.nextStepPlaceholder')}
        value={form.nextStep}
        onChange={(e) =>
          onUpdateForm((prev) => ({ ...prev, nextStep: e.target.value }))
        }
      />

      <Textarea
        label={t('applications.notesPrepLabel')}
        rows={4}
        placeholder={t('applications.notesPrepPlaceholder')}
        value={form.notes}
        onChange={(e) =>
          onUpdateForm((prev) => ({ ...prev, notes: e.target.value }))
        }
      />
    </>
  );
}
