/**
 * Checks for the dashboard's own API. They run in proxy.ts before any route handler.
 * Kept free of Next.js imports so they can be unit-tested.
 */

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/** Compares two strings in time that doesn't depend on where they differ. */
export function safeEqual(a: string, b: string): boolean {
  const x = new TextEncoder().encode(a);
  const y = new TextEncoder().encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return diff === 0;
}

/** Decodes an HTTP Basic `Authorization` header (UTF-8). Returns null when malformed. */
export function parseBasicAuth(header: string | null): { user: string; password: string } | null {
  if (!header?.startsWith('Basic ')) return null;
  try {
    const bytes = Uint8Array.from(atob(header.slice(6).trim()), char => char.charCodeAt(0));
    const decoded = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    const split = decoded.indexOf(':');
    if (split < 0) return null;
    return { user: decoded.slice(0, split), password: decoded.slice(split + 1) };
  } catch {
    return null;
  }
}

export function credentialsMatch(header: string | null, user: string, password: string): boolean {
  const given = parseBasicAuth(header);
  if (!given) return false;
  // Evaluate both comparisons so the response time doesn't reveal which one failed.
  const userOk = safeEqual(given.user, user);
  const passwordOk = safeEqual(given.password, password);
  return userOk && passwordOk;
}

/**
 * Browsers attach saved Basic-auth credentials to requests from any site, so a page elsewhere
 * could otherwise make the dashboard create or publish domains. A write is refused when the
 * browser says it came from another site, when its Origin isn't this host, or when it isn't
 * JSON (a JSON request from another origin needs a CORS preflight, which this app never grants).
 */
export function crossSiteWriteReason(input: {
  method: string;
  host: string | null;
  /** X-Forwarded-Host from a reverse proxy in front of the app, if any. */
  forwardedHost?: string | null;
  origin: string | null;
  secFetchSite: string | null;
  contentType: string | null;
}): string | null {
  if (SAFE_METHODS.has(input.method.toUpperCase())) return null;
  const site = input.secFetchSite?.toLowerCase();
  if (site && site !== 'same-origin' && site !== 'none') return 'Cross-site request refused.';
  // Browsers without Sec-Fetch-Site: compare Origin with the host the request was sent to.
  if (!site && input.origin) {
    let originHost: string;
    try {
      originHost = new URL(input.origin).host.toLowerCase();
    } catch {
      return 'Cross-site request refused.';
    }
    const hosts = [input.host, ...(input.forwardedHost?.split(',') ?? [])]
      .map(value => value?.trim().toLowerCase())
      .filter(Boolean);
    if (!hosts.includes(originHost)) return 'Cross-site request refused.';
  }
  const type = input.contentType?.split(';')[0]?.trim().toLowerCase();
  if (type !== 'application/json') return 'Send JSON with Content-Type: application/json.';
  return null;
}
