# Assets and Third-Party Licences

Every asset shipped in this repository is listed below with its origin, licence, and status.
No assets, models, textures, animations, audio, commentary, logos, or branding were extracted
from EA Cricket 07 or Ashes Cricket 2009.

## Code Dependencies (`package.json`)

| Package | Version | Licence | Redistribution Permitted | Purpose |
| --- | --- | --- | --- | --- |
| `three` | `0.174.0` | MIT | Yes | WebGL 2 renderer (`render-lite` / `src/` and `src/hd/`) |
| `@fontsource/inter` | `5.3.2` | SIL OFL 1.1 | Yes | Bundled Inter UI font (500, 700, 900 woff2) |
| `esbuild` | `0.25.12` | MIT | Dev only | Bundler for `dist/`, `Powerplay-International.html`, `dist-hd/` |
| `playwright-core` | `1.58.2` | Apache-2.0 | Dev only | Automated headless browser checks & captures |

## Original In-Repo Generated Assets

| File | Generator / Source | Licence | Status |
| --- | --- | --- | --- |
| `src/assets/player.glb` | `tools/make-assets.mjs` (original code) | Repo original | Lite build rig (1,936 tris, 8 joints) |
| `src/assets/pavilion.glb` | `tools/make-assets.mjs` (original code) | Repo original | Lite build pavilion with baked lightmap |
| `src/assets/stands.png` | `tools/make-assets.mjs` (original code) | Repo original | Lite build baked stands lightmap |
| `src/assets/hd/player-lod{0,1,2}.glb` | `tools/make-hd-player.mjs` (original code) | Repo original | Prototype HD graybox rig (48 bones, 18.8k / 3.6k / 1.2k tris). **Not final sculpted quality** — swap target for Phase 1 sculpted PBR asset. |
| `cover.png` | Repo artwork | Repo original | Home screen hero image |
| Procedural textures (grass, pitch, sightscreens, crowd, LED ribbons, sky) | `src/scene.js`, `src/hd/ground.js` | Repo original | Generated on `<canvas>` at runtime |
| Synthesized audio SFX & crowd bed | `src/audio.js` | Repo original | Web Audio API synthesis (no recordings shipped) |
| Spoken commentary | `src/voice.js` + browser Web Speech API | System API | Uses local OS speech synthesizer when available |

## External / Third-Party Assets Planned for Phase 1–5 (`[VERIFY]` Before Committing)

| Planned Asset | Candidate Source | Licence Check Needed |
| --- | --- | --- |
| Sculpted humanoid base + cricket kit GLB (`player-lod{0,1,2}.glb`) | Blender + MPFB2/MakeHuman CC0 base **or** commissioned work-for-hire | `[VERIFY]` licence of any clothing/accessory packs before adding |
| Cricket bowling/batting/keeper/fielding animation clips | Self-recorded phone video + markerless mocap **or** Blender hand-keyed | `[VERIFY]` mocap tool export & public-repo redistribution terms |
| Recorded bat, pad, stump, glove, crowd audio layers | Original field recordings **or** CC0 / permissive packs | `[VERIFY]` per-file licence before committing |
| Recorded commentary lines | Self-recorded or licensed voice actor | `[VERIFY]` release & redistribution terms before committing |
