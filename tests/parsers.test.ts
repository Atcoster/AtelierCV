import dns from 'node:dns/promises';
import { describe, expect, it, vi, afterEach } from 'vite-plus/test';
import { Document, Packer, Paragraph, TextRun } from 'docx';
import JSZip from 'jszip';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import {
  detectProfileDiagnostics,
  importLinkedInUrl,
  parseDocumentBuffer,
  parseLinkedInPdf,
  parseLinkedInText,
  parseLinkedInZip,
  reconstructProfileFromText,
  smartMergeProfiles,
} from '@/lib/parsers';
import { CareerProfileSchema } from '@/types';
import { mockPinnedHttp } from './helpers/mock-http';

async function createSamplePdfBuffer(lines: string[]): Promise<Buffer> {
  const doc = await PDFDocument.create();
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const page = doc.addPage([595, 842]);
  let y = 780;
  for (const line of lines) {
    page.drawText(line, { x: 48, y, size: 11, font });
    y -= 18;
  }
  return Buffer.from(await doc.save());
}

async function createSampleDocxBuffer(lines: string[]): Promise<Buffer> {
  const doc = new Document({
    sections: [
      {
        children: lines.map(
          (line) =>
            new Paragraph({
              children: [new TextRun({ text: line })],
            }),
        ),
      },
    ],
  });
  return Packer.toBuffer(doc);
}

