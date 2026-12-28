// @ts-check
/**
 * Cache-Control policy for public HTML pages.
 *
 * Vercel's CDN only caches a Function response when it carries `s-maxage`
 * (vercel.com/docs/caching/cdn-cache). Jobrow has no per-user server rendering
 * (the watchlist lives in localStorage), so every public page is identical for
 * all visitors and can be held at the edge - repeat views, crawlers and link
 * unfurls then do not invoke the function or wake the Neon database at all.
 */

/** Fresh at the CDN for 15 minutes, then stale for a day while it refreshes. */
export const PAGE_CACHE_CONTROL =
  "public, max-age=0, s-maxage=900, stale-while-revalidate=86400";

/**
 * Default Vercel/Framework value for responses that opt out of caching.
 * Vercel documents `public, max-age=0, must-revalidate`; TanStack Start emits
 * the same directives in a different order (`public, must-revalidate, max-age=0`).
 * @param {string} value
 */
function isDefaultUncached(value) {
  if (!value) return true;
  if (value.includes("s-maxage")) return false;
  return value.includes("must-revalidate") && /(?:^|,)\s*max-age=0\b/.test(value);
}

/**
 * Decide whether a response may be marked cacheable at the CDN.
 *
 * @param {object} input
 * @param {string} input.method
 * @param {string} input.pathname
 * @param {number} input.status
 * @param {string | null | undefined} input.contentType
 * @param {string | null | undefined} [input.cacheControl]
 * @param {boolean} [input.hasSetCookie]
 * @param {readonly string[]} input.privatePrefixes
 * @param {string} [input.header]
 * @returns {string | null} Cache-Control to set, or null to leave the response as-is
 */
export function pageCacheControl({
  method,
  pathname,
  status,
  contentType,
  cacheControl,
  hasSetCookie = false,
  privatePrefixes,
  header = PAGE_CACHE_CONTROL,
}) {
  if (method !== "GET" && method !== "HEAD") return null;
  if (status !== 200) return null;
  if (!String(contentType ?? "").toLowerCase().includes("text/html")) return null;
  if (hasSetCookie) return null;
  for (const prefix of privatePrefixes) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) return null;
  }
  if (!isDefaultUncached(String(cacheControl ?? "").trim().toLowerCase())) return null;
  return header;
}
