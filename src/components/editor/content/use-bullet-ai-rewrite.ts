import * as React from 'react';
import { useToast } from '@/components/ui';
import type { EditorAIAction } from '@/lib/ai';
import { useI18n } from '@/lib/i18n';

export function useBulletAiRewrite(cvId?: string) {
  const { t } = useI18n();
  const { pushToast } = useToast();
  const [rewritingKey, setRewritingKey] = React.useState<string | null>(null);

  const rewriteBullet = React.useCallback(
    async (
      key: string,
      bulletText: string,
      applyReplacement: (rewritten: string) => void,
      actionOverride: EditorAIAction = 'make_impactful',
    ) => {
      if (!cvId || rewritingKey) return;
      setRewritingKey(key);
      try {
        const res = await fetch(`/api/cvs/${cvId}/ai-assist`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: actionOverride,
            section: 'workExperience',
            inputText: bulletText,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          error?: string;
          suggestions?: Array<{ text?: string; bullets?: string[] }>;
        };
        if (!res.ok) {
          throw new Error(data.error || t('editor.bulletRewriteFailed'));
        }
        const candidate =
          data.suggestions?.[0]?.bullets?.[0]?.trim() ||
          data.suggestions?.[0]?.text?.trim();
        if (!candidate) {
          throw new Error(t('editor.bulletRewriteFailed'));
        }
        applyReplacement(candidate);
        pushToast({
          tone: 'success',
          title: t('editor.bulletRewriteSuccessTitle'),
          description: t('editor.bulletRewriteSuccessDesc'),
        });
      } catch (err) {
        pushToast({
          tone: 'error',
          title: t('editor.bulletRewriteFailed'),
          description: err instanceof Error ? err.message : t('errors.generic'),
        });
      } finally {
        setRewritingKey(null);
      }
    },
    [cvId, pushToast, rewritingKey, t],
  );

  return { rewritingKey, rewriteBullet };
}
