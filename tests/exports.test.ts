import { describe, expect, it } from 'vite-plus/test';
import path from 'node:path';
import JSZip from 'jszip';
import {
  buildPrintOriginCandidates,
  exportCoverLetterToDocx,
  exportCoverLetterToTxt,
  exportCvToDocx,
  exportCvToTxt,
  getBrowserCandidates,
  isLoopbackOrigin,
  renderCoverLetterWithPdfLib,
  renderCvWithPdfLib,
  sanitizePdfAscii,
} from '@/lib/export';
import { printPathWithPlaywright } from '@/lib/export/pdf-playwright';
import { getUploadsRoot } from '@/server/api/assets/avatar/storage';
import { resolveInternalPrintOrigins } from '@/server/route-helpers';
import {
  SAMPLE_DEMO_PROFILE,
  TEMPLATES,
  applyTemplateToDesign,
  getTemplateById,
} from '@/lib/templates';
import type { CoverLetter, CVDocument } from '@/types';

const now = new Date().toISOString();

const sampleCv: CVDocument = {
  id: 'cv-export-test',
  userId: 'user-export-test',
  title: 'Elena Vance — Staff Design Engineer',
  targetRole: 'Staff Design Engineer',
  targetCompany: 'Alpine Editorial Tech',
  jobAnalysisId: null,
  templateId: 'editorial-classic',
  profileSnapshot: SAMPLE_DEMO_PROFILE,
  designConfig: applyTemplateToDesign('editorial-classic'),
  atsReport: null,
  isDemo: false,
  createdAt: now,
  updatedAt: now,
};

const sampleCoverLetter: CoverLetter = {
  id: 'cl-export-test',
  userId: 'user-export-test',
  cvId: sampleCv.id,
  jobAnalysisId: null,
  title: 'Alpine Editorial Tech — Cover Letter',
  companyName: 'Alpine Editorial Tech',
  roleTitle: 'Staff Design Engineer',
  recipientName: 'Hiring Team',
  tone: 'editorial',
  content: {
    senderName: SAMPLE_DEMO_PROFILE.personalDetails.fullName,
    senderEmail: SAMPLE_DEMO_PROFILE.personalDetails.email,
    senderPhone: SAMPLE_DEMO_PROFILE.personalDetails.phone,
    senderLocation: SAMPLE_DEMO_PROFILE.personalDetails.location,
    dateLine: 'December 7, 2026',
    recipientTitle: 'Engineering Hiring Committee',
    salutation: 'Dear Hiring Team,',
    openingParagraph:
      'I am applying for the Staff Design Engineer position at Alpine Editorial Tech.',
    bodyParagraphs: [
      'At Helvetia Cloud Systems, I architected a WCAG 2.1 AA component library in React 19 and TypeScript that reduced UI defect tickets by 44%.',
    ],
    closingParagraph: 'Thank you for considering my application.',
    signOff: 'Sincerely,',
    signatureName: 'Elena Vance',
  },
  isDemo: false,
  createdAt: now,
  updatedAt: now,
};

