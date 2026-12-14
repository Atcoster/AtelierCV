import { EventEmitter } from 'node:events';
import http from 'node:http';
import https from 'node:https';
import { PassThrough } from 'node:stream';
import { vi } from 'vite-plus/test';

export interface MockHttpResponseSpec {
  status: number;
  headers?: Record<string, string>;
  body?: string;
}

/**
 * Intercepts `http.request` and `https.request` in Vitest for testing IP-pinned
 * `fetchExternalSafe` flows without performing live external network calls.
 */
export function mockPinnedHttp(
  responder: (url: string) => MockHttpResponseSpec | Promise<MockHttpResponseSpec>,
) {
  const calls: string[] = [];

  const handleRequest = (
    urlOrOpts: string | URL | http.RequestOptions,
    optionsOrCb?: http.RequestOptions | ((res: http.IncomingMessage) => void),
    maybeCb?: (res: http.IncomingMessage) => void,
  ) => {
    const cb = typeof optionsOrCb === 'function' ? optionsOrCb : maybeCb;
    const urlStr = urlOrOpts instanceof URL ? urlOrOpts.toString() : String(urlOrOpts);
    calls.push(urlStr);

    const req = new EventEmitter() as http.ClientRequest;
    req.end = (() => {
      Promise.resolve(responder(urlStr))
        .then((spec) => {
          const stream = new PassThrough() as PassThrough & {
            statusCode: number;
            headers: http.IncomingHttpHeaders;
          };
          stream.statusCode = spec.status;
          stream.headers = Object.fromEntries(
            Object.entries(spec.headers ?? {}).map(([k, v]) => [k.toLowerCase(), v]),
          );
          cb?.(stream as unknown as http.IncomingMessage);
          if (spec.body) {
            stream.write(Buffer.from(spec.body, 'utf8'));
          }
          stream.end();
        })
        .catch((err) => {
          req.emit('error', err);
        });
      return req;
    }) as typeof req.end;

    return req;
  };

  const httpsSpy = vi
    .spyOn(https, 'request')
    .mockImplementation(handleRequest as unknown as typeof https.request);
  const httpSpy = vi
    .spyOn(http, 'request')
    .mockImplementation(handleRequest as unknown as typeof http.request);

  return { calls, httpsSpy, httpSpy };
}
