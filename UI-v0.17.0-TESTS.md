# v0.17.0 validation report

## Executed locally
- TypeScript compilation + production Vite build: PASS.
- Git diff check and protected source checks: see local command results.
- Source review: four tabs, list default, three sheet states, POI swipe/next/close,
  native walking entry, teal route and GPS marker, EN/ES shell, version only in About.
- GitHub base/backup and isolated branch verified.

## Pending interactive validation
The installed Chromium launcher could not locate its browser binary; the cloud
browser could not connect to the local development preview. Therefore screenshots,
390px browser layout, gesture/keyboard interactions, real GPS arrival, actual map
tiles, live audio, and dark-mode appearance have not been independently verified.
Do not treat any pending test as passed.

An optional Playwright smoke harness is supplied in scripts/test-simple-ui.cjs.
Run in a development environment with Playwright and its Chromium browser:
`npm run dev -- --host 127.0.0.1 --port 4173` in one terminal,
then `node scripts/test-simple-ui.cjs` in another. It uses simulated Venice GPS
and a stub pedestrian route, not a real-world navigation test. Output is written
to screenshots/. Before production merge, also test on a real iPhone with live
GPS, route provider, actual offline cache and screen-locked narration.
