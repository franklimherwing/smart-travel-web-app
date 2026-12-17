# Smart Travel AI

A mobile-first GPS self-guided tour Progressive Web App. The product vision is: **Google Maps meets a museum audio guide meets an AI local guide.**

## Phase 1 — PWA Foundation

This branch establishes:
- React + TypeScript + Vite
- Tailwind CSS foundation
- Leaflet + OpenStreetMap
- Live browser GPS with accuracy ring
- Rome demo with 8 historical POIs
- Map-first mobile UI
- Installable PWA manifest and service worker
- Offline shell caching
- Accessible 48px+ primary tap targets

## Run locally

```bash
npm install
npm run dev
```

For a production build:

```bash
npm run build
npm run preview
```

Geolocation requires HTTPS in production (localhost is allowed during development).

## Architecture

- `src/components/map` — map presentation and map behavior
- `src/data` — seed POI data
- `src/hooks` — browser sensor hooks
- `src/types` — shared domain types
- `public/manifest.webmanifest` — PWA metadata
- `public/sw.js` — offline app-shell caching

## Roadmap

Phase 2 adds POI detail sheets, proximity content/audio, and IndexedDB-backed offline tour content. Phase 3 connects the AI guide, voice, streaming responses, citations, and camera/vision. Phase 4 adds route generation, turn-by-turn guidance, AR, and gamification.

## Privacy

Location is read directly from the browser and is not uploaded by this Phase 1 implementation.


## v0.4.0 — AI Guide & Natural Voice

The local development app now supports:
- Natural AI-generated tour narration through the OpenAI Audio Speech API
- Conversational Ask AI guide through the OpenAI Responses API
- Search across the current demo destination
- 30-minute four-stop tour generation
- Walking directions through Google Maps
- Automatic arrival narration when Audio Mode is enabled
- Rome, Guatemala City, and Zacapa demo destinations

### Enable AI voice and Ask AI locally

1. Create an OpenAI API key at https://platform.openai.com/api-keys
2. In the project folder, create a file named `.env.local`
3. Add:

```
OPENAI_API_KEY=your_key_here
```

4. Never commit or share `.env.local`. It is ignored by Git.
5. Restart the development server after adding or changing the key:

```bash
npm run dev
```

The API key stays server-side. The browser calls the local `/api/tts` and `/api/guide` endpoints instead of receiving the key.

## Simple UI v0.17.0 — 2026-12-16

This release is isolated on `simple-ui-v0.17.0`. It is based on the verified
v0.16.8 release (`0bc8ffad0b94b86c4b7bd6f74e8df20d0bf5e25a`). The
GitHub backup commit **41279d1b897e80b6a62608391d0e7769c4a21b36** has
the same source tree. The full local snapshot folder is
`smart-travel-ai-BACKUP-v0.16.8-before-simple-ui-2026-12-16`
(local backup commit `fa763a37b67252faa66af9c0d6703e90abc842c0`).

### Roll back

1. **Git:** run `git checkout main` (or `master` for a repository using
   that default), or `git checkout 41279d1b897e80b6a62608391d0e7769c4a21b36`.
   The backup has exactly the pre-upgrade v0.16.8 source. Build/deploy from that
   commit if a previous release must be restored.
2. **No Git:** keep the backup archive untouched. Remove only the new working
   folder, extract the backup archive to a clean folder and redeploy that version.
   With this Git project, a full backup folder was created instead of a ZIP.
3. **Cloudflare:** Workers & Pages → your app → Deployments. Select the previous
   successful v0.16.8 deployment and redeploy/roll back to it. Do not delete the
   previous deployment. Confirm the application loads and the About version
   is correct. If required, reload the app to activate its service worker.

### Design notes

- Today defaults to List; Map uses the same itinerary with the adjustable sheet.
- Native walking routes use the existing GuidedWalk component directly from GO.
- General POI records do not contain price fields; prices are shown only for
  actual private itinerary records. Unknown prices are not invented.
