# Powerplay Cricket 07

A 3D browser cricket game built with Three.js featuring aerodynamic ball physics, live crease shuffling, 3D hitting arcs with parabolic loft previews, creative shots (`Scoop`, `Helicopter`, `Reverse Sweep`, `Uppercut`), an 8-delivery bowling arsenal with Over/Around the wicket, independent batting & bowling cameras, Powerplay-enforced field editing, interactive Catch QTE, byes & overthrows, live spoken broadcast commentary, authentic 3D player celebrations (no confetti spam), interactive Batting & Bowling walkthroughs, Multiplayer (Local 2P + Online 1v1), 47 teams across 4 eras + dedicated **Nets Practice** mode, and broadcast scorecards.

![Powerplay Cricket 07 Home Screen](docs/media/menu.jpg)

## Powerplay HD (Phase 1 delivery stage)

`npm run build` also produces `dist-hd/`: a streaming, multi-file HD renderer (no single-file limit). Phase 1 is a scripted delivery stage — one bowler, one batter, one keeper and one ground — built on the same core ball model as the main game.

- `node tools/make-hd-player.mjs` regenerates the original code-authored humanoid (48 bones, 18.8k / 3.6k / 1.2k triangle LODs, PBR material slots, 9 animation clips) into `src/assets/hd/`.
- Serve `dist-hd/` over HTTP (assets are fetched) and open it in Chrome: `Space` pause, `R` restart, `C` cycle cameras, LOD dropdown to swap LOD0/1/2.
- `node tools/hd-capture.cjs` writes stills to `docs/hd/`; `node tools/hd-clip.cjs` writes the before/after clips to `docs/media/`.
- Report: `docs/phase1-hd.md`; reference research: `docs/reference-study.md`; Phase 0 baseline: `docs/phase0-baseline.md`.

## Timing a delivery

**Batting.** In Nets → Batting, press Q before the run-up to cycle Auto, Front and Back. Aim with the arrows, choose a stroke below and press Enter to start. Press Space in green to time the selected stroke. You can change the selection until you commit. For a straight loft, try front foot on a full ball, 2, then Space. S and the existing shot shortcuts still play directly.

| Key | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|
| Stroke | Drive | Loft | Block | Advance | Scoop | Helicopter | Reverse sweep | Uppercut |

Good contact holds for 42 ms and Perfect contact for 56 ms. Edges and misses continue immediately. Early and Late lose speed and increase the risk of an edge. Watch how the timing band changes with the chosen foot, line, length, confidence and difficulty.

**Bowling.** Enter starts your run. Tap J as the cursor crosses each of the three white marks, then press S in green. Space also taps during the stride section and releases during the last section. Full rhythm halves the aim error for a given release offset. Skipping all three taps preserves the original release-only controls. Overstepping still depends on release time.

**Broadcast.** PART shows partnership runs including extras. PROJ extrapolates the current rate over the innings and disappears during chases, Tests and practice. R uses recorded transforms for the last delivery. In an LBW review the pitch, pad and projected stump positions are cyan, amber and red.

| Three taps before release | LBW review |
|---|---|
| ![Bowling meter](docs/media/stride.jpg) | ![Tracked LBW trajectory](docs/media/review.jpg) |

## Match feel update

Start with **Nets → Batting**. Press Enter to face a ball. Use the arrows to aim and S near the middle of the green band. Hold Shift to preview the narrower loft window, then press S. Q cycles Auto, Front and Back before the run-up. Front foot suits a full ball and back foot suits a short ball. Z and X let you shuffle until 65% of the flight. The band reflects shot choice, reach, length, batter skill, difficulty and confidence. An out-of-reach cue means you may need to leave the ball. The result shows timing in milliseconds and distinguishes mistakes such as reaching or playing across a full ball.

After contact the radar switches to the live ball. Watch for **Pickup** and **Return** while deciding to run (D), queue a second (D again) or cancel (A). C cycles cameras. Shift+C opens the existing camera settings. Turn follow off to keep your chosen angle through the result. R replays the delivery without recording another ball.

In **Nets → Bowling**, select 1–8, move the target with the arrows, then press Enter and release with S or Space in green. The target text updates with length and side. The feedback separates the CPU batter's timing from your release. A catch needs one S press or a tap on the ring while green. A short chance slows briefly. Early inputs and timeouts drop it. The decision waits for the ball to arrive.

| Timing and landing point | Timed catch in the deep |
|---|---|
| ![Reading length in the batting camera](docs/media/match-flight.jpg) | ![Catch cue and the live ball on radar](docs/media/match-catch.jpg) |

### Graphics and compatibility

Open Esc → Graphics during play. The browser saves the choice locally under `pp-graphics`. A standalone file and a hosted app can have separate storage. Both builds use WebGL 2. Integrated graphics can run the game if the browser exposes WebGL 2. If it is unavailable the game gives a recovery message. There is no software-only 2D mode.

