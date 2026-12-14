import type { CareerProfile, CertificationItem } from '@/types';
import { Input } from '@/components/ui';
import { useI18n } from '@/lib/i18n';
import { ProfileEntryHeader, ProfileSectionCard } from './profile-entry-card';
import { createBlankCertification } from './section-factories';
import { updateItemById, type PendingRemoveState } from './section-helpers';

export interface CertificationsSectionProps {
  certifications: CertificationItem[];
  onChange: (updater: (prev: CareerProfile) => CareerProfile) => void;
  onRequestRemove: (target: PendingRemoveState<'certification' | 'language' | 'project'>) => void;
}

export function CertificationsSection({
  certifications,
  onChange,
  onRequestRemove,
}: CertificationsSectionProps) {
  const { t } = useI18n();

  const updateCert = (id: string, patch: Partial<CertificationItem>) => {
    onChange((prev) => ({
      ...prev,
      certifications: updateItemById(prev.certifications, id, patch),
    }));
  };

  const addCertification = () => {
    const fresh = createBlankCertification();
    onChange((prev) => ({ ...prev, certifications: [...prev.certifications, fresh] }));
  };

  return (
    <ProfileSectionCard
      title={`${t('profile.certifications')} (${certifications.length})`}
      description={t('profile.certificationsDesc')}
      addLabel={t('profile.addEntry')}
      onAdd={addCertification}
    >
      {certifications.map((cert) => (
        <div
          key={cert.id}
          className="rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-4 space-y-3"
        >
          <ProfileEntryHeader
            title={cert.name || t('profile.newCertification')}
            removeAriaLabel={t('profile.removeCertificationAria')}
            onRemove={() =>
              onRequestRemove({
                type: 'certification',
                id: cert.id,
                label: cert.name || t('profile.thisCertification'),
              })
            }
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label={t('profile.fieldCertificationName')}
              value={cert.name}
              onChange={(e) => updateCert(cert.id, { name: e.target.value })}
            />
            <Input
              label={t('profile.fieldIssuer')}
              value={cert.issuer}
              onChange={(e) => updateCert(cert.id, { issuer: e.target.value })}
            />
            <Input
              label={t('profile.fieldIssueDate')}
              value={cert.issueDate}
              onChange={(e) => updateCert(cert.id, { issueDate: e.target.value })}
              placeholder="2023-05"
            />
            <Input
              label={t('profile.fieldCredentialId')}
              value={cert.credentialId}
              onChange={(e) => updateCert(cert.id, { credentialId: e.target.value })}
            />
          </div>
        </div>
      ))}
    </ProfileSectionCard>
  );
}
