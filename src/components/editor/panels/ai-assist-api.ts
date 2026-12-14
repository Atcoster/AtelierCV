import type { AIAssistResponse, AIAssistTask } from '@/types';

export interface RequestAiAssistPayload {
  action: string;
  task: AIAssistTask;
  cvId: string;
  jobAnalysisId?: string;
  section: string;
  itemId?: string;
  inputText: string;
  targetRole?: string;
  targetCompany?: string;
}

/**
 * Call the CV AI assist endpoint and validate the returned suggestion payload.
 */
export async function requestAiAssist(
  cvId: string,
  payload: RequestAiAssistPayload,
  fallbackError: string,
): Promise<AIAssistResponse> {
  const res = await fetch(`/api/cvs/${cvId}/ai-assist`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...payload,
      constraints: { preserveFactsOnly: true },
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    error?: string;
    response?: AIAssistResponse;
  };
  if (!res.ok || !data.response) {
    throw new Error(data.error || fallbackError);
  }
  return data.response;
}

/**
 * Extract the editable text body from an AI suggestion item.
 */
export function extractSuggestionText(
  suggestion?: AIAssistResponse['suggestions'][number],
): string {
  if (!suggestion) return '';
  return suggestion.bullets && suggestion.bullets.length > 0
    ? suggestion.bullets.join('\n')
    : suggestion.text;
}
