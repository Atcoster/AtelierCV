import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';
import JSZip from 'jszip';
import { hashPassword } from '@/lib/auth/password';
import { closeDb, getDb } from '@/lib/db/client';
import { applicationsRepo, cvsRepo, usersRepo } from '@/lib/db/repositories';
import { exportCvToDocx, resolvePaperOverride } from '@/lib/export';
import { resolveDocxFont } from '@/lib/export/docx/style';
import { applyTemplateToDesign, SAMPLE_DEMO_PROFILE } from '@/lib/templates';
import { sanitizeDownloadFilename } from '@/server/route-helpers';
import type { CVDocument } from '@/types';

describe('Wave D quality polish, export hardening, and tracker consolidation', () => {
  let tmpDir = '';
  let userId = '';

  beforeAll(() => {
    closeDb();
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ateliercv-wave-d-'));
    process.env.DATABASE_PATH = path.join(tmpDir, 'test.db');
    process.env.STORAGE_DIR = path.join(tmpDir, 'storage');
    getDb();
    const user = usersRepo.create({
      email: `wave-d-${Date.now()}@example.com`,
      name: 'José García',
      passwordHash: hashPassword('StrongPass!23'),
    });
    userId = user.id;
  });

  afterAll(() => {
    closeDb();
    fs.rmSync(tmpDir, { recursive: true, force: true });
  });

  it('normalizes accented Unicode names safely in sanitizeDownloadFilename', () => {
    expect(sanitizeDownloadFilename('José García CV', 'pdf')).toBe('Jose-Garcia-CV.pdf');
    expect(sanitizeDownloadFilename('François Müller — Äöü', 'docx')).toBe('Francois-Muller-Aou.docx');
    expect(sanitizeDownloadFilename('   ', 'txt')).toBe('atelier-cv-document.txt');
  });

  it('resolves A4 and Letter paper overrides consistently via resolvePaperOverride', () => {
    expect(resolvePaperOverride('letter')).toEqual({
      format: 'Letter',
      widthMm: 215.9,
      heightMm: 279.4,
    });
    expect(resolvePaperOverride(' A4 ')).toEqual({
      format: 'A4',
      widthMm: 210,
      heightMm: 297,
    });
    expect(resolvePaperOverride('custom')).toBeNull();
    expect(resolvePaperOverride('')).toBeNull();
  });

  it('emits keepNext on DOCX section headings and maps web fonts to Word-safe fonts', async () => {
    expect(resolveDocxFont('Newsreader', 'Georgia')).toBe('Georgia');
    expect(resolveDocxFont('Plus Jakarta Sans', 'Calibri')).toBe('Calibri');
    expect(resolveDocxFont('JetBrains Mono', 'Consolas')).toBe('Consolas');
    expect(resolveDocxFont('Calibri', 'Calibri')).toBe('Calibri');

    const cv: CVDocument = cvsRepo.create(userId, {
      title: 'Elena Vance CV',
      templateId: 'editorial-classic',
      targetRole: 'Staff Engineer',
      targetCompany: 'Atelier',
      profileSnapshot: SAMPLE_DEMO_PROFILE,
      designConfig: applyTemplateToDesign('editorial-classic'),
    });

    const buffer = await exportCvToDocx(cv);
    const zip = await JSZip.loadAsync(buffer);
    const documentXml = await zip.file('word/document.xml')?.async('string');
    expect(documentXml).toBeDefined();
    expect(documentXml).toContain('<w:keepNext/>');
    expect(documentXml).toContain('<w:keepLines/>');
    expect(documentXml).toContain('Georgia');
    expect(documentXml).toContain('Calibri');
  });

  it('reassigns both primary column statuses and legacy aliases in applicationsRepo.reassignStatus', () => {
    applicationsRepo.create(userId, {
      companyName: 'Acme Corp',
      roleTitle: 'Frontend Lead',
      status: 'saved',
    });
    applicationsRepo.create(userId, {
      companyName: 'Beacon Labs',
      roleTitle: 'Staff Engineer',
      status: 'tailoring',
    });
    applicationsRepo.create(userId, {
      companyName: 'Unchanged Co',
      roleTitle: 'Designer',
      status: 'interviewing',
    });

    const moved = applicationsRepo.reassignStatus(userId, ['saved', 'tailoring'], 'applied');
    expect(moved).toBe(2);

    const remaining = applicationsRepo.listByUser(userId);
    const statuses = remaining.map((a) => `${a.companyName}:${a.status}`).sort();
    expect(statuses).toEqual([
      'Acme Corp:applied',
      'Beacon Labs:applied',
      'Unchanged Co:interviewing',
    ]);
  });
});
