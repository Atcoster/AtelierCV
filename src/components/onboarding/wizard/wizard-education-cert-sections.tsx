import { Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Input } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import type { CareerProfile, CertificationItem, EducationItem } from '@/types';
import { removeById, updateById } from '../profile-item-helpers';
import { createEmptyCertification, createEmptyEducation } from './wizard-helpers';

export interface WizardProfileSectionProps {
  profile: CareerProfile;
  onChange: (next: CareerProfile) => void;
}

export function WizardEducationSection({ profile, onChange }: WizardProfileSectionProps) {
  const { t } = useI18n();
  const updateEdu = (id: string, patch: Partial<EducationItem>) =>
    onChange({ ...profile, education: updateById(profile.education, id, patch) });

  return (
    <div className="space-y-4">
      {profile.education.map((edu, idx) => (
        <Card key={edu.id} surface="tray" padding="md" className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <Badge tone="neutral">{t('create.wizardEducationNumber', { n: idx + 1 })}</Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={() =>
                onChange({ ...profile, education: removeById(profile.education, edu.id) })
              }
            >
              {t('common.remove')}
            </Button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label={t('profile.fieldInstitution')}
              placeholder={t('create.wizardInstitutionPlaceholder')}
              value={edu.institution}
              onChange={(e) => updateEdu(edu.id, { institution: e.target.value })}
            />
            <Input
              label={t('profile.fieldDegree')}
              placeholder={t('create.wizardDegreePlaceholder')}
              value={edu.degree}
              onChange={(e) => updateEdu(edu.id, { degree: e.target.value })}
            />
            <Input
              label={t('create.wizardStartYearLabel')}
              placeholder="2016"
              value={edu.startDate}
              onChange={(e) => updateEdu(edu.id, { startDate: e.target.value })}
            />
            <Input
              label={t('create.wizardEndYearLabel')}
              placeholder="2018"
              value={edu.endDate}
              onChange={(e) => updateEdu(edu.id, { endDate: e.target.value })}
            />
          </div>
        </Card>
      ))}
      <Button
        variant="outline"
        onClick={() =>
          onChange({ ...profile, education: [...profile.education, createEmptyEducation()] })
        }
        leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
      >
        {t('create.wizardAddEducation')}
      </Button>
    </div>
  );
}

export function WizardCertificationsSection({ profile, onChange }: WizardProfileSectionProps) {
  const { t } = useI18n();
  const updateCert = (id: string, patch: Partial<CertificationItem>) =>
    onChange({ ...profile, certifications: updateById(profile.certifications, id, patch) });

  return (
    <div className="space-y-3">
      {profile.certifications.map((cert) => (
        <Card
          key={cert.id}
          surface="tray"
          padding="sm"
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
        >
          <Input
            label={t('profile.fieldCertification')}
            placeholder={t('create.wizardCertPlaceholder')}
            value={cert.name}
            onChange={(e) => updateCert(cert.id, { name: e.target.value })}
          />
          <Input
            label={t('profile.fieldIssuer')}
            placeholder={t('create.wizardIssuerPlaceholder')}
            value={cert.issuer}
            onChange={(e) => updateCert(cert.id, { issuer: e.target.value })}
          />
          <div className="flex items-end gap-2">
            <Input
              label={t('create.wizardYearDateLabel')}
              placeholder="2024"
              value={cert.issueDate}
              onChange={(e) => updateCert(cert.id, { issueDate: e.target.value })}
            />
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('profile.removeCertificationAria')}
              onClick={() =>
                onChange({
                  ...profile,
                  certifications: removeById(profile.certifications, cert.id),
                })
              }
            >
              <Trash2 className="h-4 w-4 text-[var(--semantic-danger)]" aria-hidden="true" />
            </Button>
          </div>
        </Card>
      ))}
      <Button
        variant="outline"
        onClick={() =>
          onChange({
            ...profile,
            certifications: [...profile.certifications, createEmptyCertification()],
          })
        }
        leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
      >
        {t('create.addCertification')}
      </Button>
    </div>
  );
}
