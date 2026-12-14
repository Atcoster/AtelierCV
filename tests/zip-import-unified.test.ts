import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import JSZip from 'jszip';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';
import { closeDb, getDb } from '@/lib/db/client';
import { parseLinkedInZip } from '@/lib/parsers';
import { MAX_ZIP_UPLOAD_BYTES, sanitizeFileName, validateUpload } from '@/lib/security';
import { createApp } from '@/server/app';
import type { CareerProfile } from '@/types';

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'atelier-zip-import-'));
const dbPath = path.join(tempDir, 'zip-import.db');
let savedDbPath: string | undefined;

beforeAll(() => {
  savedDbPath = process.env.ATELIER_DB_PATH;
  process.env.ATELIER_DB_PATH = dbPath;
  getDb();
});

afterAll(() => {
  closeDb();
  if (savedDbPath === undefined) {
    delete process.env.ATELIER_DB_PATH;
  } else {
    process.env.ATELIER_DB_PATH = savedDbPath;
  }
  fs.rmSync(tempDir, { recursive: true, force: true });
});

async function buildLinkedInExportZip(): Promise<Buffer> {
  const zip = new JSZip();
  const bom = '\uFEFF';
  const root = 'Complete_LinkedInDataExport_01';

  for (let i = 1; i <= 130; i += 1) {
    zip.file(`${root}/extra/entry-${String(i).padStart(3, '0')}.txt`, `artifact-${i}`);
  }
  zip.file('../evil.csv', `${bom}First Name,Last Name\nEvil,Attacker`);
  zip.file(`__MACOSX/${root}/._Profile.csv`, `${bom}First Name,Last Name\nMac,Ghost`);
  zip.file('__MACOSX/Profile.csv', `${bom}First Name,Last Name\nMac,Ghost`);

  zip.file(
    `${root}/Profile.csv`,
    `${bom}First Name,Last Name,Headline,Summary,Geo Location,Websites\n` +
      'Elena,Vance,Staff Platform Architect,Architecting resilient cloud APIs.,"Amsterdam, Netherlands","[PORTFOLIO:https://elenavance.dev,https://github.com/elenavance]"',
  );
  zip.file(`${root}/Email_Addresses.csv`, `${bom}Email Address,Confirmed,Primary\nelena.vance@example.org,Yes,Yes`);
  zip.file(`${root}/Phone Numbers.csv`, `${bom}Extension,Number,Type\n,+31 6 12345678,Mobile`);
  zip.file(
    `${root}/Positions.csv`,
    `${bom}Company Name,Title,Description,Location,Started On,Finished On\n` +
      'Nordic Cloud BV,Principal Engineer,"Built TypeScript and React microservices on PostgreSQL with Docker.",Amsterdam · Hybrid,2021-03,December 2024',
  );
  zip.file(`${root}/Skills.csv`, `${bom}Name\nTypeScript\nReact\nPostgreSQL`);
  zip.file(`${root}/Languages.csv`, `${bom}Name,Proficiency\nEnglish,FULL_PROFESSIONAL\nDutch,NATIVE`);

  return zip.generateAsync({ type: 'nodebuffer' });
}

