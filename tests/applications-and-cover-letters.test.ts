import dns from 'node:dns/promises';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vite-plus/test';
import { closeDb, getDb } from '@/lib/db/client';
import {
  applicationColumnsRepo,
  applicationsRepo,
  coverLettersRepo,
  cvsRepo,
  extractVacancyFromHtml,
  extractVacancyHintsFromUrl,
  isLikelyBlockedHtml,
  jobAnalysesRepo,
  sessionsRepo,
  usersRepo,
} from '@/lib/db/repositories';
import {
  hashPassword,
  packSignedSessionCookie,
  SESSION_COOKIE_NAME,
} from '@/lib/auth';
import { SUPPORTED_LOCALES, type AppLocale } from '@/lib/i18n/locales';
import '@/lib/i18n/messages';
import {
  BUILT_IN_COVER_LETTER_TEMPLATES,
  buildDesignConfigForCoverLetterTemplate,
  buildSampleCoverLetterForTemplate,
  COVER_LETTER_LAYOUT_STYLES,
  getLocalizedCoverLetterTemplate,
  SAFE_HEX_COLOR_REGEX,
} from '@/lib/templates/cover-letter-templates';
import { applyTemplateToDesign, SAMPLE_DEMO_PROFILE } from '@/lib/templates';
import { mockPinnedHttp } from './helpers/mock-http';
import {
  humanizeApplicationStatusSlug,
  resolveApplicationStatusBadge,
} from '@/components/dashboard/formatters';
import {
  GET as getApplications,
  POST as postApplication,
} from '@/server/api/applications/route';
import {
  GET as getApplicationById,
  PATCH as patchApplicationById,
} from '@/server/api/applications/[id]/route';
import {
  DELETE as deleteApplicationColumn,
  GET as getApplicationColumns,
  PUT as putApplicationColumns,
} from '@/server/api/applications/columns/route';
import { POST as postExtractVacancyUrl } from '@/server/api/applications/extract-url/route';
import { runWithRequestContext } from '@/server/request-context';
import {
  CustomCoverLetterLayoutStyleSchema,
  DEFAULT_APPLICATION_COLUMNS,
  JobAnalysisPayloadSchema,
  type ApplicationPipelineColumn,
  type JobApplication,
} from '@/types';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-apps-cl-test-'));
const dbPath = path.join(tempDir, 'apps-and-cover-letters.db');

let testUserId = '';
let otherUserId = '';
let testSessionCookie = '';
let savedDbPath: string | undefined;

function authedRequest(url: string, init: RequestInit = {}): Request {
  const headers = new Headers(init.headers);
  if (testSessionCookie) {
    headers.set('Cookie', `${SESSION_COOKIE_NAME}=${testSessionCookie}`);
  }
  return new Request(url, { ...init, headers });
}

