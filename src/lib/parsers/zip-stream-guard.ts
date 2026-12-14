import JSZip from 'jszip';

/**
 * Streams a JSZip entry and aborts immediately if uncompressed bytes exceed `maxBytes`,
 * preventing ZIP-bomb memory exhaustion prior to checking entry size.
 */
export function readZipEntryWithLimit(
  entry: JSZip.JSZipObject,
  maxBytes: number,
  errorMessage: string,
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const stream = entry.nodeStream();
    const chunks: Buffer[] = [];
    let total = 0;
    let settled = false;

    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      if ('destroy' in stream && typeof stream.destroy === 'function') {
        stream.destroy();
      }
      reject(err);
    };

    stream.on('data', (chunk: Buffer | Uint8Array) => {
      if (settled) return;
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.byteLength;
      if (total > maxBytes) {
        fail(new Error(errorMessage));
        return;
      }
      chunks.push(buf);
    });

    stream.on('end', () => {
      if (settled) return;
      settled = true;
      resolve(Buffer.concat(chunks, total));
    });

    stream.on('error', (err: unknown) => {
      fail(err instanceof Error ? err : new Error(errorMessage));
    });
  });
}

/**
 * Pre-validates a ZIP-backed document (e.g. `.docx`) entry count and cumulative
 * uncompressed size via bounded streaming before handing the buffer to downstream parsers.
 */
export async function assertSafeZipArchiveSize(
  buffer: Buffer,
  maxEntries = 300,
  maxUncompressedBytes = 20 * 1024 * 1024,
): Promise<void> {
  const zip = await JSZip.loadAsync(buffer);
  const entries = Object.values(zip.files);
  if (entries.length > maxEntries) {
    throw new Error(`Archive exceeds the maximum of ${maxEntries} entries.`);
  }

  let remaining = maxUncompressedBytes;
  for (const entry of entries) {
    if (entry.dir) continue;
    const content = await readZipEntryWithLimit(
      entry,
      remaining,
      'Archive uncompressed content exceeds the 20 MB safety limit.',
    );
    remaining -= content.byteLength;
  }
}
