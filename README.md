# FIRE Lab

A client-side FI/FIRE projection tool: step-up inflation, lump sum, step-up SIP, step-up
withdrawals, India capital-gains tax, and milestone tracking.

**Live:** https://web3author.github.io/fire-lab/

Installable as a PWA — open the link on your phone and use "Add to Home Screen"
(or the install button in the app bar on Android/desktop Chrome).

## Privacy

Everything runs in your browser. There is no backend, no analytics, and no network
request of any kind. Your figures are held in `localStorage` on your own device and
never leave it. Clearing site data clears your inputs.

## Structure

```
index.html      the entire app — markup, CSS, and JS inline, zero dependencies
manifest.json   PWA manifest (relative scope, so it works at any subpath)
sw.js           service worker — offline support
icons/          192 / 512 / maskable-512 PNGs + source SVG
```

## Running locally

Service workers need `http://`, not `file://`, so open it through a server:

```sh
python3 -m http.server 8080
# → http://localhost:8080
```

## Deploying

Push to `main`. GitHub Pages rebuilds in roughly a minute.

```sh
git add -A && git commit -m "..." && git push
```

No cache version to bump by hand. The service worker fetches the page network-first
and falls back to the cached copy only when offline, so a push reaches your devices
on their next online load. Static assets use stale-while-revalidate, so they refresh
themselves in the background.
