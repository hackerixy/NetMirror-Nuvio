/**
 * NetMirror Nuvio scraper
 * Uses the TMDB embed fallback exposed by the upstream NetMirror provider flow.
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

const EMBED_API = "https://net27.cc/api/embed-tmdb/";
const EMBED_REFERER = "https://videodownloader.site/";
const HEADERS = {
  "Accept": "application/json",
  "Referer": EMBED_REFERER,
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/116.0.0.0 Safari/537.36"
};

function qualityLabel(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? String(n) + "p" : "Auto";
}

function normalizeCaption(caption) {
  if (!caption || typeof caption !== "object") return null;
  const url = caption.url || caption.file;
  if (typeof url !== "string" || !/^https?:\\/\\//i.test(url)) return null;
  return {
    url: url,
    language: caption.lang || caption.language || caption.name || "Unknown",
    name: caption.name || caption.lang || caption.language || "Subtitles"
  };
}

async function getStreams(tmdbId, mediaType, season, episode) {
  try {
    if (!tmdbId || (mediaType !== "movie" && mediaType !== "tv")) return [];
    const id = encodeURIComponent(String(tmdbId));
    let url = EMBED_API + id;
    if (mediaType === "tv") {
      const s = Number(season);
      const e = Number(episode);
      if (!Number.isInteger(s) || s < 1 || !Number.isInteger(e) || e < 1) return [];
      url += "?type=tv&s=" + s + "&e=" + e;
    }

    const response = await fetch(url, { headers: HEADERS });
    if (!response || !response.ok) {
      console.error("NetMirror embed request failed", response && response.status);
      return [];
    }

    const data = await response.json();
    if (!data || data.ok !== true) {
      console.error("NetMirror embed returned no playable result");
      return [];
    }

    const output = [];
    const streams = Array.isArray(data.streams) ? data.streams : [];
    for (const stream of streams) {
      if (!stream || typeof stream.url !== "string" || !/^https?:\\/\\//i.test(stream.url)) continue;
      output.push({
        name: "NetMirror",
        title: "NetMirror " + qualityLabel(stream.resolution),
        url: stream.url,
        quality: qualityLabel(stream.resolution),
        type: stream.url.indexOf(".m3u8") >= 0 ? "m3u8" : "mp4",
        headers: { Referer: EMBED_REFERER }
      });
    }

    if (output.length === 0 && typeof data.mp4 === "string" && /^https?:\\/\\//i.test(data.mp4)) {
      output.push({
        name: "NetMirror",
        title: "NetMirror " + qualityLabel(data.resolution),
        url: data.mp4,
        quality: qualityLabel(data.resolution),
        type: "mp4",
        headers: { Referer: EMBED_REFERER }
      });
    }

    const subtitles = Array.isArray(data.captions)
      ? data.captions.map(normalizeCaption).filter(Boolean)
      : [];
    if (subtitles.length && output.length) output[0].subtitles = subtitles;

    return output;
  } catch (error) {
    console.error("NetMirror getStreams failed:", error && error.message ? error.message : error);
    return [];
  }
}

module.exports = { getStreams };
