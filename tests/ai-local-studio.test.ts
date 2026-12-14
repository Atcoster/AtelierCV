import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { z } from 'zod';
import { closeDb, getDb, getDbSchemaVersion } from '@/lib/db/client';
import {
  customCoverLetterTemplatesRepo,
  customCvTemplatesRepo,
  settingsRepo,
  usersRepo,
} from '@/lib/db/repositories';
import { hashPassword } from '@/lib/auth/password';
import {
  generateCoverLetterContent,
  generateSmartTailoredCV,
  generateStructuredJson,
  getConnectedProvidersSummary,
  inferTargetFromTextOrCv,
  testAiProviderConnection,
} from '@/lib/ai';
import { ALLOWED_CV_FONT_NAMES, generateAiCvTemplate } from '@/lib/ai/template-generator';
import { generateAiCoverLetterTemplate } from '@/lib/ai/cover-letter-template-generator';
import {
  ALLOWED_COVER_LETTER_FONTS,
  SAFE_HEX_COLOR_REGEX,
  buildDesignConfigForCoverLetterTemplate,
} from '@/lib/templates/cover-letter-templates';
import { SAMPLE_DEMO_PROFILE, TEMPLATES, applyTemplateToDesign } from '@/lib/templates';
import { CVDesignConfigSchema, JobAnalysisSchema } from '@/types';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-ai-studio-test-'));
const originalEnv = { ...process.env };

let userAId = '';
let userBId = '';

const ALLOWED_CV_FONTS = new Set<string>(ALLOWED_CV_FONT_NAMES);
const ALLOWED_TEMPLATE_IDS = new Set(TEMPLATES.map((t) => t.id));

const sampleJob = JobAnalysisSchema.parse({
  id: 'job-studio-1',
  userId: 'placeholder',
  jobTitle: 'Staff Design Engineer',
  companyName: 'Helvetia Digital Studio',
  sourceUrl: null,
  rawDescription:
    'Helvetia Digital Studio is hiring a Staff Design Engineer with TypeScript, React, Next.js, and Accessibility experience.',
  analysis: {
    seniority: 'Staff',
    department: 'Product Engineering',
    workMode: 'Hybrid',
    location: 'Zurich',
    compensationRange: '',
    coreResponsibilities: ['Lead accessible React design systems'],
    mustHaveSkills: ['TypeScript', 'React', 'Design Systems', 'Accessibility'],
    niceToHaveSkills: ['Next.js', 'Tailwind CSS'],
    keywords: ['WCAG', 'TypeScript', 'React'],
    requirements: [
      {
        label: 'TypeScript & React component architecture',
        importance: 'must-have',
        category: 'technical',
      },
    ],
    tailoringStrategy: 'Emphasize accessible design system architecture and measurable quality.',
    suggestedSummaryAngle: 'Lead with multi-brand React systems and UI defect reduction.',
  },
  companyIntel: null,
  designRecommendation: null,
  isDemo: false,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
});

function createMockResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

beforeAll(() => {
  process.env.ATELIER_DB_PATH = path.join(tempDir, 'ai-local-studio.db');
  delete process.env.OPENAI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.GEMINI_API_KEY;

  const userA = usersRepo.create({
    email: 'alice@atelier-local.test',
    name: 'Alice Local',
    passwordHash: hashPassword('StrongPass123!'),
  });
  const userB = usersRepo.create({
    email: 'bob@atelier-local.test',
    name: 'Bob Isolated',
    passwordHash: hashPassword('StrongPass123!'),
  });
  userAId = userA.id;
  userBId = userB.id;
});

