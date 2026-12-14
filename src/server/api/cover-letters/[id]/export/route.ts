import { coverLettersRepo, cvsRepo } from '@/lib/db/repositories';
import {
  exportCoverLetterToDocx,
  exportCoverLetterToPdf,
  exportCoverLetterToTxt,
} from '@/lib/export';
import {
  enforceRateLimit,
  jsonError,
  resolveInternalPrintOrigins,
  sanitizeDownloadFilename,
  withAuth,
} from '@/server/route-helpers';

async function handleCoverLetterExport(req: Request, id: string, formatOverride?: string) {
  return withAuth(async (user) => {
    const limited = enforceRateLimit(`export:cover-letter:${user.id}`, {
      windowMs: 60_000,
      maxRequests: 20,
    });
    if (limited) return limited;

    const letter = coverLettersRepo.getById(id, user.id);
    if (!letter) return jsonError('Cover letter not found.', 'NOT_FOUND', 404);

    const linkedCv = letter.cvId ? cvsRepo.getById(letter.cvId, user.id) : null;
    const design = linkedCv?.designConfig;

    const url = new URL(req.url);
    const format = (formatOverride || url.searchParams.get('format') || 'pdf').toLowerCase();
    const baseName = letter.title || `${letter.companyName}-cover-letter`;

    if (format === 'txt') {
      const txt = exportCoverLetterToTxt(letter, design);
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
      const buffer = await exportCoverLetterToDocx(letter, design);
      return new Response(new Uint8Array(buffer), {
        status: 200,
        headers: {
          'Content-Type':
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'Content-Disposition': `attachment; filename="${sanitizeDownloadFilename(baseName, 'docx')}"`,
          'Content-Length': String(buffer.length),
          'Cache-Control': 'private, no-store',
        },
      });
    }

    if (format === 'pdf') {
      const { buffer, engine } = await exportCoverLetterToPdf({
        coverLetter: letter,
        design,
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

    return jsonError('Unsupported export format. Use pdf, docx, or txt.', 'INVALID_FORMAT', 400);
  });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  let format: string | undefined;
  try {
    const body = (await req.json()) as { format?: string };
    format = body.format;
  } catch {
    // Allow query param fallback
  }
  return handleCoverLetterExport(req, id, format);
}
