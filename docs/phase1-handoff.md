# Phase 1 Asset & Audio Handoff Guide

Everything code-side is already built, validated, and wired to accept drop-in assets:
- Core engine: `src/core/` (18 files, zero Three.js/DOM, seeded deterministic RNG)
- Lite build: `dist/` + `Powerplay-International.html` (6.88 MB offline)
- HD stage: `dist-hd/` (11 players LOD0+LOD2, `lockFeet()`, `Day`/`Dusk`/`Floodlit`, live aim, Drive/Pull/Block, Ball Track, Slow-Mo, synthesized SFX)
- 2D fallback: `dist-2d/` (30 KB zero-WebGL Canvas 2D)
- Automated GLB checker: `node tools/validate-hd-glb.mjs`
- Licence ledger: `ASSETS.md`

Use this checklist whenever you are ready to replace the graybox prototype assets with final sculpted characters, motion-capture animations, or recorded audio.

---

## 1. Character Rig Export Spec (`src/assets/hd/player-lod{0,1,2}.glb`)

| Property | Spec |
| --- | --- |
| Format | glTF 2.0 binary (`.glb`), Y-up, meters, origin between heels |
| Height & Facing | 1.80 m adult athlete, T-pose facing `+Z` |
| LOD0 | 12,000–28,000 tris (target 18–24k), <= 8 MB, 48–52 bones, all 9 clips |
| LOD1 | 2,000–10,000 tris (target 5–7k), <= 4 MB |
| LOD2 | 500–3,500 tris (target 1.2–2.2k), <= 2 MB |
| Required Material Slots | `skin`, `shirt`, `trousers`, `pads`, `helmet`, `gloves`, `boots`, `willow` |
| PBR Maps | Metallic-Roughness: BaseColor (tint-neutral white where team colour multiplies), Normal (tangent-space), ORM (AO/Roughness/Metalness) |
| Rigid Weighting | Weight `helmet`, `willow`, and outer `pads` plates rigidly to their parent bone to prevent tearing |
| Key Bones Used by Runtime IK | `upperArmL`, `foreArmL`, `handL`, `upperArmR`, `foreArmR`, `handR`, `bat`, `footL`, `footR`, `toeL`, `toeR` |

### Required Clips on `player-lod0.glb` (30 fps)
`RunUp`, `Gather`, `Delivery`, `FollowThrough`, `Stance`, `FrontDrive`, `BackPull`, `Block`, `KeeperTake`

---

## 2. Phone-Video Capture Shot List (if using markerless mocap)

Record on a tripod at **60 fps** (or 30 fps minimum), full body head-to-toe inside frame, uncluttered background, even lighting, **45° three-quarter front angle**:
1. **Fast bowler** (6–8 s): 4-stride run-up -> gather -> delivery stride -> follow-through.
2. **Batter front-foot drive** (4 s): stance -> trigger press -> stride forward -> swing -> high follow-through -> hold.
3. **Batter back-foot pull** (4 s): stance -> rock back -> horizontal pull -> finish.
4. **Batter forward block** (3 s): stance -> soft hands downward block -> hold.
5. **Keeper crouch & take** (4 s): crouch -> rise/glove take straight, left, and right.

`[VERIFY]` Confirm export & public-repo redistribution terms of whichever markerless mocap tool you choose, and log it in `ASSETS.md`.

---

## 3. Recorded Audio Drop-In (`src/hd/audio.js`)

Replace synthesized `playCue()` bodies in `src/hd/audio.js` with decoded `AudioBuffer` clips (WAV/OGG/MP3, mono SFX, stereo crowd bed):
- `release` (short clothing/air whoosh)
- `bounce` (leather seam thud on dry turf)
- `bat` (layered middle / edge / thick-edge willow crack + crowd swell)
- Record source and licence in `ASSETS.md` before committing.

---

## 4. Swap & Verify Commands

After replacing files in `src/assets/hd/`:

```bash
node tools/validate-hd-glb.mjs
npm run build
npm test
node verify.cjs
```

All four must pass with exit code `0`.
