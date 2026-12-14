import crypto from 'node:crypto';
import type { CareerProfile, CVDesignConfig } from '@/types';
import { normalizeSkillCanonical } from '@/lib/profile-match-keys';
import { sanitizeSafeUrl } from '@/lib/security/sanitize';
import type { InlineFieldFix, QualityFixChange } from './types';

function extractMetricToken(text: string): string {
  const match = text.match(/(?:[$€£¥]?\d+(?:[.,]\d+)?\s*(?:%|x|k|m|ms|s|hrs?|users?|clients?|teams?)?)/i);
  return match ? match[0].trim() : '';
}

export function applyInlineMutation(
  profile: CareerProfile,
  designConfig: CVDesignConfig,
  fix: InlineFieldFix,
): { profile: CareerProfile; designConfig: CVDesignConfig; changes: QualityFixChange[]; isRestore: boolean } {
  const changes: QualityFixChange[] = [];

  if (fix.kind === 'restore') {
    changes.push({
      checkId: 'restore',
      label: 'Undo quality changes',
      before: 'Modified draft',
      after: 'Restored previous CV & profile snapshot',
    });
    return {
      profile: fix.previousProfile,
      designConfig: fix.previousDesignConfig ?? designConfig,
      changes,
      isRestore: true,
    };
  }

  if (fix.kind === 'contact') {
    const nextPersonal = { ...profile.personalDetails };
    const contactMap: Array<{
      inputKey: 'phone' | 'email' | 'location' | 'linkedin' | 'website' | 'github';
      profileKey: 'phone' | 'email' | 'location' | 'linkedinUrl' | 'website' | 'githubUrl';
      isUrl: boolean;
    }> = [
      { inputKey: 'phone', profileKey: 'phone', isUrl: false },
      { inputKey: 'email', profileKey: 'email', isUrl: false },
      { inputKey: 'location', profileKey: 'location', isUrl: false },
      { inputKey: 'linkedin', profileKey: 'linkedinUrl', isUrl: true },
      { inputKey: 'website', profileKey: 'website', isUrl: true },
      { inputKey: 'github', profileKey: 'githubUrl', isUrl: true },
    ];
    for (const { inputKey, profileKey, isUrl } of contactMap) {
      const val = fix[inputKey];
      if (typeof val !== 'string') continue;
      const trimmed = val.trim();
      const cleaned = isUrl ? sanitizeSafeUrl(trimmed) || trimmed : trimmed;
      changes.push({
        checkId: `ats-contact-${isUrl ? 'links' : inputKey}`,
        label: `Updated ${inputKey}`,
        before: nextPersonal[profileKey] || 'Empty',
        after: cleaned,
      });
      nextPersonal[profileKey] = cleaned;
    }
    return { profile: { ...profile, personalDetails: nextPersonal }, designConfig, changes, isRestore: false };
  }

  if (fix.kind === 'update-bullet') {
    const nextText = fix.text.trim();
    const nextWork = profile.workExperience.map((exp) => {
      if (exp.id !== fix.workId) return exp;
      const highlights = [...exp.highlights];
      if (fix.bulletIndex < 0 || fix.bulletIndex >= highlights.length) return exp;
      const prev = highlights[fix.bulletIndex] ?? '';
      highlights[fix.bulletIndex] = nextText;
      const metric = extractMetricToken(nextText);
      const metrics = metric && !exp.metrics.includes(metric) ? [...exp.metrics, metric] : exp.metrics;
      changes.push({ checkId: 'content-quantification', label: `${exp.role} bullet #${fix.bulletIndex + 1}`, before: prev, after: nextText });
      return { ...exp, highlights, metrics };
    });
    return { profile: { ...profile, workExperience: nextWork }, designConfig, changes, isRestore: false };
  }

  if (fix.kind === 'add-achievement') {
    const title = fix.title.trim();
    if (!title) return { profile, designConfig, changes, isRestore: false };
    const existing = profile.keyAchievements ?? [];
    const dupe = existing.some((item) => item.title.trim().toLowerCase() === title.toLowerCase());
    if (dupe) return { profile, designConfig, changes, isRestore: false };
    const item = {
      id: crypto.randomUUID(),
      title,
      description: fix.description.trim(),
      metric: fix.metric?.trim() || extractMetricToken(fix.description) || '',
      icon: 'trophy' as const,
      sourceRefs: [],
    };
    changes.push({ checkId: 'content-achievement-density', label: 'Key achievement added', before: `${existing.length} achievements`, after: title });
    return { profile: { ...profile, keyAchievements: [...existing, item] }, designConfig, changes, isRestore: false };
  }

  const nextSkills = [...profile.skills];
  const seen = new Set(nextSkills.map((s) => normalizeSkillCanonical(s.name).key));
  const addedNames: string[] = [];
  for (const raw of fix.skills) {
    if (nextSkills.length >= 200) break;
    const trimmed = raw.trim();
    const key = normalizeSkillCanonical(trimmed).key;
    if (!trimmed || !key || seen.has(key)) continue;
    seen.add(key);
    addedNames.push(trimmed);
    nextSkills.push({ id: crypto.randomUUID(), name: trimmed, category: 'Core', proficiency: 'proficient', sourceRefs: [] });
  }
  if (addedNames.length > 0) {
    changes.push({ checkId: 'ats-keywords', label: 'Verified skills added', before: `${profile.skills.length} skills`, after: `+ ${addedNames.join(', ')}` });
  }
  return { profile: { ...profile, skills: nextSkills }, designConfig, changes, isRestore: false };
}
