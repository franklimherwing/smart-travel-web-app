# Map-first v0.19.0

The production backup is recorded in README. This branch is isolated from main.

## Layout
- Today is a map (not a list). Collapsed sheet includes next stop and GO; title/handle expands, drag up/down or keyboard activation changes state. Half/full show tour and itinerary actions.
- Nearby pins are ranked by distance and clustered on zoom-out; itinerary pins are numbered and kept above nearby pins. Map view exposes category filters, Near Me pairs a map with a distance-ranked list. Maximum 50 POI pins. GPS retry, zoom, recenter: all in-app.
- Light default; explicit existing dark preference retained. Home itinerary line is dashed and labeled as a straight-line estimate when no verified walking geometry is present. Existing in-app guided walking, arrival at 60m with sufficient accuracy, offline route cache, and navigation remain. Map tiles and requested OSRM routing still require connectivity when not already cached.
- Map/nearby discovery now uses bundled catalog data; automatic Wikipedia/online nearby discovery is not invoked. Existing private itinerary, user city picker, browser narration and explicit AI features remain. Live AI is not a data-source dependency for the city bundle.

## Free data pipeline (Venice first)
`npm run data:refresh` (explicit refresh; normal builds use the versioned snapshot) queries a Venice city bounding box from Overpass, ranks named and useful amenity records, deduplicates within 50m, preserves existing curated IDs, and selects up to 260 entries. It requires >=40 sights and >=50 food/coffee entries before replacing its previous snapshot. OpenStreetMap ODbL attribution and individual object links are embedded. If network is unavailable, the build keeps its previous checked-in data, never fabricates places. Use `REQUIRE_VENICE_PACK=1 npm run data:refresh` to enforce refresh success; `SKIP_CITY_REFRESH=1` for offline builds/tests.

- Wikivoyage listing metadata is matched by name; prices/hours are copied only when present and supported. No travel article prose is copied.
- Wikidata CC0 structured facts (date, architect, height, heritage when present) are converted to short original text. Wikipedia article links are retained when explicitly mapped; missing facts are not guessed. Narrative length depends on the verified data; richer editorial stories require research.
- Wikimedia Commons images must identify a CC0, CC BY or CC BY-SA license; only qualifying WebP files at <=800px and <150KB are included. Attribution is shown in cards. Missing verified photos display a neutral category illustration.
- Open-Meteo weather and sunset are a date-stamped build-time snapshot; not a current forecast after its date. GeoNames is optional and requires a free `GEONAMES_USERNAME` (no proprietary or paid source). Other cities keep their existing datasets; Venice is the first city to expand.
- `public/city-packs/venice/manifest.json` lists bundled photos; the service worker caches them plus the application JS. Map tiles/routing provider are separate, not bulk-downloaded. OSM tile usage policy applies. The data refresh is not run by the browser.

## Testing
`SKIP_CITY_REFRESH=1 npm run build` passed TypeScript and Vite. `scripts/test-map-first.cjs` describes a 390px mobile simulation using Playwright and mocked routing; an actual device test remains necessary for GPS and lock-screen playback. Run with a local preview running and a supported Chromium executable, e.g. `CHROMIUM_PATH=/path/to/chrome node scripts/test-map-first.cjs`.

## Preview verification and release gate (2026-12-16)
- The first two Cloudflare preview builds succeeded, but neither fetched the Venice catalog: the primary Overpass call failed and its public mirror returned a non-JSON response. The checked-in pack is empty, so the preview shows the three existing curated Venice stops only. Do not promote this as the full upgrade until the verified inventory is bundled.
- If the build network cannot reach Overpass, a trusted, freshly exported Overpass JSON file may be supplied with `OVERPASS_FILE=/path/to/venice-overpass.json REQUIRE_VENICE_PACK=1 npm run data:refresh`. Review the generated catalog and photo licenses, commit the generated TypeScript, manifest, and permitted WebP assets on this branch, and rerun the build with `SKIP_CITY_REFRESH=1`. Do not use fabricated or unlicensed records.
- Browser preview checks: Today opens on the map; collapsed/half/full sheet buttons; place details, Next and Close; in-app walking screen and manual arrival; map and Near Me filters; English/Spanish menu switching; dark AI welcome message readability. Location permission was unavailable, so live GPS arrival and iPhone lock-screen playback are unverified. The 390px automated test is provided but could not run because the local Chromium executable was unavailable; desktop preview was 480px wide.
- Two high-severity dependency audit findings were reported by Cloudflare; review and remediate before promotion.

## Catalog release snapshot (2026-12-16)

The earlier empty-pack gate above is resolved: the official Overpass Turbo export contained 4,502 source elements (OSM base timestamp 2026-12-16T12:16:08Z). The committed offline bundle contains 260 distinct selected places: 110 sights/parks, 130 food/coffee/gelato/markets and 20 practical amenities. Existing curated itinerary records remain unchanged. The build uses this committed snapshot rather than overwriting it with a partial remote refresh. Reproduce the OSM-only import with `OSM_ONLY=1 OVERPASS_FILE=/path/to/export.json REQUIRE_VENICE_PACK=1 npm run data:refresh`. Source records and attribution are ODbL 1.0; see individual links and https://www.openstreetmap.org/copyright.

The network-dependent enrichment did not run successfully. This snapshot has no newly downloaded Commons photographs, weather or GeoNames data; no unsourced price/opening status or historical facts were invented. These remain follow-up enrichment items, including full 120–180 word editorial stories. OSM place names, categories and available metadata work offline.

Dependency remediation: Vite 8.4.4 and source-map-js 1.3.0 installed via npm audit fix (no force); TypeScript/Vite production build passes and npm audit reports zero vulnerabilities.
