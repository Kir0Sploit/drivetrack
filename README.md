# DriveTrack

A premium, offline-first GPS journey tracker for Malaysia, built as a PWA and
architected for a future SwiftUI / MapKit / CoreLocation iOS port and an
Android background build via Capacitor.

## Features

- **Journey recording** — start/stop, live finite-state lifecycle, GPS smoothing,
  accuracy gating, auto-pause, and honest segment breaks across signal gaps.
- **Premium live dashboard** — animated speedometer, compass, g-force meter,
  stat tiles, weather, recording indicator, mini map, and turn-by-turn banner.
- **Navigation** — Google Places search (Malaysia-biased), Directions, and
  Web-Speech voice guidance; degrades honestly with no API key.
- **Weather** — Open-Meteo (keyless): temperature, humidity, wind, visibility.
- **History & analytics** — trip list (grouped, searchable, deletable), route
  replay on the map, speed/elevation/g-force charts, and GPX/JSON/CSV export.
- **Offline-first** — installable PWA, app-shell caching, offline indicator,
  persistent IndexedDB storage, and a cloud-sync outbox ready for a backend.

## Tech stack

- **Vite + React 18 + strict TypeScript**
- **Zustand** (app state) + **XState** (journey lifecycle)
- **Dexie / IndexedDB** (local-first storage)
- **Google Maps JS API** behind a swappable `MapPort` (OSM/MapLibre later)
- **Open-Meteo** (keyless weather)
- **uPlot** (analytics charts) · **vite-plugin-pwa / Workbox** (PWA)
- **Capacitor** (native wrapper for background tracking)

## Architecture

Clean / hexagonal architecture with a strict dependency direction:

```
UI (React)  →  Application (services)  →  Domain (core)  ←  Infrastructure (adapters)
```

- `src/core` — pure domain: entities, port interfaces, math, analytics, export.
  No browser/React imports; maps directly onto Swift structs/protocols.
- `src/services` — use cases, the DI composition root (`container.ts`),
  bootstrap, and sync.
- `src/maps`, `src/storage`, `src/navigation`, `src/weather`, `src/tracking` —
  infrastructure adapters implementing the ports (each with an honest fallback).
- `src/state`, `src/hooks`, `src/ui`, `src/components`, `src/pages` —
  presentation; routes are code-split with `React.lazy`.

Every external capability (GPS, maps, storage, weather, motion, navigation,
voice, sync, incidents) sits behind a port, so providers swap with a single new
adapter and the iOS rewrite reuses the entire `core/` layer.

## Setup

```bash
npm install
cp .env.example .env.local   # add your Google Maps key (optional for dev)
npm run dev
```

The app runs without an API key — search and the map view show clear "set the
key" fallbacks while every other feature (tracking, stats, history, export,
weather) works fully.

## Scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start dev server |
| `npm run build` | Type-check + production build |
| `npm run preview` | Preview the build |
| `npm run lint` | ESLint (strict, type-checked) |
| `npm run test` | Vitest (44 tests) |
| `npm run format` | Prettier write |
| `npm run cap:sync` | Build + sync the native (Capacitor) project |

## Testing

Domain logic is covered by fast, deterministic unit tests (no network, no real
IndexedDB): geo math, trip stats (incl. gap handling), the journey state
machine, the tracking service (via fake adapters), route progress, weather-code
mapping, analytics series/segments, trip export serializers, and the sync queue.

## Deployment (GitHub Pages)

`.github/workflows/deploy.yml` lints, tests, builds, and deploys on push to
`main`.

1. Repo **Settings → Pages**: source = GitHub Actions.
2. Add secret `VITE_GOOGLE_MAPS_API_KEY`.
3. For a project page (`https://user.github.io/<repo>/`), add repo variable
   `VITE_BASE` = `/<repo>/`.

> **API key note:** On a static host the Maps key is visible in the browser and
> cannot be hidden. Restrict it in Google Cloud Console (HTTP referrers + API
> restrictions + quotas). This is the correct, expected mitigation.

## Native app (Capacitor) — background tracking

The same `dist/` build is wrapped natively. Background-while-locked tracking on
Android comes from a foreground-service plugin, surfaced through
`CapacitorGeoAdapter` (implements the same `GeoPort` as the web adapter), and the
platform-aware `createGeoAdapter()` picks the right one automatically.

```bash
npm i @capacitor-community/background-geolocation
npm i -D @capacitor/android @capacitor/ios
npm run build
npx cap add android        # and/or: npx cap add ios
npm run cap:sync
npm run cap:open:android
```

## Known platform limitations (by design)

- **No true background GPS in a browser** — tracking pauses when the tab is
  backgrounded or the screen locks. Handled honestly via the Screen Wake Lock,
  a Page-Visibility "interrupted" state, and route-segment breaks across gaps.
  Background-while-locked is provided by the Capacitor (Android) and future iOS
  CoreLocation builds.
- **No offline Google map tiles** — caching them violates Google's ToS. Offline
  *tracking* works fully and completed trips queue in a local sync outbox;
  offline *maps* require the OSM/MapLibre provider (planned).
- **No incident data** (traffic lights, accidents, potholes, floods, etc.) is
  available via browser APIs. These layers exist as interfaces marked
  "Currently unavailable — future provider required." No data is ever fabricated.

## Roadmap

Phases 1–10 complete: spec, UI/UX system, scaffold, tracking engine, navigation,
dashboard, offline, history, analytics, optimization/testing/deploy.

Next: OSM/MapLibre offline-map provider, real cloud-sync backend, crowdsourced
incident reporting, additional vehicle types, and the native iOS app.

> A production deploy should add raster PWA icons (`pwa-192.png`, `pwa-512.png`)
> to `public/` and reference them in the manifest; the SVG icon ships by default.