beforeAll(() => {
  savedDbPath = process.env.ATELIER_DB_PATH;
  process.env.ATELIER_DB_PATH = dbPath;
  getDb();

  const user = usersRepo.create({
    email: 'apps-cl-tester@ateliercv.studio',
    name: 'Elena Tester',
    passwordHash: hashPassword('StrongPass123!'),
  });
  testUserId = user.id;

  const other = usersRepo.create({
    email: 'other-tenant@ateliercv.studio',
    name: 'Other Tenant',
    passwordHash: hashPassword('StrongPass123!'),
  });
  otherUserId = other.id;

  const rawSessionToken = 'apps-cl-session-token-1';
  sessionsRepo.create(testUserId, rawSessionToken, 1);
  testSessionCookie = packSignedSessionCookie(rawSessionToken);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

afterAll(() => {
  testSessionCookie = '';
  closeDb();
  if (savedDbPath === undefined) {
    delete process.env.ATELIER_DB_PATH;
  } else {
    process.env.ATELIER_DB_PATH = savedDbPath;
  }
  fs.rmSync(tempDir, { recursive: true, force: true });
});

describe('Cover Letter Templates Showcase (16+ Built-in & 5 Locales)', () => {
  it('provides 16+ unique built-in templates with valid hex colors, valid layout styles, and full 8-layout coverage', () => {
    expect(BUILT_IN_COVER_LETTER_TEMPLATES.length).toBeGreaterThanOrEqual(16);

    const ids = BUILT_IN_COVER_LETTER_TEMPLATES.map((tpl) => tpl.id);
    expect(new Set(ids).size).toBe(BUILT_IN_COVER_LETTER_TEMPLATES.length);

    // Backwards-compatibility: original 6 IDs remain intact
    for (const legacyId of [
      'editorial-classic',
      'executive-brief',
      'modern-tech',
      'career-switcher',
      'warm-referral',
      'concise-pitch',
    ]) {
      expect(ids).toContain(legacyId);
    }

    const representedLayouts = new Set<string>();
    for (const tpl of BUILT_IN_COVER_LETTER_TEMPLATES) {
      expect(SAFE_HEX_COLOR_REGEX.test(tpl.accentColor)).toBe(true);
      expect(COVER_LETTER_LAYOUT_STYLES).toContain(tpl.layoutStyle);
      expect(CustomCoverLetterLayoutStyleSchema.safeParse(tpl.layoutStyle).success).toBe(true);
      expect(tpl.name.trim().length).toBeGreaterThan(0);
      expect(tpl.description.trim().length).toBeGreaterThan(0);
      expect(tpl.bestFor.trim().length).toBeGreaterThan(0);
      representedLayouts.add(tpl.layoutStyle);
    }

    // All 8 distinct layout styles are represented in the built-in catalog
    for (const layoutStyle of COVER_LETTER_LAYOUT_STYLES) {
      expect(representedLayouts.has(layoutStyle)).toBe(true);
    }
  });

  it('builds valid CVDesignConfig for every built-in template and supports accent overrides', () => {
    for (const tpl of BUILT_IN_COVER_LETTER_TEMPLATES) {
      const design = buildDesignConfigForCoverLetterTemplate(tpl);
      expect(design.templateId).toBe(tpl.id);
      expect(design.colors.primary).toBe(tpl.accentColor.toUpperCase());
      expect(design.colors.accent).toBe(tpl.accentColor.toUpperCase());
      expect(design.typography.headingFont.trim().length).toBeGreaterThan(0);
      expect(design.typography.bodyFont.trim().length).toBeGreaterThan(0);

      if (tpl.layoutStyle === 'left-sidebar') {
        expect(design.layout.columns).toBe(2);
        expect(design.layout.sidebarPosition).toBe('left');
      } else if (tpl.layoutStyle === 'monogram-frame') {
        expect(design.layout.headerStyle).toBe('monogram-badge');
      } else if (tpl.layoutStyle === 'ribbon-accent') {
        expect(design.layout.headerStyle).toBe('two-tone-banner');
      } else if (tpl.layoutStyle === 'bold-header') {
        expect(design.layout.headerStyle).toBe('full-bleed-banner');
      }

      const overridden = buildDesignConfigForCoverLetterTemplate(tpl, undefined, '#4c1d95');
      expect(overridden.colors.primary).toBe('#4C1D95');
      expect(overridden.colors.accent).toBe('#4C1D95');
    }
  });

  it('localizes all built-in templates and sample letters across en, es, nl, de, fr', () => {
    const nonEnglishLocales: AppLocale[] = ['es', 'nl', 'de', 'fr'];

    for (const tpl of BUILT_IN_COVER_LETTER_TEMPLATES) {
      const enLocalized = getLocalizedCoverLetterTemplate(tpl, 'en');
      expect(enLocalized.name.trim().length).toBeGreaterThan(0);
      expect(enLocalized.description.trim().length).toBeGreaterThan(0);
      expect(enLocalized.bestFor.trim().length).toBeGreaterThan(0);

      for (const loc of nonEnglishLocales) {
        const localized = getLocalizedCoverLetterTemplate(tpl, loc);
        expect(localized.name.trim().length).toBeGreaterThan(0);
        expect(localized.description.trim().length).toBeGreaterThan(0);
        expect(localized.bestFor.trim().length).toBeGreaterThan(0);
        expect(localized.description).not.toBe(enLocalized.description);
        expect(localized.bestFor).not.toBe(enLocalized.bestFor);
      }
    }

    const baseTemplate = BUILT_IN_COVER_LETTER_TEMPLATES[0]!;
    const enSample = buildSampleCoverLetterForTemplate(baseTemplate, 'en');
    expect(enSample.content.documentLocale).toBe('en');
    expect(enSample.content.openingParagraph.length).toBeGreaterThan(30);
    expect(enSample.content.bodyParagraphs.length).toBeGreaterThanOrEqual(2);
    expect(enSample.content.closingParagraph.length).toBeGreaterThan(20);

    for (const loc of SUPPORTED_LOCALES) {
      const sample = buildSampleCoverLetterForTemplate(baseTemplate, loc, '#0F4C81');
      expect(sample.content.documentLocale).toBe(loc);
      expect(sample.content.accentColor).toBe('#0F4C81');
      expect(sample.content.senderName.trim().length).toBeGreaterThan(0);
      expect(sample.content.openingParagraph.trim().length).toBeGreaterThan(30);
      expect(sample.content.bodyParagraphs.length).toBeGreaterThanOrEqual(1);
      expect(sample.content.closingParagraph.trim().length).toBeGreaterThan(20);

      if (loc !== 'en') {
        expect(sample.content.openingParagraph).not.toBe(enSample.content.openingParagraph);
        expect(sample.content.bodyParagraphs[0]).not.toBe(enSample.content.bodyParagraphs[0]);
        expect(sample.content.closingParagraph).not.toBe(enSample.content.closingParagraph);
        expect(sample.content.salutation).not.toBe(enSample.content.salutation);
        expect(sample.content.signOff).not.toBe(enSample.content.signOff);
      }
    }
  });
});

describe('Application Pipeline Columns, Custom Statuses & Safe Column Deletion', () => {
  it('returns default columns, persists custom columns, supports custom status slugs, and safely reassigns cards on delete', async () => {
    const initialCols = applicationColumnsRepo.getForUser(testUserId);
    expect(initialCols.map((c) => c.id)).toEqual(DEFAULT_APPLICATION_COLUMNS.map((c) => c.id));

    const customColumns: ApplicationPipelineColumn[] = [
      ...initialCols,
      {
        id: 'recruiter-screen',
        label: 'Recruiter Screen',
        tone: 'info',
        isDefault: false,
        order: 99,
      },
      {
        id: 'tech-test',
        label: 'Technical Assessment',
        tone: 'warning',
        isDefault: false,
        order: 100,
      },
    ];

    const savedCols = applicationColumnsRepo.saveForUser(testUserId, customColumns);
    expect(savedCols).toHaveLength(initialCols.length + 2);
    expect(savedCols.map((c) => c.order)).toEqual(savedCols.map((_, idx) => idx));
    expect(savedCols.some((c) => c.id === 'recruiter-screen')).toBe(true);
    expect(savedCols.some((c) => c.id === 'tech-test')).toBe(true);

    // Dashboard formatter resolves custom columns & unknown slugs safely
    const customBadge = resolveApplicationStatusBadge('recruiter-screen', savedCols);
    expect(customBadge.label).toBe('Recruiter Screen');
    expect(customBadge.labelKey).toBeNull();
    expect(customBadge.tone).toBe('info');
    expect(humanizeApplicationStatusSlug('panel-final_round')).toBe('Panel Final Round');

    // Create & update applications with custom column IDs
    const appA = applicationsRepo.create(testUserId, {
      companyName: 'Helvetia Systems',
      roleTitle: 'Staff Frontend Engineer',
      status: 'recruiter-screen',
    });
    const appB = applicationsRepo.create(testUserId, {
      companyName: 'Nordic Cloud',
      roleTitle: 'Design Engineer',
      status: 'saved',
    });
    expect(appA.status).toBe('recruiter-screen');

    const movedB = applicationsRepo.update(appB.id, testUserId, { status: 'tech-test' });
    expect(movedB?.status).toBe('tech-test');

    // Reassign cards directly via repo before column removal
    const reassigned = applicationsRepo.reassignStatus(testUserId, 'recruiter-screen', 'tech-test');
    expect(reassigned).toBe(1);
    expect(applicationsRepo.getById(appA.id, testUserId)?.status).toBe('tech-test');

    // Verify GET/PUT/DELETE /api/applications/columns endpoint atomically preserves all cards
    const getColsReq = authedRequest('http://localhost/api/applications/columns');
    const getColsRes = await runWithRequestContext(getColsReq, () => getApplicationColumns());
    expect(getColsRes.status).toBe(200);
    const getColsJson = (await getColsRes.json()) as { columns: ApplicationPipelineColumn[] };
    expect(getColsJson.columns.some((c) => c.id === 'tech-test')).toBe(true);

    const deleteColReq = authedRequest('http://localhost/api/applications/columns', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        columnId: 'tech-test',
        moveToColumnId: 'interviewing',
      }),
    });
    const deleteColRes = await runWithRequestContext(deleteColReq, () =>
      deleteApplicationColumn(deleteColReq),
    );
    expect(deleteColRes.status).toBe(200);
    const deleteColJson = (await deleteColRes.json()) as {
      columns: ApplicationPipelineColumn[];
      movedCount: number;
      movedToColumnId: string;
    };
    expect(deleteColJson.movedCount).toBe(2);
    expect(deleteColJson.movedToColumnId).toBe('interviewing');
    expect(deleteColJson.columns.some((c) => c.id === 'tech-test')).toBe(false);

    // Zero applications lost — both cards moved cleanly to interviewing
    expect(applicationsRepo.getById(appA.id, testUserId)?.status).toBe('interviewing');
    expect(applicationsRepo.getById(appB.id, testUserId)?.status).toBe('interviewing');

    // Refuses to delete the last remaining column
    const singleColReq = authedRequest('http://localhost/api/applications/columns', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        columns: [
          { id: 'saved', label: 'Saved', tone: 'neutral', isDefault: true, order: 0 },
        ],
      }),
    });
    const singleColRes = await runWithRequestContext(singleColReq, () =>
      putApplicationColumns(singleColReq),
    );
    expect(singleColRes.status).toBe(200);

    const refuseLastReq = authedRequest('http://localhost/api/applications/columns', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ columnId: 'saved' }),
    });
    const refuseLastRes = await runWithRequestContext(refuseLastReq, () =>
      deleteApplicationColumn(refuseLastReq),
    );
    expect(refuseLastRes.status).toBe(400);

    // Restore default columns for subsequent tests
    applicationColumnsRepo.saveForUser(testUserId, DEFAULT_APPLICATION_COLUMNS);
  });
});

