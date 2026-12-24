# Phase 0 — Baseline and core separation

Captured 24 December 2026 against commit `699a911` + Phase 0 changes. Everything below
was produced by `node tools/baseline.cjs` from the same seed (671), the same viewport
(1366×768), the same toss call and the same camera, in the standalone build
`Powerplay-International.html`.

## 1. What changed

| Change | Location |
| --- | --- |
| Renderer statistics accessor (draw calls, triangles, geometries, textures, programs, pixel ratio, buffer size) | `src/scene.js:2179` (`stats()`), returned at `src/scene.js:2199` |
| Cinematic post pass reports the scene-pass counts (renderer.info only holds the last pass) | `src/television.js:76` (`stats: () => lastScene`) |
| Read-only diagnostics hooks for the harness | `src/main.js:3763` (`window.__ppStats`), `src/main.js:3764` (`window.__ppGraphics`) |
| Baseline capture/benchmark tool | `tools/baseline.cjs` (new) |
| Captures and raw numbers | `docs/baseline/*.jpg`, `docs/baseline/metrics.json` |
| Core separated from rendering (no visible change) | `src/core/`: `physics.js`, `traits.js`, `cricket.js`, `feel.js`, `running.js`, `review.js`, `superOver.js`, `simulation.js`, `league.js`, `awards.js`, `cameras.js`, `controls.js`, `commentary.js`, `highlights.js`, `parody.js`, `data.js` |
| Seeded deterministic random source for core | `src/core/rng.js` (new); `cricket.js`, `commentary.js`, `simulation.js` now call `coreRandom()` |
| Verify harness fix: the 3D coin flip resolves over driven frames | `verify.cjs` `startMatch` drives the flip before choosing bat/bowl |

`core/` contains no Three.js and no DOM access. The default RNG stream still delegates
to `Math.random` (so existing tests that stub it are unchanged); calling
`setCoreSeed(seed)` gives a reproducible mulberry32 stream.

## 2. Baseline captures (same seed / camera)

| Tier | Ready / run-up | Contact |
| --- | --- | --- |
| Eco | `docs/baseline/eco-ready.jpg` | `docs/baseline/eco-contact.jpg` |
| Balanced | `docs/baseline/balanced-ready.jpg` | `docs/baseline/balanced-contact.jpg` |
| Cinematic | `docs/baseline/cinematic-ready.jpg` | `docs/baseline/cinematic-contact.jpg` |

## 3. Numbers

Renderer: headless Chrome on **SwiftShader (CPU WebGL)**. The frame-time column is the
wall-clock cost of driving 90 synchronous game frames (`requestAnimationFrame` stub,
16.7 ms steps). It measures JS + software raster submission and is **not** a hardware
frame rate. **[VERIFY on real devices]**

| Tier | Ready: calls | Ready: triangles | Flight: calls | Flight: triangles | Geometries | Textures | Programs | Buffer | Frame (software) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | ---: |
| Eco | 230 | 120,018 | 174 | 99,876 | 167 | 53 | 18 | 1012×569 (ratio 0.741) | 2.85 ms |
| Balanced | 38 | 37,842 | 64 | 54,396 | 167 | 54 | 22 | 1366×768 (ratio 1.0) | 7.60 ms |
| Cinematic | 233 | 117,976 | 153 | 85,378 | 169 | 56 | 36 | 1366×768 (ratio 1.0) | 16.84 ms |

Observations:
- Eco renders at a lower internal resolution and with no shadow map; its draw-call count
  is higher in the ready view (230 vs 38 on Balanced) because Balanced's shadow-map pass
  is not re-rendered every frame while Eco submits every object every frame.
- Cinematic adds a depth/AO/bloom/grading post pass (one extra call, 233→ vs 38 on
  Balanced) and 14 extra shader programs.
- Both Balanced and Cinematic were clamped to a 1.0 pixel ratio at 1366×768 because the
  measured `devicePixelRatio` in headless Chrome is 1.

### File sizes (KB)

| File | Size |
| --- | ---: |
| `Powerplay-International.html` (standalone, offline) | 6,877 |
| `dist/index.html` | 11 |
| `dist/app.css` | 99 |
| `dist/app.js` | 3,616 |
| `src/assets/player.glb` | 90 |
| `src/assets/pavilion.glb` | 36 |
| `src/assets/stands.png` | 49 |

## 4. What is still weak (baseline)

- `player.glb` is 1,936 triangles / 8 joints and covers only torso, arms and thighs;
  heads, pads, shins, boots, gloves and bats remain procedural primitives
  (`tools/make-assets.mjs`, `src/actors.js`). This is the main fidelity gap.
- No image-based lighting; lighting is a hemisphere + directional key light.
- No WebGL 2 fallback exists (`render-2d/` is not built yet).
- The software frame timings cannot validate the 60 fps HD / 30 fps lite targets.

## 5. Verification after Phase 0

- `npm test` — 93/93 pass.
- `node verify.cjs` — exit 0, zero page errors (standalone build).
- `node tools/baseline.cjs` — exit 0, zero page errors on all three tiers.
- No visible change: the packaged game, menus, HUD and 3D output are unchanged by the
  `core/` move; only import paths changed.

## 6. Open [VERIFY] items carried forward

- Hardware frame rates per tier (need a real GPU).
- Motion-timing assumptions listed in `docs/reference-study.md`.
