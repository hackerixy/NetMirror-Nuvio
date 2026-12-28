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

test("parses TV IDs containing season and episode", () => {
  assert.deepEqual(parseContentId("tv", "tmdb:1399:2:3"), {
    tmdbId: "1399", season: 2, episode: 3
  });
});

test("rejects TV IDs without season and episode", () => {
  assert.throws(() => parseContentId("tv", "1399"), /season and episode/);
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
