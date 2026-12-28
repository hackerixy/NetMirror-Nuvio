"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { getStreams, buildApiUrl } = require("../providers/netmirror.js");

test("builds current movie embed endpoint URL", () => {
  assert.equal(
    buildApiUrl("550", "movie"),
    "https://net27.cc/api/embed-tmdb/550"
  );
});

test("builds current TV endpoint with se and ep parameters", () => {
  const url = new URL(buildApiUrl("1399", "tv", 2, 3));
  assert.equal(url.pathname, "/api/embed-tmdb/1399");
  assert.equal(url.searchParams.get("type"), "tv");
  assert.equal(url.searchParams.get("se"), "2");
  assert.equal(url.searchParams.get("ep"), "3");
  assert.equal(url.searchParams.has("s"), false);
  assert.equal(url.searchParams.has("e"), false);
});

test("rejects invalid identifiers and incomplete TV episode coordinates", () => {
  assert.throws(() => buildApiUrl("tt0133093", "movie"), /numeric TMDB ID/);
  assert.throws(() => buildApiUrl("1399", "tv", undefined, 3), /positive season and episode/);
});

test("maps direct streams, headers and captions from the embed response", async () => {
  const originalFetch = globalThis.fetch;
  let requestedUrl;
  let requestedOptions;
  globalThis.fetch = async (url, options) => {
    requestedUrl = String(url);
    requestedOptions = options;
    return {
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        streams: [
          { url: "https://cdn.example/video.mp4", resolution: 1080 },
          { url: "javascript:alert(1)", resolution: 720 }
        ],
        captions: [{ url: "https://cdn.example/en.vtt", lang: "English" }]
      })
    };
  };
  try {
    const streams = await getStreams("550", "movie");
    assert.equal(new URL(requestedUrl).pathname, "/api/embed-tmdb/550");
    assert.match(requestedOptions.headers.Referer, /^https:\/\/net27\.cc\//);
    assert.equal(streams.length, 1);
    assert.equal(streams[0].title, "NetMirror 1080p");
    assert.equal(streams[0].headers.Referer, "https://videodownloader.site/");
    assert.equal(streams[0].subtitles[0].language, "English");
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("returns empty list when upstream returns a non-success status", async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => ({ ok: false, status: 403 });
  try {
    assert.deepEqual(await getStreams("550", "movie"), []);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