| Profile | Main render budget | Shadows and extras |
|---|---|---|
| Auto | Starts with Eco on devices reporting at most 4 logical cores or 4 GB memory, otherwise Balanced | Switches down between balls when at least 40 of the last 75 sampled frames take over 34 ms. Stays down for the session. |
| Eco | 0.9× maximum pixel ratio, 0.58 MP | Contact shadows, smaller crowd texture and instanced spectator cards, no inset or impact flash |
| Balanced | 1.25× maximum, 1.6 MP | 1024 shadow map, cheering crowd, desktop inset |
| Cinematic | 1.75× maximum, 4.1 MP | 2048 shadow map, desktop inset, screen-space ambient occlusion, bloom and colour grading |

The overlay and input controls stay at browser resolution. Multisample antialiasing is set when the renderer starts. Reopen the game after saving Eco to start without it. The camera respects reduced-motion preferences for shake. A missing shirt texture leaves team colours visible.

See the [audit, implementation priorities and reference notes](docs/match-feel.md). All new GLB and baked visual assets are original and embedded. The existing audio effects are remixed for contact, bails and crowd pressure. No new downloads or account are required for solo play.

## Gameplay Previews

### 3D Golden Trophy Lift & Championship Presentation
Winning a match, series, or tournament unlocks the live **3D Golden Trophy Lift** on a center-pitch podium surrounded by cheering teammates in match kits, with the broadcast **Player of the Match (POTM)** card, persistent **Trophy Cabinet**, and interactive **Full Match Highlights** reel.

![3D Golden Trophy Lift and Presentation](docs/media/trophy-ceremony.gif)

### 8 Iconic World Cricket Stadium Replicas
Select from **Lord's**, **MCG**, **Narendra Modi Stadium**, **Eden Gardens**, **Wankhede**, **SCG**, **Newlands**, and **Chinnaswamy** via the visual **Select Stadium** modal — each built with its own bespoke 3D landmarks, roof silhouette, floodlight style, boundary dimensions, and default pitch surface.

![8 Iconic Stadium Replicas](docs/media/stadiums.gif)

| Visual Stadium Selector (4x2 Grid) | Lord's Media Centre Pod | Newlands Table Mountain |
| :---: | :---: | :---: |
| ![Select Stadium Modal](docs/media/stadium-picker.jpg) | ![Lords Cricket Ground](docs/media/stadium-lords.jpg) | ![Newlands Table Mountain](docs/media/stadium-newlands.jpg) |

### Live 3D Captains Coin Toss
Both team captains and the match referee meet on the center pitch in full stadium view (`3 / 3 · LIVE AT THE TOSS`). Call **Heads** or **Tails** to watch the stamped golden coin flip high into the sky, land on the winning face, and trigger the referee signal and captain reaction before choosing **Bat first** or **Bowl first**.

![Live 3D Captains Coin Toss](docs/media/toss.gif)

### 3D Wicket Celebration Huddle (No Confetti Spam)
Updated **Batch A** broadcast visuals (olive/sage mowed turf, cracked pitch, red-striped stumps, and **bare-headed bowler with natural hair** while fielders wear caps and umpires wear sun hats). Teammates sprint inward to form a lively 3D huddle, the umpire raises the finger, and the dismissed batter walks off.

![Wicket Celebration Huddle](docs/media/wicket-celebration.gif)

### Interactive Stumping, Rain VFX & Batter Stamina HUD
Beating a charging batter triggers the **STUMP!** ring (or automatic **Third Umpire** stumping replay when batting) with tilted red-striped stumps, **humid drizzle streaks**, live **weather/wind pill**, and **dynamic batter stamina bar** right beside confidence.

![Interactive Stumping and Weather VFX](docs/media/stumping.gif)

### Batting - Aligned 1:1 Arcs, Lofted SIX & Post-Swing Feedback
Aligned ground hitting arc and top-right radar cone, Batch A turf and clean ball trail, crisp lofted **SIX**, post-swing timing needle linger, and 3D celebration without confetti.

![Batting Six Gameplay](docs/media/batting-six.gif)

### Bowling - Single Curved Release Arc & Bare-Headed Run-Up
One curved in-world bowling release arc (`#bowl-arc`, no duplicate horizontal bar) with three aligned stride ticks (`J`/`Space`) that light lime on tap, a `RELEASE · S` apex lock badge, and a cap-free bowler run-up with live PiP inset.

![Bowling Action Gameplay](docs/media/bowling-action.gif)

### End-of-Over TV Recap Card
Finishing the 6th legal delivery transitions straight into the **END OF OVER** broadcast recap card with ball pills, bowler figures, economy rate, and one-click `Bowler (F)` / `Field (G)` / `Next` controls.

![End of Over Recap GIF](docs/media/over-recap.gif)

### Whites (Red Ball) - Cherry-Red Leather, Diving Keeper & Run Calling
Switch to **Whites** on the home screen for traditional kits, a cherry-red leather ball with gold seam, red-striped stumps, lingering post-swing timing meter, and live running between the wickets (plus manual **Crease Dive** via `Space`/`Shift`).

![Whites Red Ball Running](docs/media/whites-running.gif)

## Feature Gallery

### Finale Presentation Suite: Trophy Lift, POTM & Match Highlights
| Broadcast Player of the Match Card | Full Match Highlights Reel |
| :---: | :---: |
| ![Player of the Match Card](docs/media/potm-card.jpg) | ![Full Match Highlights Reel](docs/media/highlights-reel.jpg) |

