# NetMirror Nuvio

A standalone Nuvio provider repository adapting the public NetMirror project to Nuvio's JavaScript scraper interface.

## Install

In Nuvio, open **Settings → Plugins**, add this repository URL, then refresh and enable **NetMirror**:

```
https://raw.githubusercontent.com/hackerixy/NetMirror-Nuvio/refs/heads/main
```

If your Nuvio version asks for a manifest URL specifically, use:

```
https://raw.githubusercontent.com/hackerixy/NetMirror-Nuvio/main/manifest.json
```

## Scope

- Movie stream lookup by TMDB ID
- TV episode lookup by season and episode
- NetMirror platform lookup (Netflix, Prime Video, Hotstar)
- Direct stream URL and Referer metadata when returned by the upstream service

This is a provider adapter, not an Android APK conversion. NetMirror's remote API, domains, and response formats can change independently; stream availability is not guaranteed. Playback has not yet been verified in the Nuvio app.

## Compatibility notes

The scraper is a single JavaScript file using Nuvio's `getStreams(tmdbId, mediaType, season, episode)` convention. It does not require Android APIs. iOS compatibility still needs an actual Nuvio runtime test, especially for remote API calls and request headers.

## Upstream attribution and license

- Original project: [smartworldarafath/Netmirror](https://github.com/smartworldarafath/Netmirror)
- The upstream repository identifies its license as **GNU Affero General Public License v3.0 (AGPL-3.0)**. This adaptation is distributed under AGPL-3.0-or-later; consult the upstream license and preserve its notices when redistributing.
- Nuvio provider interface reference: [yoruix/nuvio-providers](https://github.com/yoruix/nuvio-providers)

This repository is an independent compatibility adaptation and is not affiliated with or endorsed by NetMirror or Nuvio.
