/**
 * NetMirror native Nuvio addon provider.
 * Uses the publicly reachable TMDB embed endpoint only; it does not attempt
 * to automate verification, create sessions, or bypass access controls.
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

const API_BASE = (process.env.NETMIRROR_API_BASE || "https://net27.cc").replace(/\/$/, "");
const API_HEADERS = {
  Accept: "application/json, text/plain, */*",
  Referer: API_BASE + "/",
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"
};
const STREAM_HEADERS = {
  Referer: process.env.NETMIRROR_STREAM_REFERER || "https://videodownloader.site/",
  "User-Agent": API_HEADERS["User-Agent"]
};
const REQUEST_TIMEOUT_MS = 15_000;

function qualityLabel(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? String(n) + "p" : "Auto";
}

function normalizeCaption(caption) {
  if (!caption || typeof caption !== "object") return null;
  const url = caption.url || caption.file;
  if (typeof url !== "string" || !/^https?:\/\//i.test(url)) return null;
  return {
    url,
    language: caption.lang || caption.language || caption.name || "Unknown",
    name: caption.name || caption.lang || caption.language || "Subtitles"
  };
}

function buildApiUrl(tmdbId, mediaType, season, episode) {
  if (!/^\d+$/.test(String(tmdbId || ""))) throw new Error("A numeric TMDB ID is required");
  const url = new URL("/api/embed-tmdb/" + encodeURIComponent(String(tmdbId)), API_BASE);
  if (mediaType === "tv") {
    const s = Number(season);
    const e = Number(episode);
    if (!Number.isInteger(s) || s < 1 || !Number.isInteger(e) || e < 1) {
      throw new Error("TV requests require a positive season and episode");
    }
    // Current endpoint contract uses se/ep (not the legacy s/e keys).
    url.searchParams.set("type", "tv");
    url.searchParams.set("se", String(s));
    url.searchParams.set("ep", String(e));
  } else if (mediaType !== "movie") {
    throw new Error("Unsupported media type");
  }
  return url.toString();
}

async function getStreams(tmdbId, mediaType, season, episode) {
  try {
    const url = buildApiUrl(tmdbId, mediaType, season, episode);
    const response = await fetch(url, {
      headers: API_HEADERS,
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    });
    if (!response || !response.ok) {
      console.error("[NetMirror] embed request failed:", response && response.status);
      return [];
    }

    const data = await response.json();
    if (!data || data.ok !== true) {
      console.error("[NetMirror] embed API returned no playable result");
      return [];
    }

    const subtitles = Array.isArray(data.captions)
      ? data.captions.map(normalizeCaption).filter(Boolean)
      : [];
    const candidates = Array.isArray(data.streams) ? data.streams : [];
    const output = candidates
      .filter(stream => stream && typeof stream.url === "string" && /^https?:\/\//i.test(stream.url))
      .map(stream => ({
        name: "NetMirror",
        title: "NetMirror " + qualityLabel(stream.resolution),
        url: stream.url,
        quality: qualityLabel(stream.resolution),
        type: /\.m3u8(?:$|\?)/i.test(stream.url) ? "m3u8" : "mp4",
        headers: { ...STREAM_HEADERS },
        ...(subtitles.length ? { subtitles } : {})
      }));

    if (output.length === 0 && typeof data.mp4 === "string" && /^https?:\/\//i.test(data.mp4)) {
      output.push({
        name: "NetMirror",
        title: "NetMirror " + qualityLabel(data.resolution),
        url: data.mp4,
        quality: qualityLabel(data.resolution),
        type: "mp4",
        headers: { ...STREAM_HEADERS },
        ...(subtitles.length ? { subtitles } : {})
      });
    }
    return output;
  } catch (error) {
    console.error("[NetMirror] getStreams failed:", error && error.message ? error.message : error);
    return [];
  }
}

module.exports = { getStreams, buildApiUrl };
