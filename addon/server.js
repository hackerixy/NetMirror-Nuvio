"use strict";

const http = require("node:http");
const netmirrorProvider = require("./providers/netmirror.js");

const manifest = {
  id: "community.netmirror.nuvio",
  version: "0.1.2",
  name: "NetMirror (Nuvio Addon)",
  description: "Community NetMirror stream addon for Nuvio",
  resources: [{ name: "stream", types: ["movie", "tv"] }],
  types: ["movie", "tv"],
  catalogs: [],
  behaviorHints: {
    configurable: false,
    configurationRequired: false,
    adult: false,
    p2p: false
  }
};

const PROVIDER_TIMEOUT_MS = 18_000;

/**
 * Nuvio passes the selected episode's videoId as the single {id} route
 * segment. Depending on the metadata source it can be:
 *   1399:2:3, tmdb:1399:2:3, 1399/2/3, or tmdb/1399/2/3.
 * Do not expect season/episode as separate URL parameters.
 */
function parseContentId(type, rawId) {
  let value = String(rawId || "").trim();
  if (!value) throw new Error("Missing content ID");

  // Decode here as well as at the route boundary so direct callers behave
  // consistently. A malformed escape is rejected instead of silently guessed.
  try {
    value = decodeURIComponent(value);
  } catch {
    throw new Error("Malformed encoded content ID");
  }

  const parts = value.includes("/") ? value.split("/") : value.split(":");
  if (parts[0].toLowerCase() === "tmdb") parts.shift();

  const id = parts[0];
  if (!/^\d+$/.test(id || "")) {
    throw new Error("NetMirror adapter requires a numeric TMDB ID");
  }

  if (type === "movie") {
    if (parts.length !== 1) throw new Error("Movie IDs must contain only the TMDB ID");
    return { tmdbId: id, season: undefined, episode: undefined };
  }
  if (type !== "tv") throw new Error("Unsupported media type");

  const season = Number(parts[1]);
  const episode = Number(parts[2]);
  if (parts.length !== 3 || !Number.isInteger(season) || season < 1 ||
      !Number.isInteger(episode) || episode < 1) {
    throw new Error("TV IDs must include TMDB ID, season and episode");
  }
  return { tmdbId: id, season, episode };
}

function toAddonResponse(results) {
  const streams = [];
  for (const item of Array.isArray(results) ? results : []) {
    if (!item || typeof item.url !== "string" || !/^https?:\/\//i.test(item.url)) continue;
    const stream = {
      name: item.name || "NetMirror",
      title: item.title || item.quality || "NetMirror",
      url: item.url
    };
    if (item.headers && typeof item.headers === "object" && Object.keys(item.headers).length) {
      stream.behaviorHints = { proxyHeaders: { request: item.headers } };
    }
    if (Array.isArray(item.subtitles)) {
      stream.subtitles = item.subtitles
        .filter(sub => sub && typeof sub.url === "string" && /^https?:\/\//i.test(sub.url))
        .map(sub => ({ url: sub.url, lang: sub.language || sub.lang || "Unknown" }));
    }
    streams.push(stream);
  }
  return { streams };
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Cache-Control": "no-store"
  });
  res.end(JSON.stringify(payload));
}

function createServer(options = {}) {
  const getStreams = options.getStreams || netmirrorProvider.getStreams;
  const providerTimeoutMs = options.providerTimeoutMs || PROVIDER_TIMEOUT_MS;

  return http.createServer(async (req, res) => {
    const pathname = new URL(req.url, "http://localhost").pathname;

    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type"
      });
      return res.end();
    }
    if (req.method !== "GET") {
      res.setHeader("Allow", "GET, OPTIONS");
      return sendJson(res, 405, { error: "Method not allowed" });
    }
    if (pathname === "/health") return sendJson(res, 200, { status: "ok" });
    if (pathname === "/manifest.json") return sendJson(res, 200, manifest);

    const match = pathname.match(/^\/stream\/(movie|tv)\/(.+)\.json$/);
    if (!match) return sendJson(res, 404, { error: "Not found" });

    const [, type, encodedId] = match;
    let parsed;
    try {
      parsed = parseContentId(type, encodedId);
    } catch (error) {
      console.warn("[NetMirror addon] unsupported content ID:", error.message);
      return sendJson(res, 200, { streams: [] });
    }

    try {
      let timeoutHandle;
      try {
        const timeout = new Promise((_, reject) => {
          timeoutHandle = setTimeout(() => reject(new Error("NetMirror provider timed out")), providerTimeoutMs);
        });
        const result = await Promise.race([
          getStreams(parsed.tmdbId, type, parsed.season, parsed.episode),
          timeout
        ]);
        return sendJson(res, 200, toAddonResponse(result));
      } finally {
        clearTimeout(timeoutHandle);
      }
    } catch (error) {
      console.error("[NetMirror addon] stream request failed:", error && error.message ? error.message : error);
      return sendJson(res, 200, { streams: [] });
    }
  });
}

if (require.main === module) {
  const port = Number(process.env.PORT || 7000);
  createServer().listen(port, "0.0.0.0", () => {
    console.log(`NetMirror Nuvio addon listening on port ${port}`);
  });
}

module.exports = {
  createServer,
  manifest,
  parseContentId,
  toAddonResponse,
  PROVIDER_TIMEOUT_MS
};
