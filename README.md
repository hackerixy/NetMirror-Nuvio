# NetMirror Nuvio

This repository is being migrated from a Nuvio JavaScript scraper plugin to a
standalone **native Nuvio Addon**.

## Native addon (new)

The native HTTP addon implementation is in [`addon/`](addon/README.md). It serves
Nuvio's native addon manifest and stream routes:

- `GET /manifest.json`
- `GET /stream/movie/{tmdbId}.json`
- `GET /stream/tv/{tmdbId}:{season}:{episode}.json`

Deploy using the included `render.yaml` Blueprint (Render → New → Blueprint), select
branch `native-addon-conversion`, then add the deployed service's `/manifest.json`
URL in **Nuvio → Settings → Addons**. The raw GitHub repository URL is not itself
a running addon server. See [`addon/README.md`](addon/README.md) for steps.

## Legacy scraper plugin

The root `manifest.json` and `providers/netmirror.js` remain available for the
previous **Settings → Plugins → Add Repository** install route while the native
addon migration is being tested. They are intentionally not removed yet.

## Important playback status

The native addon currently wraps the existing provider adapter. The adapter's
remote NetMirror embed endpoint and response contract have not been verified, so
this branch does **not** claim working playback. A documented, authorized upstream
stream API is still needed to verify movie and TV playback end to end.

The addon does not attempt CAPTCHA, account, paywall, or other access-control
bypasses.

## Upstream attribution and license

- Original project: [smartworldarafath/Netmirror](https://github.com/smartworldarafath/Netmirror)
- The upstream repository identifies its license as **GNU Affero General Public License v3.0 (AGPL-3.0)**. This adaptation is distributed under AGPL-3.0-or-later; preserve upstream notices when redistributing.
- Nuvio's native addon protocol implementation was inspected in [AKRusso/NuvioMobile-Enhanced](https://github.com/AKRusso/NuvioMobile-Enhanced).

This is an independent community adaptation and is not affiliated with or endorsed by NetMirror or Nuvio.
