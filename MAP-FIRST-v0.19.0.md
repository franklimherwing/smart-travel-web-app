# Map-first v0.19.0

The production backup is recorded in README. This branch is isolated from main.

## Layout
- Today is a map (not a list). Collapsed sheet includes next stop and GO; title/handle expands, drag up/down or keyboard activation changes state. Half/full show tour and itinerary actions.
- Nearby pins are ranked by distance and clustered on zoom-out; itinerary pins are numbered and kept above nearby pins. Map view exposes category filters, Near Me pairs a map with a distance-ranked list. Maximum 50 POI pins. GPS retry, zoom, recenter: all in-app.
- Light default; explicit existing dark preference retained. Home itinerary line is dashed and labeled as a straight-line estimate when no verified walking geometry is present. Existing in-app guided walking, arrival at 60m with sufficient accuracy, offline route cache, and navigation remain. Map tiles and requested OSRM routing still require connectivity when not already cached.
- Map/nearby discovery now uses bundled catalog data; automatic Wikipedia/online nearby discovery is not invoked. Existing private itinerary, user city picker, browser narration and explicit AI features remain. Live AI is not a data-source dependency for the city bundle.

## Free data pipeline (Venice first)
`npm run data:refresh` (also runs prior to `npm run build`) queries a Venice city bounding box from Overpass, ranks named and useful amenity records, deduplicates within 50m, preserves existing curated IDs, and selects up to 260 entries. It requires >=40 sights and >=50 food/coffee entries before replacing its previous snapshot. OpenStreetMap ODbL attribution and individual object links are embedded. If network is unavailable, the build keeps its previous checked-in data, never fabricates places. Use `REQUIRE_VENICE_PACK=1 npm run data:refresh` to enforce refresh success; `SKIP_CITY_REFRESH=1` for offline builds/tests.

- Wikivoyage listing metadata is matched by name; prices/hours are copied only when present and supported. No travel article prose is copied.
- Wikidata CC0 structured facts (date, architect, height, heritage when present) are converted to short original text. Wikipedia article links are retained when explicitly mapped; missing facts are not guessed. Narrative length depends on the verified data; richer editorial stories require research.
- Wikimedia Commons images must identify a CC0, CC BY or CC BY-SA license; only qualifying WebP files at <=800px and <150KB are included. Attribution is shown in cards. Missing verified photos display a neutral category illustration.
- Open-Meteo weather and sunset are a date-stamped build-time snapshot; not a current forecast after its date. GeoNames is optional and requires a free `GEONAMES_USERNAME` (no proprietary or paid source). Other cities keep their existing datasets; Venice is the first city to expand.
- `public/city-packs/venice/manifest.json` lists bundled photos; the service worker caches them plus the application JS. Map tiles/routing provider are separate, not bulk-downloaded. OSM tile usage policy applies. The data refresh is not run by the browser.

## Testing
`SKIP_CITY_REFRESH=1 npm run build` passed TypeScript and Vite. `scripts/test-map-first.cjs` describes a 390px mobile simulation using Playwright and mocked routing; an actual device test remains necessary for GPS and lock-screen playback. Run with a local preview running and a supported Chromium executable, e.g. `CHROMIUM_PATH=/path/to/chrome node scripts/test-map-first.cjs`.
