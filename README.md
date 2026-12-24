# Powerplay Cricket 07

A 3D browser cricket game built with Three.js featuring aerodynamic ball physics, live crease shuffling, 3D hitting arcs with parabolic loft previews, creative shots (`Scoop`, `Helicopter`, `Reverse Sweep`, `Uppercut`), an 8-delivery bowling arsenal with Over/Around the wicket, independent batting & bowling cameras, Powerplay-enforced field editing, interactive Catch QTE, byes & overthrows, live spoken broadcast commentary, authentic 3D player celebrations (no confetti spam), interactive Batting & Bowling walkthroughs, Multiplayer (Local 2P + Online 1v1), 47 teams across 4 eras + dedicated **Nets Practice** mode, and broadcast scorecards.

![Powerplay Cricket 07 Home Screen](docs/media/menu.jpg)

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

### 3D Wicket Celebration Huddle (No Confetti Spam)
Teammates sprint inward from across the ground to form a lively celebratory circle (`airplane` run, `roar`, `highfive`, staggered `jump`), the umpire raises the finger, and the dismissed batter trudges off toward the pavilion.

![Wicket Celebration Huddle](docs/media/wicket-celebration.gif)

### Batting - Lofted Straight Drive for SIX
Late-swing aerodynamic delivery, timing meter, glowing ball trail, exit speed & shot distance readout, and umpire raising both arms for six.

![Batting Six Gameplay](docs/media/batting-six.gif)

### Bowling - 8-Delivery Arsenal, Release Meter & Contact
Pick your delivery (`1`-`8`), Over or Around the wicket (`O`), aim with the color-coded cursor, release in the green, and defend your field.

![Bowling Action Gameplay](docs/media/bowling-action.gif)

### Whites (Red Ball) - Square Stroke & Running Between the Wickets
Switch to **Whites** on the home screen for traditional kits and a red leather ball with live run calling.

![Whites Red Ball Running](docs/media/whites-running.gif)

## Feature Gallery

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

- **Ashes 2009 Broadcast Visuals (Batch A):**
  - **Natural Olive/Sage Turf & Cracked Pitch ([src/scene.js](src/scene.js)):** Desaturated olive/sage checkerboard mowing stripes with grain bump mapping, dusty cracked pitch corridor, heavier scuffed crease footmarks, and crisp white creases.
  - **Boundary Cushions, Red Stumps & Leather Ball ([src/scene.js](src/scene.js)):** Instanced alternating yellow/navy triangular sponsor cushions (1 draw call), red-striped stumps, cherry-red ball with gold seam in Whites / pearly-white with crimson seam in Colours, toned-down aerodynamic trail, and clean run-up PiP framing clearing the umpire hat.
- **Ashes 2009 Feel & HUD Pack (Batch B):**
  - **Spin Turn-Direction Wedge ([src/scene.js](src/scene.js)):** 3D triangular wedge on the pitch cursor showing turn direction for spin variations (Leg break, Googly, Doosra, Off break, Carrom, Slider, Zooter, Teesra).
  - **Post-Swing Timing Needle Linger ([src/main.js](src/main.js)):** Keeps the needle bar visible briefly above CALL A RUN after contact with the exact PERFECT / GOOD / EARLY / LATE readout.
  - **Low Outfield Catch Camera & Grass Ring ([src/director.js](src/director.js), [src/scene.js](src/scene.js)):** Cuts behind the fielder during #catch-qte with a shrinking red-to-green timing ring on the grass under the ball.
  - **Manual Throw-End Choice ([src/running.js](src/running.js), [src/broadcast.js](src/broadcast.js)):** Press ArrowUp/ArrowDown (or click the throw strip) during fielding throws to highlight and target KP (Keeper) vs BW (Bowler) stumps for run-outs.
  - **Status Word Badges & Condition Cards ([src/broadcast.js](src/broadcast.js), [src/main.js](src/main.js)):** Score bug tags (FEARLESS / CONFIDENT / SETTLED / NERVY and FRESH / STEADY / TIRED) plus an innings-start conditions banner (SUNSET / DAYLIGHT / NIGHT, temperature, surface, DAY 1-5).
