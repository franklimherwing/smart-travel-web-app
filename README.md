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