- English and Spanish are the existing global languages. Portuguese remains
  available for private itinerary cards and walking through More → Language.
- Real landmark photos use the existing landmark-photo hook where available.
- GPS, routing, automatic nearby narration, datasets, translations, route cache
  algorithms and itinerary persistence implementation remain unchanged.
- See `UI-v0.17.0-CHANGED-FILES.txt` and `UI-v0.17.0-TESTS.md`.

## Map-first v0.19.0 — backup and rollback (2026-12-16)

The currently deployed app displayed **v0.17.0** in More → About. Preserve its exact source at commit `8d80dd34d30b0d4c3ec67b4248270a9f200c8b86` (Cloudflare deployment `e64accf2`). The branch `backup-v0.17.0-before-map-first-2026-12-16` records the same application code with this rollback note. All upgrade changes belong only on `map-first-v0.19.0`.

- Git: `git checkout 8d80dd34d30b0d4c3ec67b4248270a9f200c8b86` (exact original release), or check out `backup-v0.17.0-before-map-first-2026-12-16`; rebuild and deploy when needed. Do not overwrite or reset main.
- Cloudflare: Workers & Pages → smart-travel-web-app → Deployments → promote the previous successful version `e64accf2` to 100%; reload and check More → About.
- For a non-Git copy: restore the untouched backup ZIP into a separate clean folder, build and redeploy. This repository uses Git, so the complete historical source tree is the backup.

### v0.19.0 design and open data

See [MAP-FIRST-v0.19.0.md](MAP-FIRST-v0.19.0.md) for map-first behavior, source and license rules, offline data refresh, and test procedure. Release readiness requires verifying the actual generated Venice pack and the production preview; a successful UI-only build does not prove the data target was met.

## v0.19.1 iPhone layout and AI Camera (2026-12-16)

Backup: `backup-v0.19.0-before-iphone-camera-2026-12-16` at commit `bb409822e29857d3ccad3834751dc64d5fd96238` (Cloudflare version `84b2ad11`). Work only on `iphone-camera-v0.19.1`; main and the previous release branch are unchanged. Git rollback: check out the backup branch or the exact commit above. Cloudflare rollback: Worker → Deployments → promote `84b2ad11` to 100%.

- Home is the default mapped screen with the itinerary preview. My itinerary shows an expanded sheet; the imported/private itinerary remains accessible from it. Near Me lowers/expands by tap or vertical drag. Header and controls use safe-area insets, no horizontal overflow.
- Home's 30-minute quick tour uses nearby sights/parks and a conservative straight-line estimate with approximate five-minute visits. Actual route time may differ. The existing curated routes and 260-record Venice pack are preserved.
- AI Camera accepts a phone photo or gallery image, previews/resizes to JPEG on-device (removing original EXIF), and only uploads when Analyze is pressed. It uses the existing Cloudflare `OPENAI_API_KEY` with the image-capable GPT-4.1 mini Responses API; no new API account or key. User-initiated analysis uses internet and incurs the existing provider's usage charges. It sends a resized photo, optional question, selected city and language; no GPS coordinates. The app does not intentionally retain photos or API responses; OpenAI's own retention policy may apply. Each request is capped and uses `store:false`; an in-memory per-isolate rate limiter is best effort, not an account-level quota. For public access at scale, configure Cloudflare WAF/account rate limiting.
- Actual camera permission, HEIC decoding, and safe-area rendering on iPhone need on-device verification.

## v0.20.0 main screen (2026-12-16)

**Backup before modification:** original production source at commit
`d64884c43c3590f4c3aa26cedffe31ae8c862733`; backup branch
`v0.19.1-backup` and new isolated branch `v0.20.0-main-screen`.
The original source is already committed. A verified full local ZIP
`smart-travel-ai-backup-v0.19.1-2026-12-16.zip` was made before editing
(SHA-256 `188304cf134a7344dabf3a0722df2c47a610919302f8497558387b1f2bcf604e`).
The GitHub connector can preserve a branch at the exact original commit; it
does not expose a Git tag creation method. The backup branch is not a tag.

