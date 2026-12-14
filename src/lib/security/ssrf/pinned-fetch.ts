import http from 'node:http';
import https from 'node:https';
import type net from 'node:net';
import { SsrfBlockedError } from './errors';
import { isPrivateOrReservedIp } from './ip-check';
import type { PinnedExternalTarget } from './url-guard';

export interface PinnedRawResponse {
  status: number;
  headers: Headers;
  body: Buffer;
}

function toWebHeaders(raw: http.IncomingHttpHeaders): Headers {
  const headers = new Headers();
  for (const [key, val] of Object.entries(raw)) {
    if (val === undefined) continue;
    if (Array.isArray(val)) {
      for (const item of val) headers.append(key, item);
    } else {
      headers.set(key, val);
    }
  }
  return headers;
}

/**
 * Executes an HTTP(S) GET request pinned to the already-validated public IP address
 * via a custom socket `lookup` function, closing the DNS-rebinding TOCTOU window.
 */
export function requestWithPinnedIp(
  target: PinnedExternalTarget,
  options: {
    headers?: Record<string, string>;
    signal: AbortSignal;
    maxBytes: number;
  },
): Promise<PinnedRawResponse> {
  if (isPrivateOrReservedIp(target.address)) {
    return Promise.reject(
      new SsrfBlockedError(`Blocked private or reserved IP address: ${target.address}`),
    );
  }

  const transport = target.url.protocol === 'https:' ? https : http;
  const pinnedLookup: net.LookupFunction = (_hostname, lookupOpts, cb) => {
    const callback = typeof lookupOpts === 'function' ? lookupOpts : cb;
    const wantsAll = typeof lookupOpts === 'object' && lookupOpts !== null && lookupOpts.all;
    if (wantsAll) {
      (callback as (err: NodeJS.ErrnoException | null, addresses: Array<{ address: string; family: number }>) => void)(
        null,
        [{ address: target.address, family: target.family }],
      );
      return;
    }
    (callback as (err: NodeJS.ErrnoException | null, address: string, family: number) => void)(
      null,
      target.address,
      target.family,
    );
  };

  return new Promise((resolve, reject) => {
    let settled = false;
    const fail = (err: Error) => {
      if (settled) return;
      settled = true;
      reject(err);
    };

    const req = transport.request(
      target.url,
      {
        method: 'GET',
        headers: options.headers,
        signal: options.signal,
        lookup: pinnedLookup,
        ...(target.url.protocol === 'https:' ? { servername: target.url.hostname } : {}),
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const headers = toWebHeaders(res.headers);
        const declaredLen = headers.get('content-length');
        if (declaredLen !== null) {
          const parsedLen = Number(declaredLen);
          if (Number.isFinite(parsedLen) && parsedLen > options.maxBytes) {
            res.destroy();
            fail(
              new SsrfBlockedError(
                `External response size (${parsedLen} bytes) exceeds the ${options.maxBytes}-byte limit.`,
              ),
            );
            return;
          }
        }

        if (status >= 300 && status < 400) {
          res.resume();
          settled = true;
          resolve({ status, headers, body: Buffer.alloc(0) });
          return;
        }

        const chunks: Buffer[] = [];
        let total = 0;
        res.on('data', (chunk: Buffer | Uint8Array) => {
          if (settled) return;
          const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
          total += buf.byteLength;
          if (total > options.maxBytes) {
            res.destroy();
            fail(
              new SsrfBlockedError(
                `External response stream exceeded the ${options.maxBytes}-byte limit.`,
              ),
            );
            return;
          }
          chunks.push(buf);
        });
        res.on('end', () => {
          if (settled) return;
          settled = true;
          resolve({ status, headers, body: Buffer.concat(chunks, total) });
        });
        res.on('error', (err) => fail(err));
      },
    );

    req.on('error', (err) => fail(err));
    req.end();
  });
}
