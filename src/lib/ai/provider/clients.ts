import { fetchLlmWithRetry } from './http';
import type { LlmImageAttachment } from './types';

export interface ClientCallOptions {
  temperature?: number;
  maxTokens?: number;
  images?: LlmImageAttachment[];
}

export async function callOpenAi(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  signal: AbortSignal,
  options?: ClientCallOptions,
): Promise<string> {
  const images = options?.images;
  const userContent = images?.length
    ? [
        { type: 'text' as const, text: userPrompt },
        ...images.map((img) => ({
          type: 'image_url' as const,
          image_url: { url: `data:${img.mimeType};base64,${img.base64Data}` },
        })),
      ]
    : userPrompt;

  const res = await fetchLlmWithRetry(
    'https://api.openai.com/v1/chat/completions',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        max_tokens: options?.maxTokens ?? 4096,
        temperature: options?.temperature ?? 0.25,
        response_format: { type: 'json_object' },
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userContent },
        ],
      }),
    },
    signal,
  );

  if (!res.ok) {
    throw new Error(`OpenAI API returned HTTP ${res.status}`);
  }
  const payload = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = payload.choices?.[0]?.message?.content;
  if (!content) throw new Error('Empty OpenAI response.');
  return content;
}

export async function callAnthropic(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  signal: AbortSignal,
  options?: ClientCallOptions,
): Promise<string> {
  const images = options?.images;
  const userContent = images?.length
    ? [
        ...images.map((img) => ({
          type: 'image' as const,
          source: { type: 'base64' as const, media_type: img.mimeType, data: img.base64Data },
        })),
        { type: 'text' as const, text: userPrompt },
      ]
    : userPrompt;

  const res = await fetchLlmWithRetry(
    'https://api.anthropic.com/v1/messages',
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        temperature: options?.temperature ?? 0.25,
        system: `${systemPrompt}\nRespond with valid JSON only.`,
        messages: [{ role: 'user', content: userContent }],
      }),
    },
    signal,
  );

  if (!res.ok) {
    throw new Error(`Anthropic API returned HTTP ${res.status}`);
  }
  const payload = (await res.json()) as {
    content?: Array<{ type?: string; text?: string }>;
  };
  const textBlock = payload.content?.find((c) => c.type === 'text')?.text;
  if (!textBlock) throw new Error('Empty Anthropic response.');
  return textBlock;
}

export async function callGemini(
  apiKey: string,
  model: string,
  systemPrompt: string,
  userPrompt: string,
  signal: AbortSignal,
  options?: ClientCallOptions,
): Promise<string> {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const images = options?.images;
  const parts = images?.length
    ? [
        ...images.map((img) => ({ inlineData: { mimeType: img.mimeType, data: img.base64Data } })),
        { text: userPrompt },
      ]
    : [{ text: userPrompt }];

  const res = await fetchLlmWithRetry(
    endpoint,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts }],
        generationConfig: {
          maxOutputTokens: options?.maxTokens ?? 4096,
          temperature: options?.temperature ?? 0.25,
          responseMimeType: 'application/json',
        },
      }),
    },
    signal,
  );

  if (!res.ok) {
    throw new Error(`Gemini API returned HTTP ${res.status}`);
  }
  const payload = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Empty Gemini response.');
  return text;
}