beforeEach(() => {
  delete process.env.OPENAI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.GEMINI_API_KEY;
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

afterAll(() => {
  closeDb();
  process.env = originalEnv;
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('Local Encrypted AI Settings & Apply Mode', () => {
  it('stores OpenAI, Gemini, and Anthropic keys encrypted at rest, masks them in responses, and persists aiApplyMode', () => {
    expect(getDbSchemaVersion()).toBeGreaterThanOrEqual(4);

    const initial = settingsRepo.getOrCreate(userAId);
    expect(initial.aiApplyMode).toBe('review');
    expect(initial.hasOpenAiKey).toBe(false);
    expect(initial.hasGeminiKey).toBe(false);
    expect(initial.hasAnthropicKey).toBe(false);

    const openAiSecret = 'sk-proj-local-openai-secret-998877';
    const geminiSecret = 'AIzaSyLocalGeminiSecretKey123456';
    const anthropicSecret = 'sk-ant-api03-local-anthropic-secret-445566';

    const updated = settingsRepo.update(userAId, {
      aiProvider: 'gemini',
      aiModel: 'gemini-2.5-flash',
      aiApplyMode: 'autopilot',
      openAiKey: openAiSecret,
      geminiKey: geminiSecret,
      anthropicKey: anthropicSecret,
    });

    expect(updated.aiApplyMode).toBe('autopilot');
    expect(updated.hasOpenAiKey).toBe(true);
    expect(updated.hasGeminiKey).toBe(true);
    expect(updated.hasAnthropicKey).toBe(true);

    // Masking check: serialized UserSettings and ConnectedProvidersSummary must NEVER expose raw keys
    const serializedSettings = JSON.stringify(updated);
    expect(serializedSettings).not.toContain(openAiSecret);
    expect(serializedSettings).not.toContain(geminiSecret);
    expect(serializedSettings).not.toContain(anthropicSecret);

    const summary = getConnectedProvidersSummary(userAId);
    expect(summary.activeProvider).toBe('gemini');
    expect(summary.aiApplyMode).toBe('autopilot');
    expect(summary.connected).toEqual({
      openai: true,
      gemini: true,
      anthropic: true,
    });
    const serializedSummary = JSON.stringify(summary);
    expect(serializedSummary).not.toContain(openAiSecret);
    expect(serializedSummary).not.toContain(geminiSecret);
    expect(serializedSummary).not.toContain(anthropicSecret);

    // Verify AES-256-GCM ciphertext at rest in SQLite does not contain plaintext
    const db = getDb();
    const rawRow = db
      .prepare(
        'SELECT encrypted_openai_key, encrypted_gemini_key, encrypted_anthropic_key, ai_apply_mode FROM user_settings WHERE user_id = ?',
      )
      .get(userAId) as Record<string, unknown>;

    expect(String(rawRow.encrypted_openai_key)).toMatch(/^v2:/);
    expect(String(rawRow.encrypted_gemini_key)).toMatch(/^v2:/);
    expect(String(rawRow.encrypted_anthropic_key)).toMatch(/^v2:/);
    expect(String(rawRow.encrypted_openai_key)).not.toContain(openAiSecret);
    expect(String(rawRow.encrypted_gemini_key)).not.toContain(geminiSecret);
    expect(String(rawRow.encrypted_anthropic_key)).not.toContain(anthropicSecret);
    expect(rawRow.ai_apply_mode).toBe('autopilot');

    // Decryption round-trip
    expect(settingsRepo.getDecryptedApiKey(userAId, 'openai')).toBe(openAiSecret);
    expect(settingsRepo.getDecryptedApiKey(userAId, 'gemini')).toBe(geminiSecret);
    expect(settingsRepo.getDecryptedApiKey(userAId, 'anthropic')).toBe(anthropicSecret);

    // Toggle aiApplyMode back to review and remove one key
    const reverted = settingsRepo.update(userAId, {
      aiApplyMode: 'review',
      anthropicKey: null,
    });
    expect(reverted.aiApplyMode).toBe('review');
    expect(reverted.hasAnthropicKey).toBe(false);
    expect(reverted.hasOpenAiKey).toBe(true);
    expect(reverted.hasGeminiKey).toBe(true);
    expect(settingsRepo.getDecryptedApiKey(userAId, 'anthropic')).toBeNull();
  });
});

describe('testAiProviderConnection', () => {
  it('verifies Gemini, OpenAI, and Anthropic success with latencyMs and header-only credentials', async () => {
    const capturedCalls: Array<{ url: string; headers: Record<string, string> }> = [];
    const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      capturedCalls.push({
        url,
        headers: (init?.headers as Record<string, string>) ?? {},
      });
      return createMockResponse(200, { ok: true });
    });
    vi.stubGlobal('fetch', fetchMock);

    const geminiKey = 'AIzaSySecretGeminiNeverInUrl999';
    const openAiKey = 'sk-secret-openai-never-leaked-888';
    const anthropicKey = 'sk-ant-secret-never-leaked-777';

    const gRes = await testAiProviderConnection({
      provider: 'gemini',
      apiKey: geminiKey,
      model: 'gemini-2.5-flash',
    });
    expect(gRes.ok).toBe(true);
    expect(gRes.provider).toBe('gemini');
    expect(gRes.model).toBe('gemini-2.5-flash');
    expect(gRes.latencyMs).toBeGreaterThanOrEqual(1);
    expect(gRes.message).toContain('Connected to Gemini');
    expect(gRes.message).not.toContain(geminiKey);
    expect(capturedCalls[0]?.url).not.toContain(geminiKey);
    expect(capturedCalls[0]?.headers['x-goog-api-key']).toBe(geminiKey);

    const oRes = await testAiProviderConnection({
      provider: 'openai',
      apiKey: openAiKey,
      model: 'gpt-4o-mini',
    });
    expect(oRes.ok).toBe(true);
    expect(oRes.provider).toBe('openai');
    expect(oRes.latencyMs).toBeGreaterThanOrEqual(1);
    expect(oRes.message).not.toContain(openAiKey);
    expect(capturedCalls[1]?.headers.Authorization).toBe(`Bearer ${openAiKey}`);

    const aRes = await testAiProviderConnection({
      provider: 'anthropic',
      apiKey: anthropicKey,
      model: 'claude-3-5-haiku-latest',
    });
    expect(aRes.ok).toBe(true);
    expect(aRes.provider).toBe('anthropic');
    expect(aRes.latencyMs).toBeGreaterThanOrEqual(1);
    expect(aRes.message).not.toContain(anthropicKey);
    expect(capturedCalls[2]?.headers['x-api-key']).toBe(anthropicKey);
  });

  it('returns friendly 401 and 429 errors without ever leaking the raw API key', async () => {
    const secretKey = 'sk-ultra-sensitive-key-value-do-not-leak';

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => createMockResponse(401, { error: { message: `Bad key ${secretKey}` } })),
    );
    const res401 = await testAiProviderConnection({
      provider: 'openai',
      apiKey: secretKey,
      model: 'gpt-4o-mini',
    });
    expect(res401.ok).toBe(false);
    expect(res401.message).toContain('Invalid API key');
    expect(res401.message).toContain('401');
    expect(res401.message).not.toContain(secretKey);

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => createMockResponse(429, { error: { message: `Quota hit for ${secretKey}` } })),
    );
    const res429 = await testAiProviderConnection({
      provider: 'gemini',
      apiKey: secretKey,
      model: 'gemini-2.5-flash',
    });
    expect(res429.ok).toBe(false);
    expect(res429.message).toContain('429');
    expect(res429.message.toLowerCase()).toMatch(/quota|rate limit/);
    expect(res429.message).not.toContain(secretKey);

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new Error(`Network boom with ${secretKey}`);
      }),
    );
    const resNet = await testAiProviderConnection({
      provider: 'anthropic',
      apiKey: secretKey,
    });
    expect(resNet.ok).toBe(false);
    expect(resNet.message).toContain('Could not reach Anthropic');
    expect(resNet.message).not.toContain(secretKey);
  });
});

