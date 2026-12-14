export { SsrfBlockedError } from './ssrf/errors';
export { isPrivateOrReservedIp } from './ssrf/ip-check';
export { assertSafeExternalUrl } from './ssrf/url-guard';
export {
  fetchExternalSafe,
  type SafeExternalFetchOptions,
  type SafeExternalFetchResponse,
} from './ssrf/safe-fetch';
