const MAX_PDF_TEMPLATE_BYTES = 10 * 1024 * 1024;

/** Returns true when a dropped/picked File is a PDF template reference. */
export function isPdfTemplateFile(file: Pick<File, 'type' | 'name'>): boolean {
  return (
    file.type === 'application/pdf' ||
    file.name.trim().toLowerCase().endsWith('.pdf')
  );
}

/**
 * Renders Page 1 of a PDF reference template to an offscreen HTMLCanvasElement
 * cleanly in-browser using pdfjs-dist so zero PDF bytes are sent to paid APIs.
 */
export async function rasterizePdfFirstPageToCanvas(
  file: File,
  maxDim = 1024,
): Promise<HTMLCanvasElement> {
  if (!isPdfTemplateFile(file)) {
    throw new Error('UNSUPPORTED_PDF_TYPE');
  }
  if (file.size <= 0 || file.size > MAX_PDF_TEMPLATE_BYTES) {
    throw new Error('PDF_TOO_LARGE');
  }

  const pdfjs = await import('pdfjs-dist');
  const workerMod = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
  if (pdfjs.GlobalWorkerOptions) {
    pdfjs.GlobalWorkerOptions.workerSrc = workerMod.default;
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({ data: bytes });
  const pdfDoc = await loadingTask.promise;

  try {
    const page = await pdfDoc.getPage(1);
    const baseViewport = page.getViewport({ scale: 1 });
    const scale = Math.max(
      1,
      Math.min(2.5, maxDim / Math.max(baseViewport.width || 1, baseViewport.height || 1)),
    );
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(viewport.width));
    canvas.height = Math.max(1, Math.round(viewport.height));
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('CANVAS_UNAVAILABLE');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({
      canvas,
      canvasContext: ctx,
      viewport,
    }).promise;

    return canvas;
  } finally {
    await loadingTask.destroy().catch(() => undefined);
  }
}