describe('Multi-Provider Auto-Fallback in generateStructuredJson', () => {
  it('falls back seamlessly from primary provider (HTTP 503/429) to secondary encrypted provider while preserving PII redaction', async () => {
    settingsRepo.update(userAId, {
      aiProvider: 'gemini',
      aiModel: 'gemini-2.5-flash',
      geminiKey: 'AIzaPrimaryFailingKey123',
      openAiKey: 'sk-backup-working-openai-key-456',
      anthropicKey: null,
      privacyRedactPii: true,
    });

    const seenUrls: string[] = [];
    let openAiBodyText = '';

    const fetchMock = vi.fn(async (input: string | URL | Request, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      seenUrls.push(url);

      if (url.includes('generativelanguage.googleapis.com')) {
        return new Response('Service Unavailable', {
          status: 503,
          headers: { 'retry-after': '0' },
        });
      }

      if (url.includes('api.openai.com')) {
        openAiBodyText = String(init?.body ?? '');
        return createMockResponse(200, {
          choices: [
            {
              message: {
                content: JSON.stringify({
                  greeting: 'Hello [CANDIDATE_NAME], your tailored brief is ready.',
                }),
              },
            },
          ],
        });
      }

      return createMockResponse(500, { error: 'unexpected' });
    });
    vi.stubGlobal('fetch', fetchMock);

    const result = await generateStructuredJson({
      userId: userAId,
      systemPrompt: 'Return JSON { "greeting": string }',
      userPrompt:
        'Name: Clara Meier\nEmail: clara.meier@example.com\nPhone: +41 79 555 12 34\nRole: Staff Engineer',
      schema: z.object({ greeting: z.string() }),
      piiContext: {
        fullName: 'Clara Meier',
        email: 'clara.meier@example.com',
        phone: '+41 79 555 12 34',
      },
      deterministicBuilder: () => ({ greeting: 'Deterministic fallback greeting' }),
    });

    expect(result.mode).toBe('llm');
    expect(result.providerUsed).toBe('openai');
    expect(seenUrls.some((u) => u.includes('generativelanguage.googleapis.com'))).toBe(true);
    expect(seenUrls.some((u) => u.includes('api.openai.com'))).toBe(true);
    // PII redaction preserved on fallback provider
    expect(openAiBodyText).not.toContain('clara.meier@example.com');
    expect(openAiBodyText).not.toContain('+41 79 555 12 34');
    expect(openAiBodyText).not.toContain('Clara Meier');
    // Candidate name restored in parsed output
    expect(result.data.greeting).toContain('Clara Meier');
    expect(result.warnings.some((w) => w.includes('gemini'))).toBe(true);
  });

  it('falls back cleanly to deterministic builder when all connected providers return HTTP 429', async () => {
    settingsRepo.update(userAId, {
      aiProvider: 'auto',
      geminiKey: 'AIzaRateLimited123',
      openAiKey: 'sk-rate-limited-456',
      anthropicKey: null,
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('Rate Limited', { status: 429, headers: { 'retry-after': '0' } })),
    );

    const result = await generateStructuredJson({
      userId: userAId,
      systemPrompt: 'Return JSON { "value": string }',
      userPrompt: 'Generate test payload',
      schema: z.object({ value: z.string() }),
      deterministicBuilder: () => ({ value: 'offline-safe-result' }),
    });

    expect(result.mode).toBe('deterministic-fallback');
    expect(result.providerUsed).toBe('deterministic');
    expect(result.data.value).toBe('offline-safe-result');
    expect(result.warnings.some((w) => w.includes('gemini'))).toBe(true);
    expect(result.warnings.some((w) => w.includes('openai'))).toBe(true);
  });
});