| Compact My Stats & Persistent Trophy Cabinet | Championship Presentation Podium |
| :---: | :---: |
| ![Trophy Cabinet and Stats](docs/media/trophy-cabinet.jpg) | ![3D Trophy Ceremony Podium](docs/media/trophy-ceremony.jpg) |

| Player Trait Matchups, Live Pressure Bar & Slatted Sightscreen | Pre-Match Team Walkout & Lineup Banner |
| :---: | :---: |
| ![Player Traits and Bowling Pressure Meter](docs/media/traits-pressure.jpg) | ![Match Day Walkout Banner](docs/media/walkout-banner.jpg) |

| Rain Interruption · DLS Target Revision | Persistent Career Leaders & Trophy Cabinet |
| :---: | :---: |
| ![Rain Interruption DLS Card](docs/media/dls-rain.jpg) | ![Career Leaders and Trophy Cabinet](docs/media/career-leaders.jpg) |

| Redesigned Broadcast Scorebug (Zero Overlap) | Forward Bowler Release Action |
| :---: | :---: |
| ![Redesigned Broadcast Scorebug](docs/media/board-redesign.jpg) | ![Fixed Bowler Release Action](docs/media/bowler-action-fixed.jpg) |

### Powerplay HD Stage & Canvas 2D Fallback
| HD 11-Player Stage (LOD0 + LOD2, Dusk) | HD Bat-Ball Contact & Pitch Wear (Floodlit) |
| :---: | :---: |
| ![Powerplay HD Dusk Stage](docs/hd/hd-phase4-dusk.jpg) | ![Powerplay HD Floodlit Contact](docs/hd/hd-phase4-floodlit.jpg) |

| Zero-WebGL Canvas 2D Fallback (`dist-2d/`) | HD Ball-Tracking Arc & Slow-Mo Replay |
| :---: | :---: |
| ![Canvas 2D Fallback](docs/media/render-2d-fallback.jpg) | ![HD Ball Tracking and Slow-Mo](docs/hd/hd-ball-track.jpg) |

### Tier 1 Combo: Crease Dive, Curved Bowling Arc & End-of-Over Recap
| Mobile Portrait Lock (Landscape-Only) | Mobile Landscape Home (844x390, Zero Overflow) |
| :---: | :---: |
| ![Mobile Rotate Lock](docs/media/rotate-lock.jpg) | ![Mobile Landscape Play](docs/media/mobile-landscape.jpg) |

| Classic 07 Names Mode (Parody / Guess-the-Player!) |
| :---: |
| ![Classic 07 Names Mode](docs/media/parody-names.jpg) |

| League Table, NRR & Orange/Purple Cap |
| :---: |
| ![League Table and Caps](docs/media/league-table.jpg) |

| Stadium Flyover, Weather & Wind HUD | Boundary Broadcast Card + Mini Shot Wheel |
| :---: | :---: |
| ![Stadium Flyover and Weather](docs/media/flyover-weather.jpg) | ![Boundary Mini Shot Wheel](docs/media/boundary-wheel.jpg) |

| Bowler-Only Wicket Patch (Pitch Target) | Golden Highlight on Curved Release Arc |
| :---: | :---: |
| ![Wicket Patch Aiming](docs/media/wicket-patch.jpg) | ![Curved Arc Wicket Patch](docs/media/bowl-arc.jpg) |

| Curved In-World Bowling Release Arc | End-of-Over TV Recap Card |
| :---: | :---: |
| ![Curved Bowling Arc](docs/media/bowl-arc.jpg) | ![End of Over Recap](docs/media/over-recap.jpg) |

### Ashes 2009 Broadcast Visuals (Batch A)
| Olive/Sage Turf, Cracked Pitch & Red Stumps | Whites & Cherry-Red Leather Ball |
| :---: | :---: |
| ![Ashes Broadcast Visuals](docs/media/ashes-look.jpg) | ![Whites Red Ball](docs/media/whites.jpg) |

### Ashes 2009 Feel & HUD Pack (Batch B)
| Spin Turn-Direction Wedge & Condition Cards | Match-Start Conditions & Status Word Badges |
| :---: | :---: |
| ![Spin Turn Wedge](docs/media/spin-wedge.jpg) | ![Conditions and Status Badges](docs/media/conditions-card.jpg) |

| Manual Throw-End Choice (Up/Down) | Post-Swing Timing Needle Linger |
| :---: | :---: |
| ![Throw End Selection](docs/media/throw-end.jpg) | ![Timing Needle Linger](docs/media/timing-linger.jpg) |

### Phases 1-5: Feel, Rhythm Bowling, Skinned Rig & TV Score Bug
| Dynamic Timing Meter & Skinned GLB Batter | Run-Up Rhythm Stride Bowling (J / Space) |
| :---: | :---: |
| ![Batting Dynamic Timing Meter](docs/media/batting-phase1.jpg) | ![Rhythm Stride Bowling](docs/media/rhythm-bowling.jpg) |

### Upgraded Home Screen, Nets Practice & Multiplayer Hub
| Nets Practice (Primary Mode Tab) | Multiplayer Hub (Local 2P + Online 1v1) |
| :---: | :---: |
| ![Nets Practice Mode](docs/media/nets-menu.jpg) | ![Multiplayer Hub](docs/media/multiplayer.jpg) |