describe('Unified ZIP Import Validation, Parsing & API', () => {
  it('validates ZIP uploads up to 25 MB with empty/x-zip-compressed MIME, rejects >25 MB, and preserves .zip extension', () => {
    const pkHeader = [0x50, 0x4b, 0x03, 0x04];
    const validMaxZip = Buffer.alloc(MAX_ZIP_UPLOAD_BYTES);
    validMaxZip.set(pkHeader, 0);

    const emptyMimeCheck = validateUpload({
      fileName: 'export.zip',
      mimeType: '',
      buffer: validMaxZip,
      allowedKinds: ['linkedin-zip'],
      maxBytes: MAX_ZIP_UPLOAD_BYTES,
    });
    expect(emptyMimeCheck.valid).toBe(true);
    expect(emptyMimeCheck.kind).toBe('linkedin-zip');
    expect(emptyMimeCheck.detectedMimeType).toBe('application/zip');

    const xZipCheck = validateUpload({
      fileName: 'export.zip',
      mimeType: 'application/x-zip-compressed',
      buffer: Buffer.from([...pkHeader, 0x14, 0x00]),
      allowedKinds: ['linkedin-zip'],
      maxBytes: MAX_ZIP_UPLOAD_BYTES,
    });
    expect(xZipCheck.valid).toBe(true);
    expect(xZipCheck.kind).toBe('linkedin-zip');

    const oversizedZip = Buffer.alloc(MAX_ZIP_UPLOAD_BYTES + 1);
    oversizedZip.set(pkHeader, 0);
    const overLimitCheck = validateUpload({
      fileName: 'oversized.zip',
      mimeType: 'application/zip',
      buffer: oversizedZip,
      allowedKinds: ['linkedin-zip'],
      maxBytes: MAX_ZIP_UPLOAD_BYTES,
    });
    expect(overLimitCheck.valid).toBe(false);
    expect(overLimitCheck.error).toContain('25 MB upload limit');

    const longName = `Complete_LinkedInDataExport_${'very_long_segment_'.repeat(8)}archive.zip`;
    const sanitized = sanitizeFileName(longName);
    expect(sanitized.length).toBeLessThanOrEqual(120);
    expect(sanitized.endsWith('.zip')).toBe(true);
  });

  it('parses nested BOM CSVs across >100 entries while ignoring traversal/__MACOSX and enriching workMode, technologies, and compact dates', async () => {
    const zipBuffer = await buildLinkedInExportZip();
    const result = await parseLinkedInZip(zipBuffer, 'Complete_LinkedInDataExport_01.zip');

    expect(result.status).toBe('ok');
    expect(result.strategy).toBe('linkedin_zip');
    expect(result.profile).not.toBeNull();

    const profile = result.profile!;
    expect(profile.personalDetails.fullName).toBe('Elena Vance');
    expect(profile.personalDetails.email).toBe('elena.vance@example.org');
    expect(profile.personalDetails.phone).toBe('+31 6 12345678');

    const exp = profile.workExperience[0]!;
    expect(exp.company).toBe('Nordic Cloud BV');
    expect(exp.workMode).toBe('hybrid');
    expect(exp.startDate).toBe('Mar 2021');
    expect(exp.endDate).toBe('Dec 2024');
    expect(exp.technologies).toEqual(expect.arrayContaining(['TypeScript', 'React', 'PostgreSQL', 'Docker']));
    expect(profile.skills.map((s) => s.name)).toEqual(expect.arrayContaining(['TypeScript', 'React', 'PostgreSQL']));
    expect(profile.languages).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ language: 'English', proficiency: 'Full Professional' }),
        expect.objectContaining({ language: 'Dutch', proficiency: 'Native' }),
      ]),
    );
  });

  it('falls back cleanly to a .txt CV inside a ZIP and rejects ZIPs without CSVs or readable CVs', async () => {
    const txtZip = new JSZip();
    txtZip.file(
      'docs/candidate-cv.txt',
      [
        'Marcus Sterling',
        'marcus.sterling@example.com | Berlin, Germany',
        'Summary',
        'Backend engineer specializing in TypeScript and distributed databases.',
        'Experience',
        'Senior Engineer | Spree Systems | 2022-01 - Present',
        'Skills',
        'TypeScript, Node.js, PostgreSQL',
      ].join('\n'),
    );
    const txtResult = await parseLinkedInZip(await txtZip.generateAsync({ type: 'nodebuffer' }), 'cv-bundle.zip');
    expect(txtResult.status).toBe('ok');
    expect(txtResult.strategy).toBe('linkedin_zip');
    expect(txtResult.profile?.personalDetails.fullName).toBe('Marcus Sterling');
    expect(txtResult.warnings.some((w) => w.includes('candidate-cv.txt'))).toBe(true);

    const emptyZip = new JSZip();
    emptyZip.file('metadata.json', '{"empty":true}');
    await expect(
      parseLinkedInZip(await emptyZip.generateAsync({ type: 'nodebuffer' }), 'empty.zip'),
    ).rejects.toThrow(/does not contain LinkedIn export CSV files/i);
  });

  it('accepts multipart ZIP LinkedIn export on POST /api/import/cv and returns populated profile', async () => {
    const app = createApp();
    const demoRes = await app.request('http://localhost/api/auth/demo', { method: 'POST' });
    expect(demoRes.status).toBe(200);
    const cookiePair = (demoRes.headers.get('Set-Cookie') ?? '').split(';')[0]!;

    const zipBuffer = await buildLinkedInExportZip();
    const formData = new FormData();
    formData.append(
      'file',
      new File([new Uint8Array(zipBuffer)], 'Complete_LinkedInDataExport_01.zip', {
        type: 'application/x-zip-compressed',
      }),
    );

    const importRes = await app.request('http://localhost/api/import/cv', {
      method: 'POST',
      headers: { Cookie: cookiePair },
      body: formData,
    });
    expect(importRes.status).toBe(200);

    const body = (await importRes.json()) as { format: string; profile: CareerProfile };
    expect(body.format).toBe('zip');
    expect(body.profile.personalDetails.fullName).toBe('Elena Vance');
    expect(body.profile.workExperience.length).toBeGreaterThan(0);
    expect(body.profile.skills.length).toBeGreaterThanOrEqual(3);
    expect(body.profile.languages.length).toBeGreaterThanOrEqual(2);
  });
});
