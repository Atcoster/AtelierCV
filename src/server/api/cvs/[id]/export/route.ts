import { z } from 'zod';
import { AppLocaleSchema } from '@/lib/i18n/locales';
import { cvsRepo } from '@/lib/db/repositories';
import {
  exportCvToDocxWithMeta,
  exportCvToHtml,
  exportCvToPdf,
  exportCvToTxt,
  resolvePaperOverride,
  type DocxExportMode,
} from '@/lib/export';
import {
  enforceRateLimit,
  jsonError,
  resolveInternalPrintOrigins,
  sanitizeDownloadFilename,
  withAuth,
} from '@/server/route-helpers';

const DocxModeSchema = z.enum(['exact', 'visual', 'ats']);

async function handleExport(
  req: Request,
  id: string,
  formatOverride?: string,
  paperOverride?: string,
  localeOverride?: string,
  docxModeOverride?: string,
) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`export:cv:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 20,
    });
    if (limited) return limited;

    const cv = cvsRepo.getById(id, user.id);
    if (!cv) return jsonError('CV not found.', 'NOT_FOUND', 404);

    const url = new URL(req.url);
    const format = (formatOverride || url.searchParams.get('format') || 'pdf').toLowerCase();
    const resolvedPaper = resolvePaperOverride(paperOverride || url.searchParams.get('paper') || '');
    const localeCandidate = localeOverride || url.searchParams.get('locale') || '';
    const parsedLocale = AppLocaleSchema.safeParse(localeCandidate.toLowerCase());

    const baseCv = parsedLocale.success
      ? {
          ...cv,
          designConfig: {
            ...cv.designConfig,
            documentLocale: parsedLocale.data,
          },
        }
      : cv;

    const effectiveCv = resolvedPaper
      ? {
          ...baseCv,
          designConfig: {
            ...baseCv.designConfig,
            paperSize: resolvedPaper,
          },
        }
      : baseCv;

    const baseName = cv.profileSnapshot.personalDetails.fullName || cv.title;

    if (format === 'json') {
      const jsonString = JSON.stringify(effectiveCv, null, 2);
      return new Response(jsonString, {
        status: 200,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': `attachment; filename="${sanitizeDownloadFilename(baseName, 'json')}"`,
          'Cache-Control': 'private, no-store',
        },
      });
    }

    if (format === 'txt') {
      const txt = exportCvToTxt(effectiveCv);
      return new Response(txt, {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Content-Disposition': `attachment; filename="${sanitizeDownloadFilename(baseName, 'txt')}"`,
          'Cache-Control': 'private, no-store',
        },
      });
    }

    if (format === 'docx') {
      const modeCandidate = docxModeOverride || url.searchParams.get('docxMode') || '';
      const parsedDocxMode = DocxModeSchema.safeParse(modeCandidate.toLowerCase());
      const docxMode: DocxExportMode = parsedDocxMode.success
        ? parsedDocxMode.data
        : effectiveCv.designConfig.atsFriendlyMode
          ? 'ats'
          : 'exact';
      const { buffer, engine } = await exportCvToDocxWithMeta(effectiveCv, {
        mode: docxMode,
        userId: user.id,
        baseUrls: resolveInternalPrintOrigins(req),
      });
      return new Response(new Uint8Array(buffer), {
        status: 200,
        headers: {
          'Content-Type':
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'Content-Disposition': `attachment; filename="${sanitizeDownloadFilename(baseName, 'docx')}"`,
          'Content-Length': String(buffer.length),
          'X-Export-Engine': engine,
          'Cache-Control': 'private, no-store',
        },
      });
    }

    if (format === 'html') {
      const html = exportCvToHtml(effectiveCv);
      return new Response(html, {
        status: 200,
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
          'Content-Disposition': `attachment; filename="${sanitizeDownloadFilename(baseName, 'html')}"`,
          'Cache-Control': 'private, no-store',
          'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:;",
        },
      });
    }

    if (format === 'pdf') {
      const { buffer, engine } = await exportCvToPdf({
        cv: effectiveCv,
        baseUrls: resolveInternalPrintOrigins(req),
      });
      return new Response(new Uint8Array(buffer), {
        status: 200,
        headers: {
          'Content-Type': 'application/pdf',
          'Content-Disposition': `attachment; filename="${sanitizeDownloadFilename(baseName, 'pdf')}"`,
          'Content-Length': String(buffer.length),
          'X-Export-Engine': engine,
          'Cache-Control': 'private, no-store',
        },
      });
    }

    return jsonError('Unsupported export format. Use pdf, docx, html, txt, or json.', 'INVALID_FORMAT', 400);
  });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  let format: string | undefined;
  let paper: string | undefined;
  let locale: string | undefined;
  let docxMode: string | undefined;
  try {
    const body = (await req.json()) as {
      format?: string;
      paper?: string;
      locale?: string;
      docxMode?: string;
    };
    format = body.format;
    paper = body.paper;
    locale = body.locale;
    docxMode = body.docxMode;
  } catch {
    // Allow empty POST body with query params
  }
  return handleExport(req, id, format, paper, locale, docxMode);
}