### Toss-First Pre-Match Flow & New-Player Walkthroughs
| Step 2 - Confirm & Edit Playing XI | Step 3 - Coin Toss |
| :---: | :---: |
| ![Confirm Playing XI](docs/media/confirm-xi.jpg) | ![Coin Toss Modal](docs/media/toss.jpg) |

| Batting Walkthrough (With Trial Balls) | Bowling Walkthrough (With Trial Balls) |
| :---: | :---: |
| ![Batting Walkthrough](docs/media/walkthrough-bat.jpg) | ![Bowling Walkthrough](docs/media/walkthrough-bowl.jpg) |

### 3D Player Celebrations, Batting Arcs & Camera Controls
| Six Fist-Pump Celebration (No Confetti) | Shuffled Crease & Ground Hitting Arc |
| :---: | :---: |
| ![Six Celebration](docs/media/six-celebration.jpg) | ![Ground Hitting Arc](docs/media/batting.jpg) |

| Loft Preview & Parabolic Trajectory Arc | Batter Close Over-the-Shoulder Camera |
| :---: | :---: |
| ![Gold Loft Arc](docs/media/loft-arc.jpg) | ![Batter Close Camera](docs/media/cam-close.jpg) |

| Independent Batting & Bowling Camera Settings |
| :---: |
| ![Camera Settings Modal](docs/media/cam-settings.jpg) |

### Bowling, Powerplay Field Restrictions & Broadcast Scorecards
| 8-Delivery Arsenal & Nets Bowling HUD | Interactive Field Editor (Legal `2/2 OUT`) |
| :---: | :---: |
| ![Bowling Controls](docs/media/bowling.jpg) | ![Field Editor Legal](docs/media/field-editor.jpg) |

| Powerplay Violation Warning & Auto-Fix | Full Broadcast Scorecard & Analytics |
| :---: | :---: |
| ![Powerplay Warning](docs/media/field-warning.jpg) | ![Scorecard and Charts](docs/media/scorecard.jpg) |

| Whites & Red Ball Mode |
| :---: |
| ![Whites Mode](docs/media/whites.jpg) |

## Quick Start

### Option 1 - Open Standalone (No Setup)
Open **`Powerplay-International.html`** directly in desktop Chrome or Edge with hardware acceleration enabled. Self-contained and offline-ready.

### Option 2 - Multi-File Dev Server
Requires Node.js 22 or newer:

```bash
npm install
npm run dev
```

Open `http://localhost:4173` in Chrome or Edge.

### Option 3 - Online 1v1 Multiplayer Server
```bash
npm run mp
```

Open the **Multiplayer** tab on the home screen to play **Local 2P (Pass & Play)** on one PC, or create/join an **Online 1v1** room with a 5-character room code.

## Key Features

- **Player Traits, Bowling Pressure, Soundscapes & Pitch Realism:**
  - **Player Traits & Matchup Badges ([src/traits.js](src/traits.js), [src/broadcast.js](src/broadcast.js)):** Deterministic cricket roles displayed right on the TV scorebug (`PP Enforcer`, `Finisher`, `Anchor`, `Spin Basher`, `Pace Hunter` vs `Yorker Spec.`, `Swing Master`, `Spin Wizard`, `Death Bowler`, `Enforcer`) with hover tooltips.
  - **Live Field Pressure Bar ([src/cricket.js](src/cricket.js), [src/broadcast.js](src/broadcast.js)):** Dot-ball streaks and wickets build bowling pressure (`TIGHT`, `SQUEEZED`, `ON EDGE`) while boundaries and sixes break it.
  - **Side-Aware Pitch Footmarks & Slatted Sightscreens ([src/scene.js](src/scene.js)):** Separate over-the-wicket and around-the-wicket footmark wear decals darken on the active bowling side, paired with louvered high-contrast sightscreens and Powerplay navy headers.
  - **Dynamic Stadium Soundscapes ([src/audio.js](src/audio.js)):** Ambience filter tuning adjusts crowd character by ground archetype (heritage grounds vs loud cauldrons) and breezy/overcast weather.
  - **DLS Rain Delay Event ([src/traits.js](src/traits.js), [src/main.js](src/main.js)):** Resource-curve target calculator (`dlsResourcePct`, `dlsParTarget`) wired to an interactive **Rain Interruption · DLS** dialog from the Pause menu during limited-overs chases (`Play Revised Chase` or `Wait Out Rain`).
  - **Pre-Match Team Walkout, Career Leaders & Online Rematch ([src/awards.js](src/awards.js), [src/net.js](src/net.js), [src/main.js](src/main.js)):** Side-by-side Starting XI **Match Day Walkout** banner before the coin toss, persistent **Career Leaders** (`pp-career`) tracking cumulative player runs and wickets inside **My stats**, trait/pressure gameplay bonus hooks inside `contactModel()` and `computerShot()`, online 1v1 `toss_sync` + `rematch_req`/`rematch_ack` handshake, and `TOSS_CHECK`/`STUMP_CHECK` scenarios in `verify.cjs`.

