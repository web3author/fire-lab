# FIRE Lab

Client-side money tools for planning in India. One PWA, one install, several tools —
each its own page, sharing a design kit and a small profile so you type your age once.

**Live:** https://web3author.github.io/fire-lab/

Installable — open the link on your phone and use "Add to Home Screen" (or the install
button in the app bar on Android/desktop Chrome).

## The tools

| | |
|---|---|
| **FIRE Lab** — `index.html` | FI/FIRE projection: step-up inflation, lump sum, step-up SIP, windfalls, step-up withdrawals, India capital-gains tax, milestones. |
| **Shield** — `shield.html` | Protection: emergency-fund sizing, needs-based term life cover and how the need decays with age, health cover against medical inflation, critical illness and disability. |
| **Roof** — `roof.html` | Rent vs buy, compared as net worth on both paths: stamp duty, EMI, maintenance, Section 24(b) relief, appreciation, capital gains — and the invested difference. |

Switch between them from the tool name in the app bar. They also link to each other
where it matters: FIRE Lab points at Shield and Roof beside your expenses, Roof points
at Shield from its verdict, and Shield points back to the projection.

## How they interlink

Each tool keeps its own state under its own key. They also share one small object
(`firelab.profile.v1`) holding only the figures worth passing between tools:

```
FIRE Lab  →  age, annual expenses, corpus today, SIP, inflation,
             portfolio return, FI age                    →  Shield, Roof
Roof      →  home loan outstanding, tenure, EMI          →  Shield
Shield    →  annual premiums, emergency target,
             cover needed, protection score              →  FIRE Lab
```

That middle line is the point of the suite: Roof works out the loan you would take on,
and Shield turns it into the term cover that clears it — and into the EMI your
emergency fund has to survive.

On first visit Shield starts from your plan rather than from nothing. After that your
edits stick — nothing is overwritten silently, and the handoff card at the top of
Shield has a button to pull the latest figures on demand. The theme is shared too, so
the suite looks like one product.

## Privacy

Everything runs in your browser. There is no backend, no analytics, and no network
request of any kind. Your figures are held in `localStorage` on your own device and
never leave it. Clearing site data clears your inputs.

Premium figures in Shield are indicative — modelled from typical Indian term and
family-floater pricing to size a decision, not quotes to buy on.

## Structure

```
index.html      FIRE Lab   — page markup + projection engine + app layer
shield.html     Shield     — page markup + protection engine + app layer
roof.html       Roof       — page markup + rent-vs-buy engine + app layer
lib/kit.css     design tokens and every shared component
lib/kit.js      storage, shared profile, formatting, theme, app-bar shell, tool switcher
lib/chart.js    the SVG chart used by every tool
manifest.json   PWA manifest (relative scope, so it works at any subpath)
sw.js           service worker — offline support across all pages
icons/          192 / 512 / maskable-512 PNGs + source SVG
```

Each tool's engine is a pure IIFE with no DOM access (`window.FIRE`, `window.SHIELD`,
`window.ROOF`), so the maths can be tested or reused on its own.

### Adding a tool

1. Copy the shell of `shield.html` — app bar with `<div id="toolSwitch">`, `<main>`,
   `.tabbar`, the three `lib/` includes.
2. Write the engine as a pure IIFE on `window`.
3. Call `Kit.initShell({ tool: '<id>', resetKey: '<storage key>', onChange, onTheme, onTab })`.
4. Register it in `TOOLS` in `lib/kit.js` and add it to `SHELL` in `sw.js`.

## Running locally

Service workers need `http://`, not `file://`, so open it through a server:

```sh
python3 -m http.server 8080
# → http://localhost:8080
```

## Deploying

Push to `main`. GitHub Pages rebuilds in roughly a minute.

The service worker fetches pages network-first and falls back to the cached copy of
that page only when offline, so a push reaches your devices on their next online load.
Static assets use stale-while-revalidate, so they refresh themselves in the background.
Bump `CACHE` in `sw.js` only when you add or remove a file in `SHELL`.