describe('Custom Templates Repositories — CRUD & Strict IDOR Isolation', () => {
  it('enforces CRUD and strict user_id ownership on customCvTemplatesRepo', () => {
    const baseDesign = applyTemplateToDesign('editorial-classic');
    const created = customCvTemplatesRepo.create(userAId, {
      name: 'Alice Forest Swiss',
      description: 'Clean Swiss minimal template for engineering roles.',
      category: 'minimal',
      baseTemplateId: 'minimal-swiss',
      designConfig: baseDesign,
      samplePrompt: 'Swiss minimal in forest green',
    });

    expect(created.id).toMatch(/^custom-cv-/);
    expect(created.userId).toBe(userAId);
    expect(created.designConfig.templateId).toBe(created.id);

    expect(customCvTemplatesRepo.listByUser(userAId).map((t) => t.id)).toContain(created.id);
    expect(customCvTemplatesRepo.getByIdForUser(userAId, created.id)?.name).toBe(
      'Alice Forest Swiss',
    );

    // IDOR checks: User B must NOT see, fetch, or delete User A's template
    expect(customCvTemplatesRepo.listByUser(userBId).map((t) => t.id)).not.toContain(created.id);
    expect(customCvTemplatesRepo.getByIdForUser(userBId, created.id)).toBeNull();
    expect(customCvTemplatesRepo.deleteForUser(userBId, created.id)).toBe(false);

    // Confirm User A's template is still intact after User B's delete attempt
    expect(customCvTemplatesRepo.getByIdForUser(userAId, created.id)).not.toBeNull();

    // User A can delete their own template
    expect(customCvTemplatesRepo.deleteForUser(userAId, created.id)).toBe(true);
    expect(customCvTemplatesRepo.getByIdForUser(userAId, created.id)).toBeNull();
  });

  it('enforces CRUD and strict user_id ownership on customCoverLetterTemplatesRepo', () => {
    const created = customCoverLetterTemplatesRepo.create(userAId, {
      name: 'Alice Executive Navy',
      description: 'Strategic brief for VP engineering roles.',
      tone: 'executive',
      layoutStyle: 'executive',
      accentColor: '#0F4C81',
      fontPairing: 'Libre Baskerville + IBM Plex Sans',
      openingGuidance: 'Open with verified executive scope and leadership scale.',
      bodyGuidance: 'Focus on measurable team and organizational outcomes.',
      closingGuidance: 'Invite a focused leadership conversation.',
      samplePrompt: 'Executive brief in deep navy',
    });

    expect(created.id).toMatch(/^custom-cl-/);
    expect(created.userId).toBe(userAId);

    expect(customCoverLetterTemplatesRepo.listByUser(userAId).map((t) => t.id)).toContain(
      created.id,
    );
    expect(customCoverLetterTemplatesRepo.getByIdForUser(userAId, created.id)?.name).toBe(
      'Alice Executive Navy',
    );

    // IDOR checks: User B cannot read or delete User A's cover letter template
    expect(customCoverLetterTemplatesRepo.listByUser(userBId).map((t) => t.id)).not.toContain(
      created.id,
    );
    expect(customCoverLetterTemplatesRepo.getByIdForUser(userBId, created.id)).toBeNull();
    expect(customCoverLetterTemplatesRepo.deleteForUser(userBId, created.id)).toBe(false);

    // Still exists for User A, then deleted by User A
    expect(customCoverLetterTemplatesRepo.getByIdForUser(userAId, created.id)).not.toBeNull();
    expect(customCoverLetterTemplatesRepo.deleteForUser(userAId, created.id)).toBe(true);
    expect(customCoverLetterTemplatesRepo.getByIdForUser(userAId, created.id)).toBeNull();
  });
});

