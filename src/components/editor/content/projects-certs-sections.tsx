import * as React from 'react';
import { Plus } from 'lucide-react';
import { Button, Input, Textarea } from '@/components/ui';
import { buildOpeningVerbFrequency } from '@/lib/ats';
import { useI18n } from '@/lib/i18n';
import type { CertificationItem, ProjectItem } from '@/types';
import { createClientId } from '../types/sections';
import { removeById, updateAtIndex, updateById } from './list-helpers';
import { HighlightsListEditor } from './highlights-list-editor';
import { ListItemCardHeader } from './shared-parts';
import type { SectionBodyProps } from './types';
import { useBulletAiRewrite } from './use-bullet-ai-rewrite';

export function ProjectsSection({ cvId, profile, onProfileChange }: SectionBodyProps) {
  const { t } = useI18n();
  const { rewritingKey, rewriteBullet } = useBulletAiRewrite(cvId);
  const verbFreq = React.useMemo(() => buildOpeningVerbFrequency(profile), [profile]);

  const patchProject = (id: string, patch: Partial<ProjectItem>) => {
    onProfileChange({
      ...profile,
      projects: updateById(profile.projects, id, patch),
    });
  };

  return (
    <div className="space-y-3">
      {profile.projects.map((proj) => (
        <div
          key={proj.id}
          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-3 space-y-2"
        >
          <ListItemCardHeader
            titleNode={
              <Input
                label={t('editor.fieldProjectName')}
                value={proj.name}
                onChange={(e) => patchProject(proj.id, { name: e.target.value })}
              />
            }
            onRemove={() =>
              onProfileChange({
                ...profile,
                projects: removeById(profile.projects, proj.id),
              })
            }
            removeLabel={t('editor.removeProject')}
          />
          <Input
            label={t('editor.fieldRole')}
            value={proj.role}
            onChange={(e) => patchProject(proj.id, { role: e.target.value })}
          />
          <Textarea
            label={t('editor.fieldItemSummary')}
            rows={2}
            value={proj.summary}
            onChange={(e) => patchProject(proj.id, { summary: e.target.value })}
          />
          <HighlightsListEditor
            highlights={proj.highlights}
            verbFreq={verbFreq}
            rewritingIndex={
              rewritingKey?.startsWith(`${proj.id}:`)
                ? Number(rewritingKey.split(':')[1])
                : null
            }
            onAiRewriteBullet={
              cvId
                ? (bIdx, bulletText, action) =>
                    void rewriteBullet(
                      `${proj.id}:${bIdx}`,
                      bulletText,
                      (rewritten) =>
                        patchProject(proj.id, {
                          highlights: updateAtIndex(proj.highlights, bIdx, rewritten),
                        }),
                      action,
                    )
                : undefined
            }
            onChange={(highlights) => patchProject(proj.id, { highlights })}
          />
        </div>
      ))}
      <Button
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() =>
          onProfileChange({
            ...profile,
            projects: [
              ...profile.projects,
              {
                id: createClientId(),
                name: '',
                role: '',
                organization: '',
                startDate: '',
                endDate: '',
                url: '',
                summary: '',
                highlights: [],
                technologies: [],
                sourceRefs: [{ sourceType: 'manual' }],
              },
            ],
          })
        }
        leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
      >
        {t('editor.addProject')}
      </Button>
    </div>
  );
}

export function CertificationsSection({ profile, onProfileChange }: SectionBodyProps) {
  const { t } = useI18n();

  const patchCertification = (id: string, patch: Partial<CertificationItem>) => {
    onProfileChange({
      ...profile,
      certifications: updateById(profile.certifications, id, patch),
    });
  };

  return (
    <div className="space-y-2.5">
      {profile.certifications.map((cert) => (
        <div
          key={cert.id}
          className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-tray)] p-2.5 space-y-2"
        >
          <ListItemCardHeader
            titleNode={
              <Input
                label={t('editor.fieldCertification')}
                value={cert.name}
                onChange={(e) => patchCertification(cert.id, { name: e.target.value })}
              />
            }
            onRemove={() =>
              onProfileChange({
                ...profile,
                certifications: removeById(profile.certifications, cert.id),
              })
            }
            removeLabel={t('editor.removeCertification')}
          />
          <div className="grid grid-cols-1 @[440px]:grid-cols-2 gap-2">
            <Input
              label={t('editor.fieldIssuer')}
              value={cert.issuer}
              onChange={(e) => patchCertification(cert.id, { issuer: e.target.value })}
            />
            <Input
              label={t('editor.fieldDate')}
              value={cert.issueDate}
              onChange={(e) => patchCertification(cert.id, { issueDate: e.target.value })}
            />
          </div>
        </div>
      ))}
      <Button
        variant="outline"
        size="sm"
        className="w-full"
        onClick={() =>
          onProfileChange({
            ...profile,
            certifications: [
              ...profile.certifications,
              {
                id: createClientId(),
                name: '',
                issuer: '',
                issueDate: '',
                expiryDate: '',
                credentialId: '',
                credentialUrl: '',
                sourceRefs: [{ sourceType: 'manual' }],
              },
            ],
          })
        }
        leftIcon={<Plus className="h-4 w-4" aria-hidden="true" />}
      >
        {t('editor.addCertification')}
      </Button>
    </div>
  );
}
