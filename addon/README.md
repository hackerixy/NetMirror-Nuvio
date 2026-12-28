# NetMirror native Nuvio addon

This folder contains a standalone HTTP addon adapter. It serves the manifest and the
Stremio-style stream routes that Nuvio's native Addons runtime requests.

## Run locally

Requires Node.js 20 or newer.

```sh
cd addon
npm test
npm start
```

The local manifest is available at `http://localhost:7000/manifest.json`.

## Deploy

Deploy this folder as a Node.js service and expose its public HTTPS origin. Add the
deployed `https://YOUR-HOST/manifest.json` URL in **Nuvio → Settings → Addons**.

Routes:
- `GET /manifest.json`
- `GET /stream/movie/{tmdbId}.json`
- `GET /stream/tv/{tmdbId}:{season}:{episode}.json`
- `GET /health`

The TV route requires all three values in the ID. The addon returns native
`{ "streams": [...] }` payloads and carries request headers/subtitle metadata into
the addon response format.

## Current integration limitation

The HTTP addon wrapper reuses the existing `providers/netmirror.js` adapter. That
adapter currently targets a remote NetMirror embed endpoint whose availability and
response contract have **not** been verified. This conversion therefore establishes
the native addon protocol and packaging, but does not claim that NetMirror playback
works. If the upstream endpoint returns no valid links, Nuvio will correctly show an
empty source result.

Only connect a documented, authorized upstream API. This project does not implement
CAPTCHA, account, paywall, or other access-control bypasses.

The original scraper plugin files remain in the repository during this migration so
the existing install path is not silently broken.
