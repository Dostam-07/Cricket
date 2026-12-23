# Powerplay Cricket 07

A 3D browser cricket game built with Three.js featuring aerodynamic ball physics, live crease shuffling, 3D hitting arcs with parabolic loft previews, creative shots (`Scoop`, `Helicopter`, `Reverse Sweep`, `Uppercut`), an 8-delivery bowling arsenal with Over/Around the wicket, independent batting & bowling cameras, Powerplay-enforced field editing, interactive Catch QTE, byes & overthrows, live spoken broadcast commentary, authentic 3D player celebrations (no confetti spam), interactive Batting & Bowling walkthroughs, Multiplayer (Local 2P + Online 1v1), 47 teams across 4 eras + dedicated **Nets Practice** mode, and broadcast scorecards.

![Powerplay Cricket 07 Home Screen](docs/media/menu.jpg)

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
| Play ground stroke / loft (with 3D arc preview) | `S` / `Shift + S` (or `Space` / `L`) |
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
npm test        # Runs unit tests (41 passing checks)
node verify.cjs # Runs deterministic end-to-end match verification in Chrome
npm run preview # Runs a short real-time Chrome smoke test
```

## Project Structure

```text
├── build.cjs                    # Multi-file dist/ + single-file HTML builder
├── dev.cjs                      # Local static dev server for dist/
├── mp-server.cjs                # Zero-dependency RFC 6455 WebSocket server for Online 1v1
├── verify.cjs / preview.cjs     # Chrome automated verification & smoke tests
├── cover.png                    # Home screen hero illustration
├── CREDITS.txt                  # Asset and library credits
├── dist/                        # Built multi-file web app (index.html, app.css, app.js, assets/)
├── Powerplay-International.html # Standalone offline build
├── docs/media/                  # README screenshots and animated gameplay GIFs
├── src/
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
└── test*.mjs                    # Node unit tests (41 passing checks)
```
#   C r i c k e t  
 