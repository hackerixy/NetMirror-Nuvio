/**
 * NetMirror Nuvio scraper
 * Standalone Nuvio adapter; based on the public NetMirror Android project.
 * Copyright and upstream notices are retained in the repository README.
 * SPDX-License-Identifier: AGPL-3.0-or-later
 */

const TMDB_API_KEY = "1865f43a0549ca50d341dd9ab8b29f49";
const PLATFORM_MAP = {
  netflix: { ott: "nf" },
  primevideo: { ott: "pv" },
  hotstar: { ott: "hs" }
};
const NEW_TV_DOMAINS = [
  "https://mobiledetects.com",
  "https://mobiledetect.app",
  "https://mobidetect.art",
  "https://mobidetect.cc",
  "https://mobidetect.click",
  "https://mobidetect.ink",
  "https://mobidetect.live",
  "https://mobidetect.pro",
  "https://mobidetect.shop",
  "https://mobidetect.site",
  "https://mobidetect.space",
  "https://mobidetect.store",
  "https://mobidetect.vip",
  "https://mobidetect.wiki",
  "https://mobidetect.xyz"
];
const BASE_HEADERS = {
  "Accept": "application/json, text/plain, */*",
  "Cache-Control": "no-cache",
  "X-Requested-With": "NetmirrorNewTV v1.0",
  "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/121.0 Safari/537.36"
};
let cachedApiBase = null;
function decodeBase64(value) {
  if (typeof atob === "function") return atob(value);
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let output = "", buffer = 0, bits = 0;
  for (const char of String(value).replace(/=+$/, "")) {
    const index = alphabet.indexOf(char);
    if (index < 0) continue;
    buffer = (buffer << 6) | index;
    bits += 6;
    if (bits >= 8) { bits -= 8; output += String.fromCharCode((buffer >> bits) & 255); }
  }
  return output;
}

async function resolveApiBase() {
  if (cachedApiBase) return cachedApiBase;
  for (const domain of NEW_TV_DOMAINS) {
    try {
      const response = await fetch(domain + "/checknewtv.php", { headers: BASE_HEADERS });
      if (!response.ok) continue;
      const data = await response.json();
      if (data && data.token_hash) {
        const decoded = decodeBase64(data.token_hash);
        if (/^https?:\/\//i.test(decoded)) {
          cachedApiBase = decoded.replace(/\/$/, "");
          return cachedApiBase;
        }
      }
    } catch (_) {}
  }
  throw new Error("NetMirror API discovery failed");
}

function apiHeaders(ott, extra) {
  return Object.assign({}, BASE_HEADERS, { Ott: ott }, extra || {});
}

async function getTitle(tmdbId, mediaType) {
  const type = mediaType === "tv" ? "tv" : "movie";
  const response = await fetch(
    "https://api.themoviedb.org/3/" + type + "/" + encodeURIComponent(tmdbId) +
    "?api_key=" + TMDB_API_KEY,
    { headers: { Accept: "application/json" } }
  );
  if (!response.ok) throw new Error("TMDB lookup failed: " + response.status);
  const data = await response.json();
  const title = type === "tv" ? data.name : data.title;
  if (!title) throw new Error("TMDB returned no title");
  return title;
}

async function jsonRequest(url, headers) {
  const response = await fetch(url, { headers });
  if (!response.ok) throw new Error("NetMirror request failed: " + response.status);
  return response.json();
}

async function fetchEpisodePages(apiBase, seasonId, seasonNumber, initialPage) {
  const output = [];
  let page = initialPage || 1;
  for (let guard = 0; guard < 30; guard++, page++) {
    const data = await jsonRequest(
      apiBase + "/newtv/episodes.php?id=" + encodeURIComponent(seasonId) + "&page=" + page,
      apiHeaders("nf")
    );
    for (const ep of (data.episodes || []).filter(Boolean)) {
      const number = ep.ep ? parseInt(ep.ep, 10) :
        (ep.epNum ? parseInt(String(ep.epNum).replace(/E/i, ""), 10) : NaN);
      if (ep.id && Number.isFinite(number)) output.push({ id: ep.id, season: seasonNumber, episode: number });
    }
    if (data.nextPageShow !== 1) break;
  }
  return output;
}