- **Phases 1-5 Engine Architecture (56 Verified Checks):**
  - **Feel & Timing (src/feel.js):** Graded 42-56 ms **hit-stop** + directional camera shake on clean contact (never on edges/misses), **Ashes-style shot & footwork selection** (1-8 choose shot, Q foot, Space times it), live **Early / Good / Perfect / Late** meter synced to contactModel(), and **run-up rhythm bowling** (J stride taps scale release accuracy).
  - **Skinned GLB Characters (src/rig.js, src/assets/player.glb):** THREE.AnimationMixer weighted skeleton with clip cross-fading (crossFadeTo(next, 0.15)) and aligned 3-stage shots (backlift -> swing -> follow-through).
  - **Camera Director & Replay Tape (src/director.js):** Shots for batting, run-up, ball-follow, fielder chase, boundary rope, slow-mo replay (DeliveryTape records & interpolates real transforms), and **LBW Hawk-Eye tracking** with pitch/impact/stumps markers; **TV score bug** shows live **partnership** and **projected score**.
  - **Tiered Visuals (src/graphics.js, src/television.js, src/assets/pavilion.glb, stands.png):** **Auto / Eco / Balanced / Cinematic** profiles with session slow-frame downgrade, baked pavilion lightmap, instanced contact shadows, low-tier sprite/card crowd, dynamic **pitch wear** decals, and single-pass **SSAO + bloom + color grading** on Cinematic.
  - **Layered Audio (src/audio.js):** contactMix() layered willow/edge/thick-edge/pad/air-miss sounds, match-situation-driven **crowd bed** (crowdBed()), and timber/bail rattle on bowled/run-out/stumped.
- **Primary Mode Rail & Unified Match Controls** - Segmented pill bar featuring **`Cup 2011`**, **`World 2026`**, **`IPL`**, **`Legends`**, and **`Nets`** as top-level modes. Match modes use a single unified **Overs** dropdown (`1`, `2`, `5`, `10`, `T20 · 20 overs`, `ODI · 50 overs`, `Test match`) alongside **Difficulty** and **Series** (with `Knockout cup` automatically disabled for `Test match` so invalid combinations cannot happen). Nets mode swaps in a dedicated **Batting / Bowling** toggle, **Difficulty** selector, unlimited overs, no toss, and wickets that do not end your session.
- **Toss-First Pre-Match Flow** - New matches always proceed through **1 Teams -> 2 Confirm Playing XI -> 3 Coin Toss** (with **Edit XI** round-trip support). The coin toss decides who bats or bowls first.
- **Interactive New-Player Walkthroughs** - First time batting or bowling in CPU matches launches a step-by-step guide with **Next ->**, **Skip**, and **2 unrecorded live trial balls** so you can dial in timing and line without affecting match stats. Replay either walkthrough anytime from **Pause -> How to play**.
- **3D Player Celebrations (No Confetti Spam)** - Expressive Cricket 07 player animations including wicket huddle mobbing (`airplane` run, `roar`, `highfive`, `kneeslide`, staggered `jump`), umpire out signals, dismissed batter `walkoff`, **50 / 100 `batraise` salute** with non-striker jogging down to clap/high-five, **six `fistpump`**, and **`disappointed`** bowler reactions.
- **Creative Shots & Live Crease Shuffling** - Hold **`Z` / `X`** to walk across the crease before release. Aim with the 3D ground cone, **Gold parabolic loft trajectory** (hold `Shift`), **Cyan defensive arc** (hold `W`), and matching radar wedge. Pull off **`Scoop` (`E`)**, **`Helicopter` (`T`)**, **`Reverse Sweep` (`Y`)**, and **`Uppercut` (`U`)**.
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

## Scripts & Checks

```bash
npm run build   # Builds multi-file dist/ + standalone Powerplay-International.html
npm run dev     # Builds and serves dist/ at http://localhost:4173
npm run mp      # Starts the WebSocket server for Online 1v1 multiplayer
npm test        # Runs unit tests (56 passing checks)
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
└── test*.mjs                    # Node unit tests (56 passing checks)
```
#