- **Finale Presentation Suite (Trophy Lift, POTM, Cabinet & Highlights):**
  - **3D Golden Trophy Lift & Podium ([src/scene.js](src/scene.js), [src/main.js](src/main.js), [src/template.html](src/template.html)):** Dedicated center-pitch navy/gold podium with a sculpted 3D golden trophy cup, five cheering teammates in match kits, and celebratory presentation camera framed for the active stadium.
  - **Player of the Match Card & Persistent Trophy Cabinet ([src/awards.js](src/awards.js), [src/main.js](src/main.js)):** Broadcast POTM winner card on both the presentation overlay and post-match scorecard, plus persistent silverware history saved in `pp-cabinet` and shown beneath a compact `.stats-grid` inside **My stats**.
  - **Full Match Highlights Reel ([src/highlights.js](src/highlights.js), [src/main.js](src/main.js)):** Automatically records key match moments (boundaries, sixes, wickets, and milestones) and plays them back with timeline pills, bowler/batter matchup stats, distance/speed readouts, and `Prev` / `Next` / `Finish` / `Close` controls.

- **Interactive Stumping & Authentic Headgear:**
  - **Stumping Option (`STUMP!` QTE) ([src/cricket.js](src/cricket.js), [src/main.js](src/main.js), [src/scene.js](src/scene.js), [src/commentary.js](src/commentary.js)):** CPU batters now step out and charge spinners (and occasionally good-length pace under chase pressure, never short balls). Beating a charging batter while bowling triggers a slow-motion **STUMP!** ring (`Click`, `S`, or `Space` in the green) to whip off the bails, tilt the target stumps, hold the batter visibly out of the crease, and launch the automatic Third Umpire replay — or miss/time out for a **MISSED STUMPING!** reprieve.
  - **Bare-Headed Bowler ([src/actors.js](src/actors.js), [src/scene.js](src/scene.js)):** Active bowlers run in bare-headed with natural dark hair while fielders wear caps, keepers wear helmets, and umpires wear sun hats.
- **Tier 1 Combo (Dive, Bowling Arc & Over Recap):**
  - **Manual Crease Dive ([src/running.js](src/running.js), [src/scene.js](src/scene.js)):** Press Space / Shift (or click **Dive**) when approaching the crease on a run to lunge forward at 1.24x speed, extend safe bat-grounding reach, and play a slide dive pose (DIVING!).
  - **Curved In-World Bowling Release Arc ([src/main.js](src/main.js), [src/polish.css](src/polish.css)):** Semi-circular green-to-lime-to-red SVG gauge positioned beside the bowler/umpire with synchronized rhythm stride ticks and a faded post-release lock tick.
  - **End-of-Over TV Recap Card ([src/broadcast.js](src/broadcast.js), [src/main.js](src/main.js)):** Broadcast summary card between overs showing runs/wickets, ball pills, bowler figures (O-M-R-W · Econ), and quick **Bowler (F)** / **Field (G)** buttons.
- **Ashes 2009 Broadcast Visuals (Batch A):**
  - **Natural Olive/Sage Turf & Cracked Pitch ([src/scene.js](src/scene.js)):** Desaturated olive/sage checkerboard mowing stripes with grain bump mapping, dusty cracked pitch corridor, heavier scuffed crease footmarks, and crisp white creases.
  - **Boundary Cushions, Red Stumps & Leather Ball ([src/scene.js](src/scene.js)):** Instanced alternating yellow/navy triangular sponsor cushions (1 draw call), red-striped stumps, cherry-red ball with gold seam in Whites / pearly-white with crimson seam in Colours, toned-down aerodynamic trail, and clean run-up PiP framing clearing the umpire hat.
- **Ashes 2009 Feel & HUD Pack (Batch B):**
  - **Spin Turn-Direction Wedge ([src/scene.js](src/scene.js)):** 3D triangular wedge on the pitch cursor showing turn direction for spin variations (Leg break, Googly, Doosra, Off break, Carrom, Slider, Zooter, Teesra).
  - **Post-Swing Timing Needle Linger ([src/main.js](src/main.js)):** Keeps the needle bar visible briefly above CALL A RUN after contact with the exact PERFECT / GOOD / EARLY / LATE readout.
  - **Low Outfield Catch Camera & Grass Ring ([src/director.js](src/director.js), [src/scene.js](src/scene.js)):** Cuts behind the fielder during #catch-qte with a shrinking red-to-green timing ring on the grass under the ball.
  - **Manual Throw-End Choice ([src/running.js](src/running.js), [src/broadcast.js](src/broadcast.js)):** Press ArrowUp/ArrowDown (or click the throw strip) during fielding throws to highlight and target KP (Keeper) vs BW (Bowler) stumps for run-outs.
  - **Status Word Badges & Condition Cards ([src/broadcast.js](src/broadcast.js), [src/main.js](src/main.js)):** Score bug tags (FEARLESS / CONFIDENT / SETTLED / NERVY and FRESH / STEADY / TIRED) plus an innings-start conditions banner (SUNSET / DAYLIGHT / NIGHT, temperature, surface, DAY 1-5).
