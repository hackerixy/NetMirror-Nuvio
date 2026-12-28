# NetMirror native Nuvio addon

This folder contains a standalone HTTP addon adapter. It serves the native Nuvio
manifest and stream routes. It is separate from the legacy JavaScript plugin.

## Run locally

Requires Node.js 20 or newer.

```sh
cd addon
npm test
npm start
```

The local manifest is available at `http://localhost:7000/manifest.json`.

## Deploy to Render

A Blueprint is included at the repository root (`render.yaml`).

1. Open Render and choose **New → Blueprint**.
2. Connect `hackerixy/NetMirror-Nuvio`.
3. Select branch `native-addon-conversion`.
4. Deploy the service named `netmirror-nuvio-addon`.
5. After it becomes live, check `https://YOUR-SERVICE.onrender.com/health`.
6. Add `https://YOUR-SERVICE.onrender.com/manifest.json` in **Nuvio → Settings → Addons**.

The raw GitHub URL is not an addon server; Nuvio needs the deployed HTTPS service.

A Dockerfile is also provided for other container hosts.

## Routes

- `GET /manifest.json`
- `GET /stream/movie/{tmdbId}.json`
- `GET /stream/tv/{tmdbId}:{season}:{episode}.json` (also accepts slash-separated IDs)
- `GET /health`

The server returns the native `{ "streams": [...] }` payload, maps request headers
and subtitles, and limits provider requests to 18 seconds.

## Playback limitations

The adapter accepts numeric TMDB IDs and Nuvio episode IDs in colon- or
slash-separated forms (for example `tmdb:1399:2:3` and `tmdb/1399/2/3`).
IMDb IDs are not resolved to TMDB IDs yet.

The provider now sends the current documented-by-community endpoint query
keys for TV (`type=tv&se={season}&ep={episode}`), uses the API host as the
API Referer, and supplies the media Referer/User-Agent on returned streams.
The API base and media Referer can be configured with
`NETMIRROR_API_BASE` and `NETMIRROR_STREAM_REFERER` respectively. The native addon protocol and
server tests passing do not prove that the remote endpoint returns playable links.

No CAPTCHA, account, paywall, session, or other access-control bypass is included. The upstream endpoint can still reject requests or change without notice.
A documented, authorized upstream stream API is required for real playback
verification. Until then, a live service may correctly return an empty stream list.

The root-level legacy plugin files remain untouched so the previous plugin
installation is not silently removed.