describe('Application Dossier Connections (CV, Cover Letter, Job Analysis & Contact Fields)', () => {
  it('persists and updates full dossier fields and linked studio documents via repo and API', async () => {
    const cv = cvsRepo.create(testUserId, {
      title: 'Staff Systems Designer — Stripe',
      targetRole: 'Staff Systems Designer',
      targetCompany: 'Stripe',
      templateId: 'editorial-classic',
      profileSnapshot: SAMPLE_DEMO_PROFILE,
      designConfig: applyTemplateToDesign('editorial-classic'),
    });

    const letter = coverLettersRepo.create(testUserId, {
      cvId: cv.id,
      title: 'Stripe — Staff Systems Designer Cover Letter',
      recipientName: 'Claire Beaumont',
      companyName: 'Stripe',
      roleTitle: 'Staff Systems Designer',
      tone: 'executive',
      content: {
        documentLocale: 'en',
        templateId: 'sapphire-executive',
        senderName: 'Elena Vance',
        senderEmail: 'elena@example.studio',
        senderPhone: '+41 44 580 19 40',
        senderLocation: 'Zurich',
        dateLine: '2026-12-07',
        recipientTitle: 'Hiring Team',
        salutation: 'Dear Claire Beaumont,',
        openingParagraph: 'Opening paragraph for Stripe.',
        bodyParagraphs: ['Body paragraph with verified impact.'],
        closingParagraph: 'Closing paragraph.',
        signOff: 'Sincerely,',
        signatureName: 'Elena Vance',
      },
    });

    const analysis = jobAnalysesRepo.create(testUserId, {
      jobTitle: 'Staff Systems Designer',
      companyName: 'Stripe',
      rawDescription: 'Lead design systems architecture across global payment surfaces.',
      analysis: JobAnalysisPayloadSchema.parse({
        mustHaveSkills: ['Design Systems', 'TypeScript'],
      }),
    });

    const createReq = authedRequest('http://localhost/api/applications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        companyName: 'Stripe',
        roleTitle: 'Staff Systems Designer',
        location: 'Zurich / Remote',
        jobUrl: 'https://stripe.com/jobs/listing/staff-systems-designer',
        status: 'applied',
        appliedAt: '2026-12-05',
        followUpAt: '2026-12-12',
        salaryRange: 'CHF 185,000 – CHF 215,000',
        notes: 'Submitted tailored CV and sapphire-executive cover letter.',
        cvId: cv.id,
        coverLetterId: letter.id,
        jobAnalysisId: analysis.id,
        recruiterName: 'Claire Beaumont',
        recruiterEmail: 'claire.beaumont@stripe.com',
        nextStep: 'System design walkthrough on Thursday',
        priority: 'high',
      }),
    });
    const createRes = await runWithRequestContext(createReq, () => postApplication(createReq));

    expect(createRes.status).toBe(201);
    const createdJson = (await createRes.json()) as { application: JobApplication };
    const created = createdJson.application;
    expect(created.cvId).toBe(cv.id);
    expect(created.coverLetterId).toBe(letter.id);
    expect(created.jobAnalysisId).toBe(analysis.id);
    expect(created.recruiterName).toBe('Claire Beaumont');
    expect(created.recruiterEmail).toBe('claire.beaumont@stripe.com');
    expect(created.nextStep).toBe('System design walkthrough on Thursday');
    expect(created.priority).toBe('high');
    expect(created.jobUrl).toBe('https://stripe.com/jobs/listing/staff-systems-designer');

    // Update dossier fields via PATCH /api/applications/[id]
    const patchReq = authedRequest(`http://localhost/api/applications/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status: 'interviewing',
        priority: 'medium',
        recruiterName: 'Marc Weber',
        recruiterEmail: 'marc.weber@stripe.com',
        nextStep: 'Executive panel interview with VP Design',
      }),
    });
    const patchRes = await runWithRequestContext(patchReq, () =>
      patchApplicationById(patchReq, { params: Promise.resolve({ id: created.id }) }),
    );
    expect(patchRes.status).toBe(200);
    const patchedJson = (await patchRes.json()) as { application: JobApplication };
    expect(patchedJson.application.status).toBe('interviewing');
    expect(patchedJson.application.priority).toBe('medium');
    expect(patchedJson.application.recruiterName).toBe('Marc Weber');
    expect(patchedJson.application.recruiterEmail).toBe('marc.weber@stripe.com');
    expect(patchedJson.application.nextStep).toBe('Executive panel interview with VP Design');
    // Previously linked docs remain intact
    expect(patchedJson.application.cvId).toBe(cv.id);
    expect(patchedJson.application.coverLetterId).toBe(letter.id);
    expect(patchedJson.application.jobAnalysisId).toBe(analysis.id);

    // GET /api/applications returns both applications and columns
    const listReq = authedRequest('http://localhost/api/applications');
    const listRes = await runWithRequestContext(listReq, () => getApplications());
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as {
      applications: JobApplication[];
      columns: ApplicationPipelineColumn[];
    };
    expect(listJson.applications.some((a) => a.id === created.id)).toBe(true);
    expect(listJson.columns.length).toBeGreaterThanOrEqual(1);

    // GET /api/applications/[id] returns updated record
    const singleReq = authedRequest(`http://localhost/api/applications/${created.id}`);
    const singleRes = await runWithRequestContext(singleReq, () =>
      getApplicationById(singleReq, { params: Promise.resolve({ id: created.id }) }),
    );
    expect(singleRes.status).toBe(200);

    // Cross-tenant isolation: linking another user's CV is rejected with 404
    const foreignCv = cvsRepo.create(otherUserId, {
      title: 'Foreign CV',
      templateId: 'editorial-classic',
      profileSnapshot: SAMPLE_DEMO_PROFILE,
      designConfig: applyTemplateToDesign('editorial-classic'),
    });
    const crossTenantReq = authedRequest(`http://localhost/api/applications/${created.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cvId: foreignCv.id }),
    });
    const crossTenantRes = await runWithRequestContext(crossTenantReq, () =>
      patchApplicationById(crossTenantReq, { params: Promise.resolve({ id: created.id }) }),
    );
    expect(crossTenantRes.status).toBe(404);
  });
});

describe('Vacancy URL Extractor (JSON-LD, Meta Tags, URL Fallback & Bot-Wall Safety)', () => {
  it('extracts structured JobPosting JSON-LD fields cleanly without network calls', () => {
    const html = `
      <!doctype html>
      <html>
        <head>
          <title>Senior Platform Engineer - Helvetia Cloud | Careers</title>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org/",
              "@type": "JobPosting",
              "title": "Senior Platform Engineer",
              "hiringOrganization": {
                "@type": "Organization",
                "name": "Helvetia Cloud"
              },
              "jobLocation": {
                "@type": "Place",
                "address": {
                  "@type": "PostalAddress",
                  "addressLocality": "Zurich",
                  "addressCountry": "Switzerland"
                }
              },
              "jobLocationType": "TELECOMMUTE",
              "baseSalary": {
                "@type": "MonetaryAmount",
                "currency": "EUR",
                "value": {
                  "@type": "QuantitativeValue",
                  "minValue": 110000,
                  "maxValue": 140000,
                  "unitText": "YEAR"
                }
              },
              "description": "<p>Build resilient distributed systems in TypeScript and Go.</p><p>Collaborate with product engineering squads across Europe.</p>"
            }
          </script>
        </head>
        <body><h1>Senior Platform Engineer</h1></body>
      </html>
    `;

    const extracted = extractVacancyFromHtml(
      html,
      'https://careers.helvetiacloud.ch/jobs/senior-platform-engineer',
    );
    expect(extracted.companyName).toBe('Helvetia Cloud');
    expect(extracted.roleTitle).toBe('Senior Platform Engineer');
    expect(extracted.location).toContain('Zurich');
    expect(extracted.location).toContain('Remote');
    expect(extracted.salaryRange).toBe('€110,000 – €140,000/yr');
    expect(extracted.summary).toContain('resilient distributed systems');
    expect(extracted.notes).toContain('TypeScript');
    expect(isLikelyBlockedHtml(html, extracted)).toBe(false);
  });

  it('extracts OpenGraph meta tags and body salary/location heuristics when JSON-LD is absent', () => {
    const html = `
      <html>
        <head>
          <title>Principal Product Designer at Atelier Labs | Jobs</title>
          <meta property="og:site_name" content="Atelier Labs Careers" />
          <meta property="og:title" content="Principal Product Designer at Atelier Labs" />
          <meta property="og:description" content="Lead editorial design systems and craft-driven web tools for European studios." />
        </head>
        <body>
          <main>
            <p>Location: Amsterdam, Netherlands</p>
            <p>Compensation: €95,000 - €120,000 per year</p>
          </main>
        </body>
      </html>
    `;

    const extracted = extractVacancyFromHtml(
      html,
      'https://atelierlabs.example.com/careers/principal-product-designer',
    );
    expect(extracted.companyName).toBe('Atelier Labs');
    expect(extracted.roleTitle).toBe('Principal Product Designer');
    expect(extracted.location).toBe('Amsterdam, Netherlands');
    expect(extracted.salaryRange).toContain('€95,000');
    expect(extracted.summary).toContain('editorial design systems');
  });

  it('derives smart company, role, and location hints from ATS URL slugs without network calls', () => {
    const greenhouse = extractVacancyHintsFromUrl(
      'https://boards.greenhouse.io/stripe/jobs/senior-frontend-engineer',
    );
    expect(greenhouse.companyName).toBe('Stripe');
    expect(greenhouse.roleTitle).toBe('Senior Frontend Engineer');

    const linkedin = extractVacancyHintsFromUrl(
      'https://www.linkedin.com/jobs/view/staff-ai-engineer-at-linear-4012345678/',
    );
    expect(linkedin.companyName).toBe('Linear');
    expect(linkedin.roleTitle).toBe('Staff AI Engineer');

    const workday = extractVacancyHintsFromUrl(
      'https://acme.wd3.myworkdayjobs.com/en-US/Careers/job/Zurich-Switzerland/Staff-Backend-Engineer_JR99210',
    );
    expect(workday.companyName).toBe('Acme');
    expect(workday.location).toBe('Zurich Switzerland');
    expect(workday.roleTitle).toBe('Staff Backend Engineer');
  });

  it('detects bot-blocked HTML and returns graceful partial hints or SSRF rejection from POST /api/applications/extract-url', async () => {
    const blockedHtml = '<html><head><title>Just a moment...</title></head><body>cf-browser-verification</body></html>';
    const emptyExtracted = extractVacancyFromHtml(
      blockedHtml,
      'https://boards.greenhouse.io/stripe/jobs/staff-ux-engineer',
    );
    expect(isLikelyBlockedHtml(blockedHtml, emptyExtracted)).toBe(true);

    // Mocked clean JSON-LD fetch (using example.com IPv4/public resolution via mocked fetch?
    // Note: fetchExternalSafe resolves DNS first; test both bot-blocked fallback & SSRF blocking safely!)
    const ssrfReq = authedRequest('http://localhost/api/applications/extract-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'http://127.0.0.1:8080/internal-admin' }),
    });
    const ssrfRes = await runWithRequestContext(ssrfReq, () => postExtractVacancyUrl(ssrfReq));
    expect(ssrfRes.status).toBe(400);
    const ssrfJson = (await ssrfRes.json()) as { code?: string };
    expect(ssrfJson.code).toBe('SSRF_BLOCKED');

    // Invalid non-http protocol returns 400 INVALID_URL
    const invalidReq = authedRequest('http://localhost/api/applications/extract-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'javascript:alert(1)' }),
    });
    const invalidRes = await runWithRequestContext(invalidReq, () =>
      postExtractVacancyUrl(invalidReq),
    );
    expect(invalidRes.status).toBe(400);

    // Network/bot failure returns HTTP 200 with partial: true and URL hints (zero crashes!)
    vi.spyOn(dns, 'lookup').mockImplementation(
      (async () => [{ address: '93.184.216.34', family: 4 }]) as unknown as typeof dns.lookup,
    );
    mockPinnedHttp(() => ({ status: 403, body: 'Access Denied' }));
    const blockedReq = authedRequest('http://localhost/api/applications/extract-url', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: 'https://boards.greenhouse.io/stripe/jobs/senior-frontend-engineer',
        locale: 'en',
      }),
    });
    const blockedRes = await runWithRequestContext(blockedReq, () =>
      postExtractVacancyUrl(blockedReq),
    );
    expect(blockedRes.status).toBe(200);
    const blockedJson = (await blockedRes.json()) as {
      ok: boolean;
      partial: boolean;
      warningCode?: string;
      extracted: { companyName: string; roleTitle: string; jobUrl: string };
    };
    expect(blockedJson.ok).toBe(true);
    expect(blockedJson.partial).toBe(true);
    expect(blockedJson.warningCode).toBe('blocked_or_partial');
    expect(blockedJson.extracted.companyName).toBe('Stripe');
    expect(blockedJson.extracted.roleTitle).toBe('Senior Frontend Engineer');
  });
});