- **Phases 1-5 Engine Architecture (77 Verified Checks):**
  - **Feel & Timing (src/feel.js):** Graded 42-56 ms **hit-stop** + directional camera shake on clean contact (never on edges/misses), **Ashes-style shot & footwork selection** (1-8 choose shot, Q foot, Space times it), live **Early / Good / Perfect / Late** meter synced to contactModel(), and **run-up rhythm bowling** (J stride taps scale release accuracy).
  - **Skinned GLB Characters (src/rig.js, src/assets/player.glb):** THREE.AnimationMixer weighted skeleton with clip cross-fading (crossFadeTo(next, 0.15)) and aligned 3-stage shots (backlift -> swing -> follow-through).
  - **Camera Director & Replay Tape (src/director.js):** Shots for batting, run-up, ball-follow, fielder chase, boundary rope, slow-mo replay (DeliveryTape records & interpolates real transforms), and **LBW Hawk-Eye tracking** with pitch/impact/stumps markers; **TV score bug** shows live **partnership** and **projected score**.
  - **Tiered Visuals (src/graphics.js, src/television.js, src/assets/pavilion.glb, stands.png):** **Auto / Eco / Balanced / Cinematic** profiles with session slow-frame downgrade, baked pavilion lightmap, instanced contact shadows, low-tier sprite/card crowd, dynamic **pitch wear** decals, and single-pass **SSAO + bloom + color grading** on Cinematic.
  - **Layered Audio (src/audio.js):** contactMix() layered willow/edge/thick-edge/pad/air-miss sounds, match-situation-driven **crowd bed** (crowdBed()), and timber/bail rattle on bowled/run-out/stumped.
- **Primary Mode Rail & Unified Match Controls** - Segmented pill bar featuring **`Cup 2011`**, **`World 2026`**, **`IPL`**, **`Legends`**, and **`Nets`** as top-level modes. Match modes use a single unified **Overs** dropdown (`1`, `2`, `5`, `10`, `T20 · 20 overs`, `ODI · 50 overs`, `Test match`) alongside **Difficulty** and **Series** (with `Knockout cup` automatically disabled for `Test match` so invalid combinations cannot happen). Nets mode swaps in a dedicated **Batting / Bowling** toggle, **Difficulty** selector, unlimited overs, no toss, and wickets that do not end your session.
- **Toss-First Pre-Match Flow** - New matches always proceed through **1 Teams -> 2 Confirm Playing XI -> 3 Coin Toss** (with **Edit XI** round-trip support). The coin toss decides who bats or bowls first.
- **Interactive New-Player Walkthroughs** - First time batting or bowling in CPU matches launches a step-by-step guide with **Next ->**, **Skip**, and **2 unrecorded live trial balls** so you can dial in timing and line without affecting match stats. Replay either walkthrough anytime from **Pause -> How to play**.
- **3D Player Celebrations (No Confetti Spam)** - Expressive Cricket 07 player animations including wicket huddle mobbing (`airplane` run, `roar`, `highfive`, `kneeslide`, staggered `jump`), umpire out signals, dismissed batter `walkoff`, **50 / 100 `batraise` salute** with non-striker jogging down to clap/high-five, **six `fistpump`**, and **`disappointed`** bowler reactions.
- **Creative Shots & Live Crease Shuffling** - Hold **`Z` / `X`** to walk across the crease before release. Aim with the 3D ground cone, **Gold parabolic loft trajectory** (hold `Shift`), **Cyan defensive arc** (hold `W`), and matching radar wedge (**1:1 Radar & Ground Arc alignment** locked to the active camera perspective in both Broadcast and Batter Close views). Pull off **`Scoop` (`E`)**, **`Helicopter` (`T`)**, **`Reverse Sweep` (`Y`)**, and **`Uppercut` (`U`)**.
- **8-Delivery Bowling Arsenal & Over/Around the Wicket**
  - **Pace (`1`-`8`):** `Seam`, `Inswing`, `Outswing`, `Slower`, `Yorker`, `Bouncer`, `Knuckle`, `Rev swing`.
  - **Leg-spin / LWS (`1`-`8`):** `Leg break`, `Googly`, `Top spin`, `Flipper`, `Slider`, `Loop`, `Zooter`, `Drift googly`.
  - **Off-spin / SLA (`1`-`8`):** `Off break`, `Arm ball`, `Doosra`, `Quicker`, `Carrom`, `Top spin`, `Mystery`, `Teesra`.
  - Switch **Over / Around the wicket (`O`)** to mirror the bowler's 3D run-up lane and release angle.