describe('AI Template Generators — Deterministic Fallback & LLM05 Sanitization', () => {
  it('generates valid CV templates deterministically and sanitizes malicious LLM colors, fonts, and baseTemplateId', async () => {
    // 1. Deterministic fallback (User B has no API keys)
    const deterministic = await generateAiCvTemplate({
      userId: userBId,
      prompt: 'Swiss minimal 1-page compact technical lead CV in deep navy',
      targetRole: 'Staff Software Engineer',
    });

    expect(deterministic.mode).toBe('deterministic-fallback');
    expect(ALLOWED_TEMPLATE_IDS.has(deterministic.baseTemplateId)).toBe(true);
    expect(CVDesignConfigSchema.safeParse(deterministic.designConfig).success).toBe(true);
    expect(SAFE_HEX_COLOR_REGEX.test(deterministic.designConfig.colors.primary)).toBe(true);
    expect(ALLOWED_CV_FONTS.has(deterministic.designConfig.typography.headingFont)).toBe(true);
    expect(ALLOWED_CV_FONTS.has(deterministic.designConfig.typography.bodyFont)).toBe(true);

    // 2. LLM05 sanitization: mock LLM returning malicious CSS/hex & unknown fonts & invalid baseTemplateId
    settingsRepo.update(userAId, {
      aiProvider: 'openai',
      openAiKey: 'sk-test-llm05-sanitization',
      geminiKey: null,
      anthropicKey: null,
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        createMockResponse(200, {
          choices: [
            {
              message: {
                content: JSON.stringify({
                  name: 'Malicious Injection Attempt',
                  description: 'Attempting invalid color, unknown font, and traversal base ID.',
                  category: 'technical',
                  baseTemplateId: '../../etc/passwd',
                  density: 'balanced',
                  colors: {
                    primary: 'url(evil)',
                    accent: 'red;color:x',
                    surface: '#123',
                    background: 'javascript:x',
                    headings: 'not-a-hex',
                    body: 'rgb(0,0,0)',
                    muted: '<script>',
                    borders: 'expression(1)',
                    dividers: 'var(--x)',
                  },
                  typography: {
                    headingFont: 'EvilFont; url(https://evil.example)',
                    bodyFont: 'Comic Sans MS',
                    monoFont: 'BadMono',
                  },
                }),
              },
            },
          ],
        }),
      ),
    );

    const sanitized = await generateAiCvTemplate({
      userId: userAId,
      prompt: 'Clean technical CV',
    });

    expect(sanitized.mode).toBe('llm');
    expect(ALLOWED_TEMPLATE_IDS.has(sanitized.baseTemplateId)).toBe(true);
    expect(sanitized.baseTemplateId).not.toContain('..');

    // Every single color field must be a strict #RRGGBB hex string
    for (const colorValue of Object.values(sanitized.designConfig.colors)) {
      expect(colorValue).toMatch(SAFE_HEX_COLOR_REGEX);
    }
    expect(sanitized.designConfig.photoSettings.borderColor).toMatch(SAFE_HEX_COLOR_REGEX);

    // Every font must be in CV_FONT_MAP allowlist
    expect(ALLOWED_CV_FONTS.has(sanitized.designConfig.typography.headingFont)).toBe(true);
    expect(ALLOWED_CV_FONTS.has(sanitized.designConfig.typography.bodyFont)).toBe(true);
    expect(ALLOWED_CV_FONTS.has(sanitized.designConfig.typography.monoFont)).toBe(true);
  });

  it('generates valid cover letter templates deterministically and sanitizes malicious LLM hex & fontPairing', async () => {
    // 1. Deterministic fallback (User B has no keys)
    const detCl = await generateAiCoverLetterTemplate({
      userId: userBId,
      prompt: 'Ultra-crisp startup founder pitch in navy blue',
      targetRole: 'Founding Engineer',
    });

    expect(detCl.mode).toBe('deterministic-fallback');
    expect(detCl.accentColor).toMatch(SAFE_HEX_COLOR_REGEX);
    expect(detCl.layoutStyle).toBe('minimal');
    expect(detCl.tone).toBe('concise');

    // 2. LLM05: invalid hex color rejected by Zod -> falls back safely to deterministic valid hex
    settingsRepo.update(userAId, {
      aiProvider: 'openai',
      openAiKey: 'sk-test-cl-llm05',
      geminiKey: null,
      anthropicKey: null,
    });

    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        createMockResponse(200, {
          choices: [
            {
              message: {
                content: JSON.stringify({
                  name: 'Bad Hex Template',
                  description: 'Testing malicious color rejection in cover letter template.',
                  tone: 'executive',
                  layoutStyle: 'executive',
                  accentColor: 'javascript:alert(1)',
                  fontPairing: 'EvilFont + Comic Sans',
                  openingGuidance: 'Open clearly with verified career impact.',
                  bodyGuidance: 'Show verified proof aligned with the role.',
                  closingGuidance: 'Close cleanly with a calm call to action.',
                }),
              },
            },
          ],
        }),
      ),
    );

    const rejectedBadHex = await generateAiCoverLetterTemplate({
      userId: userAId,
      prompt: 'Executive brief in burgundy',
    });
    expect(rejectedBadHex.mode).toBe('deterministic-fallback');
    expect(rejectedBadHex.accentColor).toMatch(SAFE_HEX_COLOR_REGEX);

    // 3. LLM05: valid hex + malicious unknown fontPairing -> fontPairing falls back to allowlisted fonts
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        createMockResponse(200, {
          choices: [
            {
              message: {
                content: JSON.stringify({
                  name: 'Custom Executive Brief',
                  description: 'Authoritative executive cover letter template with custom layout.',
                  tone: 'executive',
                  layoutStyle: 'bold-header',
                  accentColor: '#0f4c81',
                  fontPairing: 'MaliciousFont; url(evil) + FakeSans',
                  openingGuidance: 'Open with strategic scope and verified impact.',
                  bodyGuidance: 'Highlight verified cross-functional leadership milestones.',
                  closingGuidance: 'Close respectfully inviting an executive discussion.',
                }),
              },
            },
          ],
        }),
      ),
    );

    const sanitizedFonts = await generateAiCoverLetterTemplate({
      userId: userAId,
      prompt: 'Bold executive letter',
    });
    expect(sanitizedFonts.mode).toBe('llm');
    expect(sanitizedFonts.accentColor).toBe('#0F4C81');
    const [heading, body] = sanitizedFonts.fontPairing.split('+').map((p) => p.trim());
    expect(ALLOWED_COVER_LETTER_FONTS.has(heading!)).toBe(true);
    expect(ALLOWED_COVER_LETTER_FONTS.has(body!)).toBe(true);
    expect(sanitizedFonts.fontPairing).toBe('Newsreader + Plus Jakarta Sans');

    // Verify cover letter design config builder produces valid CVDesignConfig
    const clDesign = buildDesignConfigForCoverLetterTemplate({
      id: 'custom-cl-preview',
      layoutStyle: sanitizedFonts.layoutStyle,
      accentColor: sanitizedFonts.accentColor,
      fontPairing: sanitizedFonts.fontPairing,
    });
    expect(CVDesignConfigSchema.safeParse(clDesign).success).toBe(true);
    expect(clDesign.colors.accent).toBe('#0F4C81');
  });
});