async function createSampleOdtBuffer(paragraphs: string[]): Promise<Buffer> {
  const zip = new JSZip();
  zip.file('mimetype', 'application/vnd.oasis.opendocument.text');
  const body = paragraphs
    .map((p) => `<text:p>${p.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text:p>`)
    .join('\n');
  zip.file(
    'content.xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0">
  <office:body><office:text>${body}</office:text></office:body>
</office:document-content>`,
  );
  return zip.generateAsync({ type: 'nodebuffer' });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('Document Parsers, LinkedIn Importer & Diagnostics', () => {
  it('parses a real text-selectable PDF via pdf-parse', async () => {
    const pdfBuf = await createSamplePdfBuffer([
      'Clara Lindqvist',
      'Principal Systems Engineer',
      'clara.lindqvist@example.ch | Zurich, Switzerland',
      'Summary',
      'Distributed systems architect with 8 years building resilient payment platforms.',
      'Experience',
      'Staff Engineer | Helvetia Pay | 2021-03 - Present',
      '- Reduced settlement latency by 42% across 12M daily transactions.',
      'Skills',
      'TypeScript, Go, PostgreSQL, Distributed Systems',
    ]);

    const parsed = await parseDocumentBuffer({
      buffer: pdfBuf,
      fileName: 'clara-cv.pdf',
      mimeType: 'application/pdf',
    });

    expect(parsed.format).toBe('pdf');
    expect(parsed.isLikelyScanned).toBe(false);
    expect(parsed.rawText).toContain('Clara Lindqvist');
    expect(parsed.rawText).toContain('Helvetia Pay');
    expect(parsed.rawTextLength).toBeGreaterThan(80);
  });

  it('detects scanned or image-only PDFs with fewer than 40 characters', async () => {
    const emptyPdf = await createSamplePdfBuffer([]);
    const parsed = await parseDocumentBuffer({
      buffer: emptyPdf,
      fileName: 'scanned-resume.pdf',
      mimeType: 'application/pdf',
    });

    expect(parsed.format).toBe('pdf');
    expect(parsed.isLikelyScanned).toBe(true);
    expect(parsed.warnings.length).toBeGreaterThan(0);
    expect(parsed.warnings[0]).toMatch(/scanned|image-only/i);
  });

  it('parses a real DOCX file via mammoth', async () => {
    const docxBuf = await createSampleDocxBuffer([
      'Marcus Thorne',
      'Senior Product Designer',
      'marcus@example.io | Berlin, Germany',
      'Summary',
      'Design systems leader specializing in accessible enterprise authoring workflows.',
      'Experience',
      'Lead Product Designer | Nordik Cloud | 2020-01 - Present',
      '- Shipped unified design tokens across 9 web applications, cutting UI defects by 35%.',
      'Education',
      'M.Sc. Interaction Design | TU Berlin | 2015-09 - 2017-06',
      'Skills',
      'Design Systems, Figma, TypeScript, Accessibility, React',
    ]);

    const parsed = await parseDocumentBuffer({
      buffer: docxBuf,
      fileName: 'marcus-thorne.docx',
    });

    expect(parsed.format).toBe('docx');
    expect(parsed.isLikelyScanned).toBe(false);
    expect(parsed.rawText).toContain('Marcus Thorne');
    expect(parsed.rawText).toContain('Nordik Cloud');

    const { profile } = reconstructProfileFromText(parsed.rawText, {
      sourceType: 'docx',
      fileName: 'marcus-thorne.docx',
    });
    expect(profile.personalDetails.fullName).toBe('Marcus Thorne');
    expect(profile.personalDetails.email).toBe('marcus@example.io');
    expect(profile.workExperience.length).toBeGreaterThanOrEqual(1);
    expect(profile.skills.map((s) => s.name)).toContain('TypeScript');
  });

  it('parses a real ODT file via jszip content.xml extraction', async () => {
    const odtBuf = await createSampleOdtBuffer([
      'Hannah Weber',
      'hannah.weber@example.de | Munich, Germany',
      'Summary',
      'Data platform engineer focused on streaming analytics and governance.',
      'Experience',
      'Data Engineer | Alpine Data GmbH | 2021-05 - Present',
      '- Built Python and SQL pipelines processing 1.5TB daily.',
      'Skills',
      'Python, SQL, Apache Airflow, dbt',
    ]);

    const parsed = await parseDocumentBuffer({
      buffer: odtBuf,
      fileName: 'hannah-weber.odt',
    });

    expect(parsed.format).toBe('odt');
    expect(parsed.rawText).toContain('Hannah Weber');
    expect(parsed.rawText).toContain('Alpine Data GmbH');
  });

  it('parses UTF-8 TXT files cleanly', async () => {
    const txtBuf = Buffer.from(
      'Liam OConnor\nliam@example.org\nSkills\nTypeScript, Node.js, React\n',
      'utf8',
    );
    const parsed = await parseDocumentBuffer({
      buffer: txtBuf,
      fileName: 'liam.txt',
      mimeType: 'text/plain',
    });
    expect(parsed.format).toBe('txt');
    expect(parsed.rawText).toContain('Liam OConnor');
  });

  it('imports LinkedIn pasted text and LinkedIn PDF exports cleanly', async () => {
    const pasted = `
Sofia Alvarez
Staff Frontend Architect
Madrid, Spain
sofia.alvarez@example.es

Summary
Frontend architect with 10 years building accessible React and TypeScript applications.

Experience
Staff Frontend Engineer at Solis Digital (2022-02 - Present)
- Reduced core bundle size by 41% and improved Lighthouse accessibility to 100.

Education
B.Sc. Computer Engineering, Universidad Politécnica de Madrid, 2010 - 2014

Skills
React, TypeScript, Next.js, Accessibility, Design Systems

Languages
Spanish (Native), English (C2)
`;
    const pasteResult = parseLinkedInText(pasted);
    expect(pasteResult.status).toBe('ok');
    expect(pasteResult.strategy).toBe('paste_text');
    expect(pasteResult.profile?.personalDetails.fullName).toBe('Sofia Alvarez');
    expect(pasteResult.profile?.workExperience.length).toBeGreaterThanOrEqual(1);
    expect(pasteResult.profile?.skills.length).toBeGreaterThanOrEqual(4);

    const pdfBuf = await createSamplePdfBuffer([
      'Sofia Alvarez',
      'Staff Frontend Architect',
      'Contact',
      'sofia.alvarez@example.es',
      'Summary',
      'Frontend architect building design systems and accessible web platforms.',
      'Experience',
      'Staff Frontend Engineer | Solis Digital | 2022-02 - Present',
      '- Cut build latency by 38%.',
      'Page 1 of 1',
    ]);
    const pdfResult = await parseLinkedInPdf(pdfBuf, 'Profile.pdf');
    expect(pdfResult.status).toBe('ok');
    expect(pdfResult.strategy).toBe('pdf_export');
    expect(pdfResult.profile?.personalDetails.fullName).toBe('Sofia Alvarez');
  });

  it('returns fallback_required when LinkedIn URL responds with authwall/999', async () => {
    vi.spyOn(dns, 'lookup').mockImplementation(
      (async () => [{ address: '93.184.216.34', family: 4 }]) as unknown as typeof dns.lookup,
    );
    mockPinnedHttp(() => ({ status: 999, body: 'Authwall' }));

    const result = await importLinkedInUrl('https://www.linkedin.com/in/elena-vance-demo');
    expect(result.status).toBe('fallback_required');
    expect(result.strategy).toBe('public_url');
    expect(result.strategies).toEqual(['pdf_export', 'paste_text']);
    expect(result.reason).toMatch(/authwall|999|sign-in/i);
  });

  it('detects missing dates, inconsistent formats, duplicates, weak verbs, typos, and missing metrics', () => {
    const flawedProfile = CareerProfileSchema.parse({
      personalDetails: {
        fullName: '',
        email: '',
      },
      summary: 'Brief  summary with teh typo.',
      workExperience: [
        {
          id: 'exp-1',
          company: 'Acme Corp',
          role: 'Engineer',
          startDate: '2021-04',
          endDate: '',
          isCurrent: false,
          highlights: [
            'worked on backend APIs and helped with managment tasks',
            'lowercase start without numbers',
          ],
        },
        {
          id: 'exp-2',
          company: 'Acme Corp',
          role: 'Engineer',
          startDate: '2021-04',
          endDate: 'May 2023',
          isCurrent: false,
          highlights: ['Responsible for deployments'],
        },
      ],
      education: [
        {
          id: 'edu-1',
          institution: 'State University',
          degree: 'B.Sc.',
          startDate: '',
          endDate: '',
        },
      ],
      skills: [
        { id: 's1', name: 'TypeScript', category: 'Core', proficiency: 'expert' },
        { id: 's2', name: 'typescript', category: 'Core', proficiency: 'proficient' },
      ],
    });

    const diagnostics = detectProfileDiagnostics(flawedProfile);
    const titles = diagnostics.map((d) => d.title.toLowerCase());

    expect(titles.some((t) => t.includes('missing full name'))).toBe(true);
    expect(titles.some((t) => t.includes('missing contact email'))).toBe(true);
    expect(titles.some((t) => t.includes('missing end date'))).toBe(true);
    expect(titles.some((t) => t.includes('duplicate experience'))).toBe(true);
    expect(titles.some((t) => t.includes('inconsistent date formats'))).toBe(true);
    expect(titles.some((t) => t.includes('weak phrasing'))).toBe(true);
    expect(titles.some((t) => t.includes('spelling typo'))).toBe(true);
    expect(titles.some((t) => t.includes('duplicate skills'))).toBe(true);
    expect(titles.some((t) => t.includes('missing quantifiable'))).toBe(true);
  });

  it('rescues LinkedIn 2-column PDF masthead, stacked/grouped roles, and protocol-less URLs', async () => {
    const pdfBuf = await createSamplePdfBuffer([
      'Contact',
      'www.linkedin.com/in/elena-vance-ch (LinkedIn)',
      'github.com/elenavance',
      'elena@vance.dev',
      'Top Skills',
      'Distributed Systems',
      'TypeScript',
      'Languages',
      'German',
      'Native or bilingual proficiency',
      'English',
      'Full professional proficiency',
      'Elena Vance',
      'Principal Platform Architect',
      'Zurich, Switzerland',
      'Summary',
      'Platform architect scaling reliable fintech systems across Europe.',
      'Experience',
      'Helvetia Cloud',
      '3 years 5 months',
      'Principal Architect',
      'Mar 2023 - Present · 1 yr 9 mos',
      'Zurich, Switzerland',
      '- Reduced p99 API latency by 45%.',
      'Staff Software Engineer',
      'Jul 2021 - Feb 2023 · 1 yr 8 mos',
      '- Led migration to event-driven settlement.',
    ]);

    const res = await parseLinkedInPdf(pdfBuf, 'ElenaVance.pdf');
    expect(res.status).toBe('ok');
    expect(res.profile?.personalDetails.fullName).toBe('Elena Vance');
    expect(res.profile?.personalDetails.email).toBe('elena@vance.dev');
    expect(res.profile?.personalDetails.linkedinUrl).toBe(
      'https://www.linkedin.com/in/elena-vance-ch',
    );
    expect(res.profile?.personalDetails.githubUrl).toBe('https://github.com/elenavance');
    expect(res.profile?.personalDetails.location).toBe('Zurich, Switzerland');
    expect(res.profile?.headline).toBe('Principal Platform Architect');
    expect(res.profile?.languages).toHaveLength(2);
    expect(res.profile?.languages[0]?.proficiency).toBe('Native');
    expect(res.profile?.workExperience).toHaveLength(2);
    expect(res.profile?.workExperience[0]?.company).toBe('Helvetia Cloud');
    expect(res.profile?.workExperience[1]?.company).toBe('Helvetia Cloud');
    expect(res.profile?.workExperience[0]?.role).toBe('Principal Architect');
  });

  it('cleans LinkedIn web copy-paste duplicates, UI chrome, multi-line certs, and per-role skills', () => {
    const pastedWeb = `
Skip to main content
Home
My Network
Jobs
Messaging
Noah Lindholm
Noah Lindholm
Staff Security Engineer
500+ connections
Contact info

About
About
Security engineer focused on zero-trust cloud infrastructure.

Experience
Experience
Senior Security Engineer
Acme Cloud · Full-time
Jan 2022 - Present · 2 yrs 11 mos
Berlin, Germany · Hybrid
- Hardened Kubernetes clusters and cut IAM incident response time by 60%.
Skills: Kubernetes · Terraform · Go

Licenses & certifications
AWS Certified Security - Specialty
Amazon Web Services (AWS)
Issued Mar 2023 · Expires Mar 2026 · Credential ID AWS-SEC-991
Show credential

Interests
Cloud Security, Trail Running, Open Source
`;

    const res = parseLinkedInText(pastedWeb);
    expect(res.status).toBe('ok');
    expect(res.profile?.personalDetails.fullName).toBe('Noah Lindholm');
    expect(res.profile?.headline).toBe('Staff Security Engineer');
    expect(res.profile?.summary).toContain('zero-trust cloud infrastructure');
    expect(res.profile?.workExperience).toHaveLength(1);
    expect(res.profile?.workExperience[0]?.role).toBe('Senior Security Engineer');
    expect(res.profile?.workExperience[0]?.company).toBe('Acme Cloud');
    expect(res.profile?.workExperience[0]?.employmentType).toBe('Full-time');
    expect(res.profile?.workExperience[0]?.technologies).toEqual([
      'Kubernetes',
      'Terraform',
      'Go',
    ]);
    expect(res.profile?.skills.map((s) => s.name)).toEqual(
      expect.arrayContaining(['Kubernetes', 'Terraform', 'Go']),
    );
    expect(res.profile?.certifications).toHaveLength(1);
    expect(res.profile?.certifications[0]?.name).toBe('AWS Certified Security - Specialty');
    expect(res.profile?.certifications[0]?.issuer).toBe('Amazon Web Services (AWS)');
    expect(res.profile?.certifications[0]?.credentialId).toBe('AWS-SEC-991');
    expect(res.profile?.interests?.map((i) => i.label)).toEqual([
      'Cloud Security',
      'Trail Running',
      'Open Source',
    ]);
  });

  it('imports enriched LinkedIn ZIP archives including email, phone, websites, honors, and volunteering', async () => {
    const zip = new JSZip();
    zip.file(
      'Profile.csv',
      'First Name,Last Name,Headline,Summary,Geo Location,Websites\nLukas,Meier,Data Architect,Builds lakehouses.,"Zurich, Switzerland","[PERSONAL:https://lukasmeier.ch,GITHUB:https://github.com/lmeier]"\n',
    );
    zip.file('Email Addresses.csv', 'Email Address,Confirmed,Primary\nlukas@meier.ch,Yes,Yes\n');
    zip.file('PhoneNumbers.csv', 'Number,Type\n+41 79 555 12 34,Mobile\n');
    zip.file(
      'Positions.csv',
      'Company Name,Title,Description,Location,Started On,Finished On\nAlpine AI,Lead Data Architect,"Scaled Spark pipelines by 3x.",Zurich,Jan 2022,\n',
    );
    zip.file('Languages.csv', 'Name,Proficiency\nGerman,NATIVE_OR_BILINGUAL\nFrench,FULL_PROFESSIONAL\n');
    zip.file('Honors.csv', 'Title,Description,Issued On\nSwiss Data Award,Best Open Lakehouse,Nov 2023\n');
    zip.file(
      'Volunteering.csv',
      'Organization,Role,Cause,Started On,Finished On,Description\nCode4Kids,Mentor,Education,2020,2023,Taught Python\n',
    );

    const zipBuf = await zip.generateAsync({ type: 'nodebuffer' });
    const res = await parseLinkedInZip(zipBuf, 'Complete_Archive.zip');

    expect(res.status).toBe('ok');
    expect(res.profile?.personalDetails.email).toBe('lukas@meier.ch');
    expect(res.profile?.personalDetails.phone).toBe('+41 79 555 12 34');
    expect(res.profile?.personalDetails.website).toBe('https://lukasmeier.ch');
    expect(res.profile?.personalDetails.githubUrl).toBe('https://github.com/lmeier');
    expect(res.profile?.workExperience[0]?.metrics).toContain('3x');
    expect(res.profile?.languages[0]?.proficiency).toBe('Native');
    expect(res.profile?.volunteer).toHaveLength(1);
    expect(res.profile?.additionalSections[0]?.sectionType).toBe('awards');
  });

  it('reconstructs multilingual German/French/Spanish/Dutch CV sections and dates', () => {
    const germanCv = [
      'Anna Schneider',
      'anna@schneider.de | München, Deutschland',
      'Kurzprofil',
      'Erfahrene Produktmanagerin für B2B-SaaS-Plattformen.',
      'Berufserfahrung',
      'Senior Product Manager | Isar Cloud | Mär 2021 - Heute',
      '- Umsatz um 32% gesteigert.',
      'Ausbildung',
      'M.Sc. Wirtschaftsinformatik, TU München, Okt 2015 - Sep 2017',
      'Kenntnisse',
      'Product Strategy, SQL, Figma',
      'Sprachen',
      'Deutsch (Muttersprache), Englisch (Verhandlungssicher)',
    ].join('\n');

    const { profile } = reconstructProfileFromText(germanCv, { sourceType: 'pdf' });
    expect(profile.personalDetails.fullName).toBe('Anna Schneider');
    expect(profile.summary).toContain('B2B-SaaS');
    expect(profile.workExperience).toHaveLength(1);
    expect(profile.workExperience[0]?.isCurrent).toBe(true);
    expect(profile.workExperience[0]?.endDate).toBe('Present');
    expect(profile.education).toHaveLength(1);
    expect(profile.skills.map((s) => s.name)).toEqual(['Product Strategy', 'SQL', 'Figma']);
    expect(profile.languages[0]?.proficiency).toBe('Native');
  });

  it('smartMergeProfiles deduplicates overlapping entries, enriches missing fields, and preserves photoConfig', () => {
    const base = CareerProfileSchema.parse({
      personalDetails: {
        fullName: 'Maya Lin',
        email: 'maya@example.com',
        photoConfig: {
          assetId: 'asset-123',
          dataUrl: '/api/assets/avatar?v=1',
          alt: 'Maya portrait',
          cropZoom: 1.2,
          cropX: 0,
          cropY: 0,
        },
      },
      summary: 'Short bio.',
      workExperience: [
        {
          id: 'exp-1',
          company: 'Studio North',
          role: 'Design Lead',
          startDate: '2021-01',
          highlights: ['Led 6 designers across web products.'],
        },
      ],
      skills: [{ id: 's1', name: 'Figma', category: 'Core', proficiency: 'expert' }],
    });

    const incoming = CareerProfileSchema.parse({
      personalDetails: {
        fullName: 'Maya Lin',
        location: 'Amsterdam, Netherlands',
        linkedinUrl: 'https://www.linkedin.com/in/mayalin',
      },
      headline: 'Principal Product Designer',
      summary: 'Design leader with 9 years building accessible SaaS systems across Europe.',
      workExperience: [
        {
          id: 'exp-inc-1',
          company: 'Studio North',
          role: 'Design Lead',
          location: 'Amsterdam, Netherlands',
          startDate: '2021-01',
          endDate: 'Present',
          isCurrent: true,
          highlights: [
            'Led 6 designers across web products.',
            'Cut design QA defects by 40%.',
          ],
          technologies: ['Figma', 'Design Tokens'],
        },
      ],
      skills: [
        { id: 's2', name: 'figma', category: 'Design', proficiency: 'proficient' },
        { id: 's3', name: 'Design Tokens', category: 'Design', proficiency: 'proficient' },
      ],
    });

    const merged = smartMergeProfiles(base, incoming, 'merge');
    expect(merged.personalDetails.photoConfig.assetId).toBe('asset-123');
    expect(merged.personalDetails.location).toBe('Amsterdam, Netherlands');
    expect(merged.personalDetails.linkedinUrl).toBe('https://www.linkedin.com/in/mayalin');
    expect(merged.headline).toBe('Principal Product Designer');
    expect(merged.summary).toContain('9 years building');
    expect(merged.workExperience).toHaveLength(1);
    expect(merged.workExperience[0]?.endDate).toBe('Present');
    expect(merged.workExperience[0]?.highlights).toHaveLength(2);
    expect(merged.workExperience[0]?.technologies).toEqual(['Figma', 'Design Tokens']);
    expect(merged.skills).toHaveLength(2);
    expect(merged.skills.find((s) => s.name === 'Figma')?.category).toBe('Design');

    const replaced = smartMergeProfiles(base, incoming, 'replace');
    expect(replaced.personalDetails.photoConfig.assetId).toBe('asset-123');
    expect(replaced.personalDetails.email).toBe('maya@example.com');
  });
});