- **Upgraded Physics, Byes, Overthrows & Interactive Catch QTE** - Derivative-continuous late swing, spin RPM & Magnus dip/drift, pace-coupled exit speeds (`km/h` + shot distance `m`), tiered contact/edge physics, backspin carry, surface-dependent rolling friction, live **byes past the keeper**, **overthrows** (up to 7 runs on boundary), clean balls carrying past keeper/rope without freezing, and an interactive **Catch QTE** ring while bowling (click or press `S` in the green to hold the catch, otherwise it is dropped for 1-2 runs).
- **Multiplayer (Local 2P + Online 1v1)** - Zero-dependency RFC 6455 WebSocket server (`mp-server.cjs`) syncing match config, deliveries, shots, run calls, field changes, and next-ball events in real time, plus same-PC Local 2-Player Pass & Play.
- **Independent Batting & Bowling Cameras** - **6 Batting** and **6 Bowling** camera presets saved independently with **Height**, **Zoom/FOV**, and **Follow Ball** controls (`C` to cycle, `Shift + C` for settings).
- **Powerplay Fielding Restrictions & Interactive Editor (`G` / `V`)** - **7 presets** (`Powerplay`, `Attacking`, `Slip Cordon`, `Balanced`, `Spin Trap`, `Defending`, `Death`) plus drag-and-drop placement on the 30-yard oval enforcing **max 2 outside** in Powerplay, **max 4** in ODI middle overs, and **max 5** afterwards, with red warnings and a one-click **`Pull excess inside`** fix.
- **Live Spoken Broadcast Commentary** - Built-in offline Web Speech API commentary (`N` toggle, synced with `M` mute) tuned to match mood and reacting to toss, new overs, Powerplay transitions, hat-trick balls, milestones, tight chases, wickets, innings breaks, and results.
- **5-Second Next-Ball Auto-Advance** - After each delivery, a `Next ball (5s)` countdown lets you catch your breath and automatically advances after 5 seconds (or press `Enter` immediately).
- **47 Teams, 4 Venues, 5 Pitches & Broadcast Scorecards** - `Harbour Oval`, `Heritage Ground`, `Grand Megabowl`, and `Eden Gardens` with `Normal`, `Green`, `Dry`, `Dusty`, and `Damp` surfaces, gradual pitch wear, hero innings scorecards, Extras, Fall of Wickets, **Wagon Wheel** (direction-matched with radar), **Pitch Map**, **Manhattan**, **Worm Chart**, and **Hawk-Eye** replay trajectories.

## Controls

| Action | Input |
| --- | --- |
| Face ball / start run-up / skip result | `Enter` |
| Aim shot or move bowling cursor | `Arrow keys` (or click/tap pitch & outfield) |
| Play ground stroke / loft (with 3D arc preview) | `S` / `Shift + S` or `L` |
| Pick stroke then time the shot | `1–8`, then `Space` |
| Tap stride marks before releasing | `J` on each white mark |
| Advance down the pitch / defend | `D` / `W` (or `B`) |
| Creative shots (`Scoop` / `Heli` / `Reverse` / `Uppercut`) | `E` / `T` / `Y` / `U` |
| Shuffle crease left / right (hold before hit) | `Z` / `X` (or `Z <-` / `X ->` buttons) |
| Footwork (`Auto / Front / Back`) | `Q` |
| Call run / queue another / cancel or turn back | `D` / `A` |
| Select delivery (full 8-delivery arsenal) | `1`-`8` (or `S`, `A`, `D`, `Shift`) |
| Switch Over / Around the wicket | `O` |
| Release ball / take Catch QTE | `S` or `Space` (or click Catch ring) |
| Pick bowler / cycle legal presets / open field editor | `F` / `V` / `G` |
| Cycle active camera / open Camera Settings | `C` / `Shift + C` (or camera icon) |
| Instant replay (with Hawk-Eye trajectory) | `R` |
| Mute all audio / toggle voice commentary / pause | `M` / `N` / `Esc` |

Gamepads using the standard W3C mapping are also supported (left stick/D-pad to aim, `A` play, `LB + A` loft, `B` advance/run, `X` cancel, `Y` defend, `LT / RB / RT` deliveries, `Start` pause).

## Roadmap Status

### Completed
- [x] **Core Feel & Timing:** Hit-stop, front/back foot + shot timing, Early/Good/Perfect/Late grades, Power modulation, keybind remapping, Purist mode, crease shuffle, 8 creative shots, 8-delivery arsenal, single curved `#bowl-arc` stride bowling, bowler-only Wicket Patch, interactive Catch & Stumping QTEs, manual throw-end targeting, manual crease dive, post-swing timing needle linger.
- [x] **Rules, Modes & Flow:** 47 teams across 4 eras + Nets Practice, Confirm XI to Live 3D Captains Coin Toss, Batting/Bowling walkthroughs, Powerplay enforcement, DRS / Hawk-Eye / Third Umpire reviews, Super Overs, Local 2P & Online 1v1 Multiplayer, End-of-Over TV Recap Card, Classic 07 Names Mode, League Table + NRR + Orange/Purple Cap.
- [x] **Broadcast Visuals & Finale:** 8 bespoke 3D stadium replicas + 4x2 visual picker, Batch A turf/pitch/stumps/cushions, bare-headed bowlers, 3D player celebrations (no confetti spam), dynamic weather/wind flags + `#weather-pill`, rain/drizzle streaks & pitch dust puffs, scrolling LED ribbons, ball aging/reverse-swing visual, pre-match flyover camera, inline mini shot wheel, slip-cordon reflex dips, batter stamina HUD, mini pitch-map feedback, umpire voice calls, mobile landscape-only lock.
- [x] **Presentation Suite:** 3D Golden Trophy Lift & Podium, broadcast Player of the Match card, persistent Trophy Cabinet, Full Match Highlights Reel.
- [x] **Matchup & Atmosphere Polish:** Per-player trait matchup badges, live bowling pressure meter, side-aware pitch footmark wear, louvered slatted sightscreens, dynamic stadium soundscapes, DLS resource-curve target helper.
- [x] **In-Match Rain Delay Event:** Interactive **Rain Interruption · DLS** revision card in limited-overs chases using `dlsParTarget()`.
- [x] **Pre-Match Team Walkout & Lineup Banner:** Skippable side-by-side Starting XIs (`Match Day Walkout`) before Toss / Ball 1.
- [x] **Persistent Player Career Stats:** Cross-match cumulative batting and bowling totals (`pp-career`) shown as **Career Leaders** inside **My stats**.
- [x] **Online 1v1 Rematch Flow & Full Toss Sync:** One-click `rematch_req` / `rematch_ack` handshake and synchronized `toss_sync` between host and guest.
- [x] **Automated Browser Scenarios:** Dedicated `STUMP_CHECK` and `TOSS_CHECK` modes in `verify.cjs`.
- [x] **Gameplay Bonus Hooks for Traits & Pressure:** Subtle timing/edge-chance multipliers directly inside `contactModel()` and `computerShot()` driven by `batterTrait()`, `bowlerTrait()`, and `s.pressure`.

