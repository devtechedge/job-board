import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { PAGE_CACHE_CONTROL, pageCacheControl } from "./http-cache.mjs";

const PRIVATE = ["/admin", "/api"];

const base = {
  method: "GET",
  pathname: "/",
  status: 200,
  contentType: "text/html; charset=utf-8",
  cacheControl: "public, must-revalidate, max-age=0",
  hasSetCookie: false,
  privatePrefixes: PRIVATE,
};

describe("pageCacheControl", () => {
  it("marks a default public HTML response cacheable", () => {
    assert.equal(pageCacheControl(base), PAGE_CACHE_CONTROL);
    assert.equal(pageCacheControl({ ...base, cacheControl: null }), PAGE_CACHE_CONTROL);
    assert.equal(pageCacheControl({ ...base, cacheControl: "public, max-age=0, must-revalidate" }), PAGE_CACHE_CONTROL);
  });

  it("leaves non-GET methods alone", () => {
    assert.equal(pageCacheControl({ ...base, method: "POST" }), null);
    assert.equal(pageCacheControl({ ...base, method: "DELETE" }), null);
  });

  it("leaves non-200 and non-HTML responses alone", () => {
    assert.equal(pageCacheControl({ ...base, status: 404 }), null);
    assert.equal(pageCacheControl({ ...base, status: 500 }), null);
    assert.equal(pageCacheControl({ ...base, contentType: "application/json" }), null);
    assert.equal(pageCacheControl({ ...base, contentType: "application/xml" }), null);
  });

  it("never caches private routes or cookie-setting responses", () => {
    for (const pathname of ["/admin", "/admin/anything", "/api/jobs", "/api/health", "/api/cron/crawl", "/api/desk"]) {
      assert.equal(pageCacheControl({ ...base, pathname }), null, pathname);
    }
    assert.equal(pageCacheControl({ ...base, hasSetCookie: true }), null);
  });

  it("respects a response that already sets its own caching policy", () => {
    assert.equal(pageCacheControl({ ...base, cacheControl: "private, no-store" }), null);
    assert.equal(pageCacheControl({ ...base, cacheControl: "no-cache" }), null);
    assert.equal(pageCacheControl({ ...base, cacheControl: "public, max-age=3600" }), null);
    assert.equal(pageCacheControl({ ...base, cacheControl: "public, max-age=0, s-maxage=60" }), null);
  });
});
