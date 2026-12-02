# Backyard Monsters — Android host

A native Android shell for **Backyard Monsters Revamped** (`https://play.bymrevamped.com`),
built on-device with `aapt + javac + d8 + apksigner` (no Gradle, no AndroidX).

APK: `BackyardMonsters.apk` · package `com.antigem.bymr` · minSdk 24 · targetSdk 35.

**Download:** [release v1.0.0](https://github.com/Gilanoix31/bymr-android/releases/tag/v1.0.0) →
`BackyardMonsters-1.0.apk`.

## What the site actually is

| Piece | Finding |
| --- | --- |
| Client | Vite + PixiJS 8 SPA (`/static/index-*.js`, 24 modules, content-hashed) |
| Art / audio | `https://cdn.bymrevamped.com` (`/assets/...`, `/maproom/...`, `/avatars/...`) |
| Backend | `https://api.bymrevamped.com` (REST: `/player/getinfo`, login, yards) + `wss://` live yard state |
| Auth | username/password + Cloudflare Turnstile, session token in `localStorage` (`bymr.session`) |
| Offline | no service worker, no web manifest — nothing cached by the site itself |

Because yards, battles and accounts live on their server, a native rewrite could never log in.
So the port is a **WebView host with the shell and art mirrored into the APK**: instant boot,
menus and UI render with no connection, and play still goes through their real backend.

## Layout

```
AndroidManifest.xml          activity, immersive, fullSensor, adjustResize
src/com/antigem/bymr/
  MainActivity.java          WebView host: mirror client, links, back, offline screen, lifecycle
  Mirror.java                asset serving (bundled + disk cache), MIME, byte ranges
assets/mirror/               175 files, 24 MB: index.html, all of /static, fonts, ui skins,
                             whats-new art, sounds, and the art the JS references directly
tools/mirror.py              re-crawl the live site into assets/mirror (incremental, --force)
tools/make_icon.py           generates res/mipmap-xxhdpi/ic_launcher.png (pure Python, no PIL)
tools/android-35/android.jar symlink to the SDK jar used by aqw-touch-kit
build.sh                     one-shot build + sign
```

## Build

```bash
./build.sh                 # -> BackyardMonsters.apk (signed, debug keystore)
python3 tools/mirror.py    # refresh the mirrored shell when the site ships a new build
```

## How the host behaves

- **Local-first assets.** `shouldInterceptRequest` returns the APK copy for any
  `play.bymrevamped.com` / `cdn.bymrevamped.com` request that maps to a real file. Everything
  else — `api.*`, socket upgrades, extensionless SPA routes, anything not mirrored — falls
  through to the WebView's own network stack, so login and play use the normal Chrome stack.
- **Update safety.** The shell is pinned at build time. On launch a 2 KB fetch of `/` compares
  the live `static/index-*.js` hash with the bundled one; if the site shipped a new bundle the
  app serves the live HTML instead (and stores it), so it never runs stale JS against a newer API.
- **Fullscreen game.** Immersive sticky bars, display-cutout `shortEdges`, keep-screen-on,
  sensor orientation (the site styles both portrait and landscape and already uses
  `env(safe-area-inset-*)`), `adjustResize` so the login fields sit above the keyboard.
- **WebView tuned for play.** JS + DOM storage, media autoplay without a gesture,
  third-party cookies for `api.*`, text zoom pinned to 100 %, no zoom/scrollbars/overscroll,
  cache on, hardware acceleration, `largeHeap`.
- **UA.** The `wv` token is stripped from the default UA so the login page's human check
  doesn't treat the app as a bot.
- **Links.** Discord / Patreon / Ko-fi and any other off-site URL open in the real browser;
  `play`, `cdn`, `api`, `challenges.cloudflare.com` stay in-app.
- **Back** asks twice before leaving the yard; a crashed renderer is rebuilt automatically;
  an unreachable page shows a Retry / Open-in-browser screen; cookies are flushed on pause.

## Known limits

- Needs a connection to log in and play — only the shell and cached art are offline.
- `/assets`, `/maproom`, `/avatars` art not referenced by the mirrored JS is loaded from the
  CDN on demand and cached by the WebView, not by the APK.
- If Cloudflare's Turnstile refuses the WebView, use **Open in browser** from the error screen;
  the account is unaffected.
- The mirrored files are the game author's assets, kept only for this personal client.