All planned roadmap items are complete!

## Architecture: One Core, Three Presentations

- **`src/core/`** (zero Three.js, zero DOM, seeded deterministic RNG): physics, rules, AI, bowling rotation (`order.js`), match state, DRS, Super Overs, league, awards, highlights, traits, and parody names.
- **Lite (`dist/` + `Powerplay-International.html`, 6.7 MB offline):** Full Three.js game with all modes, teams, stadiums, multiplayer, and offline single-file playback.
- **HD (`dist-hd/`):** Streamed multi-file Three.js delivery stage with 11 players (`LOD0` + `LOD2`), `lockFeet()`, `Day`/`Dusk`/`Floodlit` sky domes, live aiming marker, Ball-Tracking arc (`B`), Slow-Mo replay (`P`), and quiet reading HUD. See [ASSETS.md](ASSETS.md) for the asset & licence ledger.
- **2D Fallback (`dist-2d/`, 30 KB):** Behind-the-bowler Canvas 2D cricket mode with zero WebGL dependency, sharing `src/core/cricket.js`.

## Scripts & Checks

```bash
npm run build   # Builds multi-file dist/ + standalone Powerplay-International.html
npm run dev     # Builds and serves dist/ at http://localhost:4173
npm run mp      # Starts the WebSocket server for Online 1v1 multiplayer
npm test        # Runs unit tests (94 passing checks)
node verify.cjs # Runs deterministic end-to-end match verification in Chrome
npm run preview # Runs a short real-time Chrome smoke test
node verify.cjs # One-over match in installed Chrome, including graphics and replay
```

## Project Structure

```text
├── build.cjs                    # Multi-file dist/ + single-file HTML builder
├── dev.cjs                      # Local static dev server for dist/
├── mp-server.cjs                # Zero-dependency RFC 6455 WebSocket server for Online 1v1
├── verify.cjs / preview.cjs     # Chrome automated verification & smoke tests
├── cover.png                    # Home screen hero illustration
├── dist/                        # Built multi-file web app (index.html, app.css, app.js, assets/)
├── Powerplay-International.html # Standalone offline build
├── docs/media/                  # README screenshots and animated gameplay GIFs
├── src/
│   ├── traits.js                # Player trait badges, pressure labels, and DLS helper
│   ├── awards.js                # Trophy SVG, POTM card, and persistent Trophy Cabinet
│   ├── highlights.js            # Key-moment recorder and Match Highlights reel HUD
│   ├── feel.js                  # Hit-stop, stride rhythm, stroke phase, crowd bed
│   ├── rig.js                   # Skinned GLB loader, AnimationMixer cross-fading, baked pavilion
│   ├── director.js              # Camera director + DeliveryTape transform replay
│   ├── graphics.js              # Auto / Eco / Balanced / Cinematic profiles
│   ├── television.js            # Single-pass SSAO, bloom & color grading (Cinematic tier)
│   ├── assets/                  # player.glb, pavilion.glb, baked stands.png lightmap
│   ├── cricket.js               # Aerodynamic physics, rules, Powerplay, stamina, stats
│   ├── cameras.js               # 6 batting + 6 bowling camera presets & defaults
│   ├── voice.js                 # Web Speech API spoken commentary engine
│   ├── commentary.js            # Match-progress-aware commentary lines
│   ├── net.js                   # Client-side WebSocket sync for Online 1v1 multiplayer
│   ├── running.js               # Running between the wickets and run-out timing
│   ├── scene.js                 # Three.js stadium, hitting arcs, 3D huddles, Hawk-Eye, cameras
│   ├── actors.js                # Procedural player rigs, shots, dives, 3D celebrations, signals
│   ├── broadcast.js             # Scoreboard, Wagon Wheel, Pitch Map, Manhattan, Worm, Hawk-Eye UI
│   ├── squads.js / squads.json  # Team rosters, batting orders, kits and crests
│   ├── audio.js                 # Synthesized crowd ambience and layered match SFX
│   ├── simulation.js            # CPU-vs-CPU tournament match simulator
│   ├── pad.js / buttons.json    # Gamepad input support
│   ├── main.js                  # Game loop, pre-match flow, walkthroughs, UI and persistence
│   ├── tokens.css               # Unified design token layer
│   ├── polish.css               # Broadcast UI polish, mode pill rail, Nets panel, walkthrough card
│   └── template.html / *.css    # Layout shell and broadcast styling
└── test*.mjs                    # Node unit tests (94 passing checks)
```
#