describe('Smart CV Generation, Target Inference & Custom Cover Letter Generation', () => {
  it('generateSmartTailoredCV supports custom templates, LLM tailoring, and blocks hallucinated claims', async () => {
    const customDesign = applyTemplateToDesign('technical-folio');
    customDesign.colors.primary = '#0F4C5C';
    customDesign.colors.accent = '#0E7C94';

    // 1. Deterministic fallback preserves customDesignConfig & templateId
    const detCv = await generateSmartTailoredCV({
      userId: userBId,
      profile: SAMPLE_DEMO_PROFILE,
      jobAnalysis: sampleJob,
      templateId: 'custom-cv-teal-01',
      customDesignConfig: customDesign,
    });

    expect(detCv.mode).toBe('deterministic-fallback');
    expect(detCv.providerUsed).toBe('deterministic');
    expect(detCv.templateId).toBe('custom-cv-teal-01');
    expect(detCv.designConfig.templateId).toBe('custom-cv-teal-01');
    expect(detCv.designConfig.colors.primary).toBe('#0F4C5C');

    // 2. LLM mode: grounded summary accepted; ungrounded hallucinated bullet rejected by factual guard
    settingsRepo.update(userAId, {
      aiProvider: 'openai',
      openAiKey: 'sk-test-smart-cv-gen',
      geminiKey: null,
      anthropicKey: null,
    });

    const firstRoleId = SAMPLE_DEMO_PROFILE.workExperience[0]!.id;
    vi.stubGlobal(
      'fetch',
      vi.fn(async () =>
        createMockResponse(200, {
          choices: [
            {
              message: {
                content: JSON.stringify({
                  headline: 'Staff Design Engineer — TypeScript & React Systems',
                  summary:
                    'Staff Design Engineer with verified experience at Helvetia Cloud Systems building accessible TypeScript and React design systems with 44% fewer UI defects.',
                  experienceHighlights: [
                    {
                      id: firstRoleId,
                      highlights: [
                        'Invented 99.9% cost savings using Kubernetes at PhantomCorp in 2009.',
                      ],
                    },
                  ],
                }),
              },
            },
          ],
        }),
      ),
    );

    const llmCv = await generateSmartTailoredCV({
      userId: userAId,
      profile: SAMPLE_DEMO_PROFILE,
      jobAnalysis: sampleJob,
      templateId: 'custom-cv-teal-01',
      customDesignConfig: customDesign,
    });

    expect(llmCv.mode).toBe('llm');
    expect(llmCv.providerUsed).toBe('openai');
    expect(llmCv.profileSnapshot.summary).toContain('Helvetia Cloud Systems');
    // Hallucinated bullet must NOT replace verified highlights
    const updatedHighlights = llmCv.profileSnapshot.workExperience[0]!.highlights.join(' ');
    expect(updatedHighlights).not.toContain('PhantomCorp');
    expect(updatedHighlights).not.toContain('99.9%');
  });

  it('inferTargetFromTextOrCv extracts company and role from JD text, CV targets, and profile headline', () => {
    const fromLabeledJd = inferTargetFromTextOrCv({
      jobDescription:
        'Company: Linear Labs\nRole: Principal Product Engineer\nWe build high-craft issue tracking tools.',
    });
    expect(fromLabeledJd.companyName).toBe('Linear Labs');
    expect(fromLabeledJd.roleTitle).toBe('Principal Product Engineer');
    expect(fromLabeledJd.inferredCompany).toBe(true);
    expect(fromLabeledJd.inferredRole).toBe(true);

    const fromNarrativeJd = inferTargetFromTextOrCv({
      jobDescription:
        'Stripe is hiring a Senior Platform Engineer to scale global payments infrastructure.',
    });
    expect(fromNarrativeJd.companyName).toBe('Stripe');
    expect(fromNarrativeJd.roleTitle).toBe('Senior Platform Engineer');

    const fromCvAndHeadline = inferTargetFromTextOrCv({
      cvTargetCompany: 'Acme Studio',
      profileHeadline: 'Lead Frontend Architect',
    });
    expect(fromCvAndHeadline.companyName).toBe('Acme Studio');
    expect(fromCvAndHeadline.roleTitle).toBe('Lead Frontend Architect');
  });

  it('generateCoverLetterContent applies custom template guidance and populates templateId & accentColor', async () => {
    // 1. Deterministic mode with custom template + pasted JD (auto-inferring company & role)
    const detLetter = await generateCoverLetterContent({
      userId: userBId,
      profile: SAMPLE_DEMO_PROFILE,
      templateId: 'custom-cl-987',
      jobDescription:
        'Company: Nordic Craft AI\nRole: Staff Design Engineer\nLooking for TypeScript, React, and Accessibility leadership.',
      customTemplate: {
        name: 'Nordic Builder Custom',
        layoutStyle: 'modern-split',
        accentColor: '#7C2D12',
        tone: 'technical',
        openingGuidance: 'Open with a verified technical systems milestone.',
        bodyGuidance: 'Highlight transferable proof and measurable UI quality.',
        closingGuidance: 'Close with crisp technical readiness.',
      },
    });

    expect(detLetter.mode).toBe('deterministic-fallback');
    expect(detLetter.companyName).toBe('Nordic Craft AI');
    expect(detLetter.roleTitle).toBe('Staff Design Engineer');
    expect(detLetter.tone).toBe('technical');
    expect(detLetter.content.templateId).toBe('custom-cl-987');
    expect(detLetter.content.accentColor).toBe('#7C2D12');
    expect(detLetter.content.openingParagraph.length).toBeGreaterThan(20);
    expect(detLetter.content.bodyParagraphs.length).toBeGreaterThanOrEqual(1);

    // 2. LLM mode verifies custom template guidance is injected into prompt and accentColor/templateId preserved
    settingsRepo.update(userAId, {
      aiProvider: 'openai',
      openAiKey: 'sk-test-cl-gen-key',
      geminiKey: null,
      anthropicKey: null,
      privacyRedactPii: true,
    });

    let capturedPromptPayload = '';
    vi.stubGlobal(
      'fetch',
      vi.fn(async (_url: string | URL | Request, init?: RequestInit) => {
        capturedPromptPayload = String(init?.body ?? '');
        return createMockResponse(200, {
          choices: [
            {
              message: {
                content: JSON.stringify({
                  salutation: 'Dear Nordic Craft AI Hiring Team,',
                  openingParagraph:
                    'At Helvetia Cloud Systems, I led TypeScript and React design systems delivering 44% fewer UI defects, which maps directly to the Staff Design Engineer role at Nordic Craft AI.',
                  bodyParagraphs: [
                    'Across my work in Design Systems and Accessibility, I partnered with product engineering teams to deliver reliable component architecture.',
                  ],
                  closingParagraph:
                    'Thank you for your consideration. I look forward to discussing how my verified experience can support Nordic Craft AI.',
                  signOff: 'Sincerely,',
                }),
              },
            },
          ],
        });
      }),
    );

    const llmLetter = await generateCoverLetterContent({
      userId: userAId,
      profile: SAMPLE_DEMO_PROFILE,
      templateId: 'custom-cl-987',
      companyName: 'Nordic Craft AI',
      roleTitle: 'Staff Design Engineer',
      customTemplate: {
        name: 'Nordic Builder Custom',
        layoutStyle: 'modern-split',
        accentColor: '#0F4C81',
        tone: 'technical',
        openingGuidance: 'UNIQUE_OPENING_GUIDANCE_TOKEN',
        bodyGuidance: 'UNIQUE_BODY_GUIDANCE_TOKEN',
        closingGuidance: 'UNIQUE_CLOSING_GUIDANCE_TOKEN',
      },
    });

    expect(llmLetter.mode).toBe('llm');
    expect(llmLetter.providerUsed).toBe('openai');
    expect(llmLetter.content.templateId).toBe('custom-cl-987');
    expect(llmLetter.content.accentColor).toBe('#0F4C81');
    expect(capturedPromptPayload).toContain('UNIQUE_OPENING_GUIDANCE_TOKEN');
    expect(capturedPromptPayload).toContain('UNIQUE_BODY_GUIDANCE_TOKEN');
    expect(capturedPromptPayload).toContain('UNIQUE_CLOSING_GUIDANCE_TOKEN');
  });
});
