# NetMirror Nuvio

A standalone Nuvio Local Scraper repository adapting the public NetMirror Android project's provider functionality to Nuvio's scraper interface.

## Install

In Nuvio, open **Settings → Local Scrapers → Add Repository** and add:

```
https://raw.githubusercontent.com/hackerixy/NetMirror-Nuvio/main/manifest.json
```

Then enable **NetMirror** in the scraper list.

## Scope

- Movie stream lookup by TMDB ID
- TV episode lookup by season and episode
- NetMirror platform selection (Netflix, Prime Video, Hotstar)
- Direct stream URL and Referer metadata when returned by the upstream service

This is a provider adapter, not an Android APK conversion. NetMirror's remote API, domains, and response formats can change independently; stream availability is not guaranteed. No playback claim is made until tested in Nuvio on each target platform.

## Compatibility notes

The scraper is written as a single JavaScript file using the Nuvio `getStreams(tmdbId, mediaType, season, episode)` convention. It does not require Android APIs. iOS compatibility still needs an actual Nuvio runtime test, especially for remote API calls and any required request headers.

## Upstream attribution and license

- Original project: [smartworldarafath/Netmirror](https://github.com/smartworldarafath/Netmirror)
- The upstream repository identifies its license as **GNU Affero General Public License v3.0 (AGPL-3.0)**. This adaptation is distributed under AGPL-3.0-or-later; consult the upstream license and preserve its notices when redistributing.
- Nuvio scraper interface reference: [yoruix/nuvio-providers](https://github.com/yoruix/nuvio-providers)

This repository is an independent compatibility adaptation and is not affiliated with or endorsed by NetMirror or Nuvio.