async function findEpisodeId(apiBase, contentId, postData, season, episode, ott) {
  const found = [];
  const seasons = Array.isArray(postData.season) ? postData.season : [];
  const selectedIndex = seasons.findIndex(s => s && s.selected === true);
  const selectedSeasonId = selectedIndex >= 0 ? seasons[selectedIndex].id : postData.nextPageSeason;
  const selectedSeasonNumber = selectedIndex >= 0 ? selectedIndex + 1 : 1;

  for (const ep of (postData.episodes || []).filter(Boolean)) {
    const epNumber = ep.ep ? parseInt(ep.ep, 10) :
      (ep.epNum ? parseInt(String(ep.epNum).replace(/E/i, ""), 10) : NaN);
    const seasonNumber = selectedSeasonNumber;
    if (ep.id && Number.isFinite(epNumber)) found.push({ id: ep.id, season: seasonNumber, episode: epNumber });
  }

  if (selectedSeasonId && postData.nextPageShow === 1) {
    found.push(...await fetchEpisodePages(apiBase, selectedSeasonId, selectedSeasonNumber, 2));
  }
  for (let i = 0; i < seasons.length; i++) {
    const seasonInfo = seasons[i];
    if (seasonInfo && seasonInfo.id && seasonInfo.id !== selectedSeasonId) {
      found.push(...await fetchEpisodePages(apiBase, seasonInfo.id, i + 1, 1));
    }
  }
  const match = found.find(ep => ep.season === Number(season) && ep.episode === Number(episode));
  return match ? match.id : null;
}

async function fetchPlatform(apiBase, platformName, title, mediaType, season, episode) {
  const platform = PLATFORM_MAP[platformName];
  const search = await jsonRequest(
    apiBase + "/newtv/search.php?s=" + encodeURIComponent(title),
    apiHeaders(platform.ott)
  );
  const result = (search.searchResult || []).find(Boolean);
  if (!result || !result.id) return [];

  const postData = await jsonRequest(
    apiBase + "/newtv/post.php?id=" + encodeURIComponent(result.id),
    apiHeaders(platform.ott, { Lastep: "", Usertoken: "" })
  );

  let targetId = result.id;
  if (mediaType === "tv") {
    targetId = await findEpisodeId(apiBase, result.id, postData, season, episode, platform.ott);
    if (!targetId) return [];
  } else {
    const isSeries = postData.type === "t" ||
      (postData.episodes || []).some(Boolean);
    if (isSeries) return [];
    targetId = postData.main_id || result.id;
  }

  const player = await jsonRequest(
    apiBase + "/newtv/player.php?id=" + encodeURIComponent(targetId),
    apiHeaders(platform.ott, { Usertoken: "" })
  );
  if (player.status !== "ok" || !player.video_link) return [];
  return [{
    name: "NetMirror (" + platformName + ")",
    title: title,
    url: player.video_link,
    quality: "Auto",
    headers: { Referer: player.referer || apiBase }
  }];
}

async function getStreams(tmdbId, mediaType, season, episode) {
  try {
    if (!tmdbId || (mediaType !== "movie" && mediaType !== "tv")) return [];
    if (mediaType === "tv" && (!Number.isFinite(Number(season)) || !Number.isFinite(Number(episode)))) return [];
    const title = await getTitle(tmdbId, mediaType);
    const apiBase = await resolveApiBase();
    for (const platform of Object.keys(PLATFORM_MAP)) {
      try {
        const streams = await fetchPlatform(apiBase, platform, title, mediaType, season, episode);
        if (streams.length) return streams;
      } catch (_) {}
    }
    return [];
  } catch (_) {
    return [];
  }
}

module.exports = { getStreams };