describe('Template Catalog & Real Export Pipelines (PDF, DOCX, TXT)', () => {
  it('exposes the curated 51-template catalog including classic and signature premium IDs', () => {
    expect(TEMPLATES.length).toBe(51);
    expect(TEMPLATES.filter((t) => t.tier === 'premium')).toHaveLength(41);
    expect(TEMPLATES.filter((t) => t.tier === 'classic')).toHaveLength(10);

    const ids = new Set(TEMPLATES.map((t) => t.id));
    expect(ids.size).toBe(51);

    for (const requiredId of [
      'editorial-classic',
      'executive-slate',
      'technical-folio',
      'minimal-letterpress',
      'premium-maritime-arch',
      'premium-aurelia-split',
      'premium-baxter-rail',
      'premium-noir-bento',
      'premium-facet-rings',
      'premium-coral-capsule',
      'premium-obsidian-gilt',
      'premium-vermilion-avant',
      'premium-botanical-atelier',
      'premium-sapphire-executive',
    ]) {
      expect(getTemplateById(requiredId).id).toBe(requiredId);
    }
  });

  it('exports real PDF buffers starting with %PDF- magic bytes for CV and Cover Letter', async () => {
    const cvPdf = await renderCvWithPdfLib(sampleCv);
    expect(cvPdf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(cvPdf.length).toBeGreaterThan(1000);

    const clPdf = await renderCoverLetterWithPdfLib(
      sampleCoverLetter,
      sampleCv.designConfig,
    );
    expect(clPdf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(clPdf.length).toBeGreaterThan(800);
  });

  it('exports valid DOCX zip archives containing word/document.xml for CV and Cover Letter', async () => {
    const cvDocx = await exportCvToDocx(sampleCv);
    expect(cvDocx.subarray(0, 2).toString('ascii')).toBe('PK');

    const cvZip = await JSZip.loadAsync(cvDocx);
    const cvXmlEntry = cvZip.file('word/document.xml');
    expect(cvXmlEntry).not.toBeNull();
    const cvXml = await cvXmlEntry!.async('string');
    expect(cvXml).toContain('Helvetia Cloud Systems');

    const clDocx = await exportCoverLetterToDocx(
      sampleCoverLetter,
      sampleCv.designConfig,
    );
    expect(clDocx.subarray(0, 2).toString('ascii')).toBe('PK');

    const clZip = await JSZip.loadAsync(clDocx);
    const clXmlEntry = clZip.file('word/document.xml');
    expect(clXmlEntry).not.toBeNull();
    const clXml = await clXmlEntry!.async('string');
    expect(clXml).toContain('Alpine Editorial Tech');
    expect(clXml).toContain('Re: Staff Design Engineer');
  });

  it('exports clean ATS-readable plain text for CV and Cover Letter', () => {
    const cvTxt = exportCvToTxt(sampleCv);
    expect(cvTxt).toContain('ELENA VANCE');
    expect(cvTxt).toContain('WORK EXPERIENCE');
    expect(cvTxt).toContain('Helvetia Cloud Systems');

    const clTxt = exportCoverLetterToTxt(sampleCoverLetter);
    expect(clTxt).toContain('Dear Hiring Team,');
    expect(clTxt).toContain('Helvetia Cloud Systems');
  });

  it('localizes CV and Cover Letter exports (DE/FR/ES/NL) and renders extended editorial sections across DOCX, PDF-lib, and TXT', async () => {
    const germanDesign = applyTemplateToDesign('editorial-classic');
    germanDesign.documentLocale = 'de';
    germanDesign.hiddenSections = ['interests'];

    const localizedCv: CVDocument = {
      ...sampleCv,
      designConfig: germanDesign,
      profileSnapshot: {
        ...SAMPLE_DEMO_PROFILE,
        personalDetails: {
          ...SAMPLE_DEMO_PROFILE.personalDetails,
          fullName: 'Jürgen Müller-Weiß',
        },
        keyAchievements: [
          {
            id: 'ka-1',
            title: 'Plattform-Migration',
            metric: '44% weniger Fehler',
            description: 'Erfolgreiche Einführung über 14 Teams.',
            icon: 'trophy',
            sourceRefs: [],
          },
        ],
        strengths: [
          {
            id: 'st-1',
            title: 'Barrierefreiheit',
            description: 'WCAG 2.1 AA Expertise für Enterprise-Systeme.',
            icon: 'shield',
            sourceRefs: [],
          },
        ],
        myTime: [
          { id: 'mt-1', label: 'Architektur', percentage: 60, color: '#1B4332' },
          { id: 'mt-2', label: 'Mentoring', percentage: 40, color: '#2D6A4F' },
        ],
        lifePhilosophy: {
          quote: 'Qualität entsteht durch Klarheit.',
          author: 'Jürgen Müller-Weiß',
        },
        interests: [{ id: 'int-1', label: 'Typografie' }],
      },
    };

    const deTxt = exportCvToTxt(localizedCv);
    expect(deTxt).toContain('BERUFSERFAHRUNG');
    expect(deTxt).toContain('Heute');
    expect(deTxt).toContain('Verhandlungssicher');
    expect(deTxt).toContain('WICHTIGSTE ERFOLGE');
    expect(deTxt).toContain('Plattform-Migration');
    expect(deTxt).toContain('STÄRKEN');
    expect(deTxt).toContain('ZEITVERTEILUNG');
    expect(deTxt).toContain('Architektur — 60%');
    expect(deTxt).toContain('ARBEITSPHILOSOPHIE');
    expect(deTxt).toContain('Qualität entsteht durch Klarheit.');
    expect(deTxt).not.toContain('INTERESSEN');
    expect(deTxt).not.toContain('Typografie');

    const deDocx = await exportCvToDocx(localizedCv);
    const deXml = await (await JSZip.loadAsync(deDocx)).file('word/document.xml')!.async('string');
    expect(deXml).toContain('BERUFSERFAHRUNG');
    expect(deXml).toContain('Architektur — 60%');
    expect(deXml).toContain('Plattform-Migration');

    const dePdf = await renderCvWithPdfLib(localizedCv);
    expect(dePdf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
    expect(dePdf.length).toBeGreaterThan(2000);

    // NFD decomposed accents normalize cleanly to NFC WinAnsi
    expect(sanitizePdfAscii('Cafe\u0301 Mu\u0308nchen')).toBe('Café München');

    // French cover letter localization with ISO dateLine + default salutation/signOff override + Objet :
    const frenchLetter: CoverLetter = {
      ...sampleCoverLetter,
      content: {
        ...sampleCoverLetter.content,
        documentLocale: 'fr',
        dateLine: '2026-12-07',
        recipientTitle: 'Hiring Team',
        salutation: 'Dear Hiring Team,',
        signOff: 'Sincerely,',
      },
    };

    const frTxt = exportCoverLetterToTxt(frenchLetter);
    expect(frTxt).toContain('7 décembre 2026');
    expect(frTxt).toContain('Objet : Staff Design Engineer');
    expect(frTxt).toContain('Madame, Monsieur,');
    expect(frTxt).toContain('Cordialement,');

    const frDocx = await exportCoverLetterToDocx(frenchLetter, germanDesign);
    const frXml = await (await JSZip.loadAsync(frDocx)).file('word/document.xml')!.async('string');
    expect(frXml).toContain('Objet : Staff Design Engineer');
    expect(frXml).toContain('Madame, Monsieur,');
    expect(frXml).toContain('Cordialement,');

    const frPdf = await renderCoverLetterWithPdfLib(frenchLetter, germanDesign);
    expect(frPdf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
  });

  it('validates loopback print origins and prioritizes localhost/request origins without SSRF', () => {
    expect(isLoopbackOrigin('http://localhost:3000/editor/1')).toBe('http://localhost:3000');
    expect(isLoopbackOrigin('http://127.0.0.1:3000')).toBe('http://127.0.0.1:3000');
    expect(isLoopbackOrigin('http://[::1]:3000/print/cv/1')).toBe('http://[::1]:3000');
    expect(isLoopbackOrigin('https://evil.example.com')).toBeNull();
    expect(isLoopbackOrigin('http://169.254.169.254/latest/meta-data')).toBeNull();
    expect(isLoopbackOrigin('javascript:alert(1)')).toBeNull();
    expect(isLoopbackOrigin('not-a-url')).toBeNull();

    const prevInternal = process.env.INTERNAL_APP_URL;
    const prevPort = process.env.PORT;
    try {
      process.env.INTERNAL_APP_URL = 'http://localhost:4100/';
      process.env.PORT = '3000';
      const candidates = buildPrintOriginCandidates({
        baseUrls: ['http://[::1]:3000/print', 'http://localhost:4100'],
      });
      expect(candidates[0]).toBe('http://localhost:4100');
      expect(candidates).toContain('http://[::1]:3000');
      expect(candidates).toContain('http://localhost:3000');
      expect(candidates).toContain('http://127.0.0.1:3000');
      expect(new Set(candidates).size).toBe(candidates.length);
    } finally {
      if (prevInternal === undefined) delete process.env.INTERNAL_APP_URL;
      else process.env.INTERNAL_APP_URL = prevInternal;
      if (prevPort === undefined) delete process.env.PORT;
      else process.env.PORT = prevPort;
    }

    const req = new Request('http://127.0.0.1:3001/api/cvs/cv-1/export?format=pdf', {
      headers: {
        origin: 'https://attacker.example.com',
        referer: 'http://localhost:3000/editor/cv-1',
        'x-forwarded-host': '169.254.169.254',
      },
    });
    const origins = resolveInternalPrintOrigins(req);
    expect(origins[0]).toBe('http://localhost:3000');
    expect(origins.some((o) => o.includes('attacker.example.com'))).toBe(false);
    expect(origins.some((o) => o.includes('169.254.169.254'))).toBe(false);
  });

  it('includes Chrome, Edge, Brave, Arc, and Chromium macOS browser candidates', () => {
    const candidates = getBrowserCandidates();
    expect(candidates).toContain('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');
    expect(candidates).toContain('/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge');
    expect(candidates).toContain('/Applications/Brave Browser.app/Contents/MacOS/Brave Browser');
    expect(candidates).toContain('/Applications/Arc.app/Contents/MacOS/Arc');
    expect(candidates).toContain('/Applications/Chromium.app/Contents/MacOS/Chromium');
  });

  it('resolves desktop ATELIER_DATA_DIR override for avatar uploads and defaults to ./data/uploads', () => {
    const prevDataDir = process.env.ATELIER_DATA_DIR;
    try {
      process.env.ATELIER_DATA_DIR = path.resolve('/tmp/atelier-desktop-data');
      expect(getUploadsRoot()).toBe(path.resolve('/tmp/atelier-desktop-data', 'uploads'));

      delete process.env.ATELIER_DATA_DIR;
      expect(getUploadsRoot()).toBe(path.resolve(process.cwd(), 'data', 'uploads'));
    } finally {
      if (prevDataDir === undefined) delete process.env.ATELIER_DATA_DIR;
      else process.env.ATELIER_DATA_DIR = prevDataDir;
    }
  });

  it('delegates printPathWithPlaywright to the Electron PDF hook using loopback origins only', async () => {
    const globalObj = globalThis as {
      __atelierElectronPrintPdf?: (input: {
        printPath: string;
        origins: string[];
        widthMm: number;
        heightMm: number;
      }) => Promise<Buffer>;
    };
    const prevHook = globalObj.__atelierElectronPrintPdf;
    let capturedOrigins: string[] = [];
    globalObj.__atelierElectronPrintPdf = async (input) => {
      capturedOrigins = input.origins;
      return Buffer.from('%PDF-1.4-electron');
    };
    try {
      const pdf = await printPathWithPlaywright({
        printPath: '/print/cv/cv-1?token=abc',
        origins: ['https://evil.example.com', 'http://127.0.0.1:3000', 'http://localhost:3000'],
        widthMm: 210,
        heightMm: 297,
      });
      expect(pdf.toString('utf8')).toBe('%PDF-1.4-electron');
      expect(capturedOrigins).toEqual(['http://127.0.0.1:3000', 'http://localhost:3000']);
    } finally {
      if (prevHook === undefined) delete globalObj.__atelierElectronPrintPdf;
      else globalObj.__atelierElectronPrintPdf = prevHook;
    }
  });
});