Rollback:
1. Cloudflare → Workers & Pages → smart-travel-web-app → Deployments →
   promote version **22af8484** to 100%; reload and verify v0.19.1.
2. Git: `git checkout d64884c43c3590f4c3aa26cedffe31ae8c862733` or
   `git checkout v0.19.1-backup`. Build and redeploy if needed. Do not reset main.
3. No-Git: extract the untouched ZIP in a clean folder and deploy that build.
   Preserve browser storage to retain personal itineraries and completion.

Home is the full light map, with a radius exactly 4,828.032 metres and a
maximum of 12 collision-tested labels. Menus are opt-in. The GPS re-center
fits the same radius. Tour estimates are calculated from the pedestrian
routing service and include five minutes per stop. If routing fails, no
synthetic route is displayed. Nearby can use the routing service's distance
table; when absent, an explicitly approximate distance is shown.
No paid service is invoked by automatic nearby narration: free device voice
is used when no pre-recorded file exists. Existing optional, user-initiated
AI Camera/chat still require internet and may use the owner's existing paid
API, separate from automatic data/routing. Core and lazy walk assets are
pre-cached for offline use, but new uncached routes and map tiles may need
internet. Existing personal itinerary records, 60 m GPS threshold and
localStorage keys are preserved. Completion of explore stops is now saved
separately. Seven curated Venice features include three-language offline
stories and source attribution. The original 260-POI Venice OSM bundle is
unchanged; other cities' full data packs, verified Commons photo coverage,
full PT UI and pre-recorded audio for every POI are not complete.

## v0.20.1 — Street-level Home & GPS (2026-12-16)

Backup before changes:
- Production v0.20.0: Cloudflare version `7644b7f2` at commit
  `0858ea9cba6c8073f28aa69280f428e43c7caf99`.
- Exact backup branch `v0.20.0-backup`. Full verified ZIP
  `smart-travel-ai-backup-v0.20.0-2026-12-16.zip` (SHA-256
  `9c922733472d2a4838d95a403b6f86a5dc674857375fbdcf26a690db4b241729`).
- Work only on `v0.20.1-street-zoom`. To roll back, promote Cloudflare
  version 7644b7f2 to 100%, or check out v0.20.0-backup and redeploy.
  Preserve browser data; no storage key migration is required.

Home and GPS recenter now use Leaflet zoom 17, including the first GPS fix
and a city-centre fallback when location is denied. Selecting a city or
tapping Home resets to street zoom. A GPS watch update does not override
manual pan/zoom. The 4,828.032 m discovery radius remains unchanged:
the circumference is naturally outside a close-up viewport but is
visible when zoomed out. No GPS coordinates are stored by the viewport.
Near Me explicitly requests destination columns from the foot routing
table and, if a route is missing, tries at most six closest places through
the rate-limited pedestrian-route service and existing cached routes.
Other distances remain marked approximate. The Home-screen PWA icon PNG
sizes are generated at build time from the existing SVG and cached with
the app. This is not a full offline map/audio release or additional city
data pack. Existing app content and completion keys remain intact.

Run `node scripts/test-street-zoom.cjs`,
`node scripts/test-radius-routing.cjs`, and
`node scripts/test-iphone-camera.mjs`, then build with `npm run build`.
The browser smoke script `scripts/test-main-screen.cjs` requires Playwright
and a Chromium executable; actual device GPS and installed PWA should
also be checked on an iPhone.

## v0.20.2 — backup and rollback (2026-12-16)

