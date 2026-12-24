# Phase 1 — HD delivery stage (the gate)

Built 24–25 December 2026. Scope: **one bowler, one batter, one keeper, one ground**, HD build
(`dist-hd/`). The standalone build `Powerplay-International.html` is untouched and still passes.

## Before / after

| | File |
| --- | --- |
| Before (standalone lite delivery, 48 frames @ 30 fps) | `docs/media/lite-delivery-before.mp4` · `.gif` |
| After (HD delivery stage, 191 frames @ 30 fps) | `docs/media/hd-delivery-after.mp4` · `.gif` |
| HD stills | `docs/hd/hd-{runup,gather,delivery,flight,contact,follow,boundary,closeup}.jpg` |

Both clips use the same 1280×720 viewport and the same seeded random stream (seed 671).

## What is new

### Asset — original, code-authored skinned humanoid
`tools/make-hd-player.mjs` (563 lines, run with `node tools/make-hd-player.mjs`) builds:

| LOD | Triangles | Size | Notes |
| --- | ---: | ---: | --- |
| LOD0 | 18,768 | 640 KB | full body, pads, gloves, boots, helmet, bat; fingers on LOD0 only |
| LOD1 | 3,552 | 184 KB | 55% ring/side detail |
| LOD2 | 1,172 | 53 KB | 30% detail, no fingers |

- **48 bones**: root, hips, 4 spine, neck, head, clavicles/upper arm/forearm/hand per side,
  8 finger bones per hand, thigh/shin/foot/toe per side, pads, gloves, shoulders, helmet, bat.
- Adult proportions (1.80 m), bind pose T-pose, facing +Z.
- 8 PBR material slots: skin, shirt, trousers, pads, helmet, gloves, boots, willow
  (`MeshStandardMaterial`, roughness/metalness per material; colours set per team at runtime).
- Smooth automatic skinning: each vertex blends the two nearest bone segments (inverse-cube
  distance weights), so the mesh deforms without hand-painted weights.
- **9 clips** authored as keyframes: `RunUp` (0.72 s loop), `Gather` (0.4 s), `Delivery` (0.5 s),
  `FollowThrough` (0.95 s), `Stance` (1.2 s loop with trigger), `FrontDrive` (0.9 s),
  `BackPull` (0.9 s), `Block` (0.8 s), `KeeperTake` (0.7 s).

### Runtime — `src/hd/`
- `rig.js` — streams the GLB (LOD0/1/2), clones via `SkeletonUtils`, applies team colours per
  material slot, hides the willow mesh for bowler and keeper (no bat), deterministic `pose(clip, time)`
  and crossfading `play(clip)`.
- `ik.js` — `aimBone`, `solveArmIK` (two-bone analytic IK with a pole vector) and `aimBat`.
  Both arms are solved to two grip points on the bat handle every frame, so **both hands stay on
  the handle**; the bat blade is aimed along the swing direction. At contact the grip point is
  computed from the core ball model: `grip = ballFlight.at − 0.52 × bladeDirection`, so the blade
  meets the simulated contact point exactly.
- `ground.js` — mown outfield, pitch with creases, stumps + bails at both ends, rope, ad boards,
  two crowd tiers, floodlight pylons and sky dome (all original procedural textures).
- `main.js` — the scripted stage, timeline: run-up 0–2.9 s → gather → delivery (release 3.64 s) →
  ball flight from `core/cricket.js` `delivery()` (×1.2 readability scale) → contact at 91.5% of
  flight (`T_CONTACT`) → `resolve()` straight-drive four → follow-through and boundary.
  Director camera: wide run-up → low batting camera locked while reading the ball → side-on
  follow camera after contact. `C` cycles Director/Batting/Side/Behind/Close; `Space` pause;
  `R` restart; LOD dropdown hot-swaps LOD0/1/2.
- `build.cjs:76` builds `dist-hd/` (`app.js` 599 KB + `player-lod0.glb` 640 KB, streamed, no
  single-file limit). `tools/hd-capture.cjs` and `tools/hd-clip.cjs` capture stills and clips.

## Numbers (headless SwiftShader, 1280×720) [VERIFY on hardware]

| Metric | Value |
| --- | ---: |
| Draw calls (HD stage, LOD0 ×3 + ground) | 29–46 |
| Triangles submitted | 60,424 |
| Geometries / textures | 26 / 30 |
| player-lod0.glb / app.js / hd.css / index.html | 640 / 599 / 1.4 / 0.8 KB |

## What is still weak (honest)

1. **The humanoid is stylised, not photoreal.** It is generated from tube/ellipsoid geometry
   with material colours and no texture maps. It reads as a clean low-poly athlete, not a scanned
   or sculpted character. The brief asked for 15–25k triangles: LOD0 is 18.8k ✓, but visual
   density is limited by the absence of a sculpt/normal maps.
2. **Animation is hand-keyed in code**, not captured. The clips have correct timing and readable
   intent, but the arcs are simple; blend quality between clips is limited to the stage's
   scripted hand-offs.
3. **Feet are not yet foot-locked** to the ground: the run-up uses root translation with a
   cycling stride; sliding is small but present. Phase 3 replaces this with foot locking.
4. No motion-capture, no scan-based face/kit textures.
5. [VERIFY] Hardware frame rate — the SwiftShader numbers do not represent a GPU.

## Decision point

The brief said: *if you cannot produce assets of this quality, say so plainly and give an exact
asset list and spec.* This pipeline is fully original and reproducible, but it is the ceiling of
what can be generated in code here. To reach true mid-2000s-console character fidelity the next
step is real sculpted meshes with normal/roughness maps and captured or professional animation
clips retargeted onto this 48-bone rig — the rig, IK, clips naming and stage are ready for that
swap (`player-lod0.glb` is the only asset to replace).
