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
- `GET /stream/tv/{tmdbId}:{season}:{episode}.json`
- `GET /health`

The server returns the native `{ "streams": [...] }` payload, maps request headers
and subtitles, and limits provider requests to 18 seconds.

## Playback limitations

The adapter currently accepts numeric TMDB IDs (optionally prefixed with
`tmdb:`). IMDb IDs are not resolved to TMDB IDs yet. The existing
`providers/netmirror.js` endpoint (`net27.cc/api/embed-tmdb/`) has not been
validated against the current upstream service. The native addon protocol and
server tests passing do not prove that the remote endpoint returns playable links.

No CAPTCHA, account, paywall, session, or other access-control bypass is included.
A documented, authorized upstream stream API is required for real playback
verification. Until then, a live service may correctly return an empty stream list.

The root-level legacy plugin files remain untouched so the previous plugin
installation is not silently removed.
