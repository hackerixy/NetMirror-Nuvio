"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const { parseContentId, toAddonResponse, manifest } = require("../server.js");

test("manifest exposes native Nuvio stream resources for movies and TV", () => {
  assert.deepEqual(manifest.resources, [{ name: "stream", types: ["movie", "tv"] }]);
});

test("parses movie TMDB IDs with and without prefix", () => {
  assert.deepEqual(parseContentId("movie", "tmdb:550"), {
    tmdbId: "550", season: undefined, episode: undefined
  });
  assert.equal(parseContentId("movie", "550").tmdbId, "550");
});

test("parses Nuvio TV episode IDs in colon and slash forms", () => {
  const expected = { tmdbId: "1399", season: 2, episode: 3 };
  assert.deepEqual(parseContentId("tv", "tmdb:1399:2:3"), expected);
  assert.deepEqual(parseContentId("tv", "1399:2:3"), expected);
  assert.deepEqual(parseContentId("tv", "tmdb/1399/2/3"), expected);
  assert.deepEqual(parseContentId("tv", "1399/2/3"), expected);
  assert.deepEqual(parseContentId("tv", "tmdb%3A1399%3A2%3A3"), expected);
});

test("rejects TV IDs without season and episode", () => {
  assert.throws(() => parseContentId("tv", "1399"), /season and episode/);
  assert.throws(() => parseContentId("tv", "tmdb:1399:0:3"), /season and episode/);
  assert.throws(() => parseContentId("tv", "tmdb:1399:2:3:extra"), /season and episode/);
});

test("normalizes provider streams to native addon response format", () => {
  const result = toAddonResponse([{
    name: "NetMirror",
    title: "1080p",
    url: "https://media.example/video.m3u8",
    headers: { Referer: "https://example.test/" },
    subtitles: [{ url: "https://media.example/en.vtt", language: "English" }]
  }, { url: "javascript:alert(1)" }, null]);

  assert.equal(result.streams.length, 1);
  assert.equal(result.streams[0].url, "https://media.example/video.m3u8");
  assert.deepEqual(result.streams[0].behaviorHints.proxyHeaders.request, {
    Referer: "https://example.test/"
  });
  assert.deepEqual(result.streams[0].subtitles, [{
    url: "https://media.example/en.vtt", lang: "English"
  }]);
});

test("HTTP route calls provider and returns Nuvio addon streams", async () => {
  const { createServer } = require("../server.js");
  let received;
  const server = createServer({
    getStreams: async (...args) => {
      received = args;
      return [{ name: "NetMirror", title: "720p", url: "https://media.example/movie.mp4" }];
    }
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  try {
    const address = server.address();
    const response = await fetch(`http://127.0.0.1:${address.port}/stream/tv/tmdb%2F1399%2F2%2F3.json`);
    const body = await response.json();
    assert.equal(response.status, 200);
    assert.deepEqual(received, ["1399", "tv", 2, 3]);
    assert.equal(body.streams[0].url, "https://media.example/movie.mp4");
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});

test("manifest and health endpoints are served", async () => {
  const { createServer } = require("../server.js");
  const server = createServer({ getStreams: async () => [] });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  try {
    const base = `http://127.0.0.1:${server.address().port}`;
    const manifestResponse = await fetch(`${base}/manifest.json`);
    const healthResponse = await fetch(`${base}/health`);
    assert.equal(manifestResponse.status, 200);
    assert.equal((await manifestResponse.json()).id, "community.netmirror.nuvio");
    assert.deepEqual(await healthResponse.json(), { status: "ok" });
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});

test("unsupported IMDb IDs return a valid empty addon response", async () => {
  const { createServer } = require("../server.js");
  const server = createServer({ getStreams: async () => { throw new Error("must not be called"); } });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/stream/movie/tt0133093.json`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { streams: [] });
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});

test("provider timeout returns a valid empty addon response", async () => {
  const { createServer } = require("../server.js");
  const server = createServer({
    getStreams: () => new Promise(() => {}),
    providerTimeoutMs: 15
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  try {
    const response = await fetch(`http://127.0.0.1:${server.address().port}/stream/movie/550.json`);
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { streams: [] });
  } finally {
    await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});