- Previous release: v0.20.1, commit `a9ccc6bf0d702148f15a98d1cb37e7af2080f91d`.
- Backup branch: `v0.20.1-backup`; upgrade branch: `v0.20.2-kids-walking`.
- Full project ZIP: `smart-travel-ai-backup-v0.20.1-2026-12-16.zip`; SHA-256 `88d5724523e6b572c8f30703f4815288ca312bd55831423b18fff0608b5f4eb2`. Archive integrity checked before edits.
- Git rollback: check out the backup branch (or exact commit), then build/deploy that revision.
- ZIP rollback: extract the untouched backup into a clean folder and redeploy; preserve the current folder separately.
- Cloudflare rollback: Workers & Pages → smart-travel-web-app → Deployments → promote previous Worker version `a52ee6f6-0319-4a7a-b900-321db672ded0` to 100%.
- Home/GPS zoom is 15 (two levels wider); discovery still uses exactly 3 miles. Kids Mode is optional and persistent. Minimize keeps the live walk mounted; Close asks for confirmation and retains completed stops.
- Existing bundled Venice records are unchanged. Location is never simulated in production. Live routing requires connectivity unless a route is cached, and narration depends on installed voice/audio support.

## v0.24.0 — family and voice upgrade (2026-12-17)
The available baseline was v0.20.2 (not v0.23). Backed up **before** editing:
- Git baseline: `7f76b41107aeb924c1a5909c9a9329aad2a877e0`.
- Backup branch: `v0.20.2-backup-before-v0.24.0`.
- Upgrade branch: `v0.24.0-family-voice`.
- Full ZIP: `smart-travel-ai-backup-v0.20.2-2026-12-17.zip` in the project Library (SHA-256 `a3ac33306c47d702116e8fdc51b4e1ce9307d1d8db62826c1c0eb655389951a1`).
- Cloudflare previous production deployment: `ecd19c5a` (short ID).
Rollback: In Cloudflare Workers & Pages > smart-travel-web-app > Deployments, redeploy the previous successful production deployment. Alternatively check out the backup branch, or unzip the untouched backup into a clean directory, build and redeploy. Never replace the backup branch. Existing localStorage progress keys remain unchanged.
Limitations: Kids skin styles real OSM tiles and actual landmark pins; it is not a custom city-wide illustrated vector map. Local device speech is usable where installed; iOS lock-screen playback and audio ducking are not guaranteed. Offline cache includes bundled guide files and saved routes, not bulk third-party map tiles, all photos or pre-generated voice. No public live-tour tracking, photo viewpoints or crowd feed added. Unverified prices/hours are hidden. The accessibility setting is a reminder, not step-free routing.

### v0.24.0 GO / sound / units hotfix rollback (2026-12-17)
- Backup branch: `v0.24.0-backup-before-go-sound-miles-2026-12-17`, commit `dd07c5a5cc93b0d320c185531daf7c96de6234c8`.
- Backup ZIP: `smart-travel-ai-backup-v0.24.0-before-go-sound-miles-2026-12-17.zip`. SHA256 a1dc201b5898a7c8bb95d3c220e3f5b13b2e7dc7767c523c05386f34ee23b787.
- Git: checkout the backup branch or the commit above; deploy that exact snapshot. Do not overwrite main.
- ZIP: retain the backup intact; unpack into a new folder, install dependencies, build and redeploy.
- Cloudflare Workers & Pages → smart-travel-web-app → Deployments: redeploy the previous successful version (2ecb51f2).
- The public display version intentionally remains v0.24.0; internal asset cache revision is go3.
- Map and routes use free OSM/OpenFreeMap/MapLibre sources. The vector map needs its source available; an offline/cached basic map is the fallback. Device output routing, silent mode and locked-screen speech depend on iOS; do not infer playback success from UI alone.

English prerecorded fallback: offline-generated guide-ready prompt and eight source-attributed existing stories (Venice and Vienna), included in the offline download. Other places and ES/PT rely on device speech; no paid speech API. Rebuild recordings with node scripts/write-guide-audio.mjs and FFmpeg with libflite.
