# Powerplay match feel

## Baseline and implementation order

Inspected cd16cb0 on 24 December 2026. All 41 tests passed. Chrome with software WebGL completed a one-over match, a six, a score-neutral replay, an innings change, a successful chase and the stats screen. The standalone file and web app bundle the same Three.js simulation. Changing containers would leave the following issues intact.

| Priority and observed gap | Planned change | Player impact | Risk | Frame cost |
|---|---|---|---|---|
| 1. The fixed timing stripe ignores shot tolerance. The swing samples the previous frame and even a perfectly timed reach can say late. | Share contact judgement with the HUD, sample between frames, match footwork to length and explain misses. | Very high | Medium | Low |
| 2. A catch can be celebrated in flight. The input deadline can lie beyond the capped ball clock. | Judge on elapsed time, show the same window, coordinate reaction, signal, sound and return. | Very high | Medium | Low |
| 3. The end-on camera zooms during the read and the follow camera cuts away from the return. | Settle the lens, protect ball visibility and track the contest through to the crease. | High | Medium | Low |
| 4. CPU aim ignores fielders and the CPU bowler samples a small part of the arsenal. | Weight plausible shots and deliveries by the field and match situation, retain mistakes. | High | Medium | Per ball |
| 5. This checkout has a fixed renderer, large shadows and an extra desktop pass. No graphics selector or saved graphics key was found. | Provide saved Auto, Eco, Balanced and Cinematic options, cap pixel work and cut secondary work first. | High on slower hardware | Low | Savings |

## Public references

Accessed 24 December 2026. These are descriptions, published opinions and visual references. No third-party files or game assets were imported.

- [EA Cricket 07](https://www.ea.com/en-gb/games/cricket/cricket-2007) and [developer diary](https://worthplaying.com/article/2006/11/2/news/37478-cricket-07-ps2pc-developer-diary-1/) (2 November 2006). The designers describe timing, power, placement and optional manual footwork. The [community controls guide](https://cricket07.dhaiwat.com/) illustrates keyboard combinations.
- [Ashes announcement](https://www.worthplaying.com/article/2009/5/11/news/61541-ashes-cricket-2009-wiips3x360pc-announced-screens/) (11 May 2009), [VideoGamer review](https://www.videogamer.com/reviews/ashes-cricket-2009-review/) (2009) and [PSU review](https://www.psu.com/reviews/ashes-cricket-2009-review/) (12 August 2009). The reviews discuss reading length, a timing aid, aiming against a radar field, bowling to a plan, catches and returns. VideoGamer also criticises awkward animation.
- [Cricket 07 stills](https://www.ps2home.co.uk/ea-sports-cricket-07/), gjweavr gameplay listings for [Cricket 07](https://www.youtube.com/watch?v=236YC6fXWTM) (19 July 2023) and [Ashes](https://www.youtube.com/watch?v=Al1dhzJncuk) (26 July 2023). Visual research was limited to stills and public listings. No frame timings or motion were inferred from continuous playback.
- [Player discussion](https://www.reddit.com/r/Cricket/comments/q225q3) (2021). Players differ on how well older presentation holds up. This is anecdotal evidence.

## Design interpretation

A beginner should be able to time a straight drive with one key and then learn to work a gap, read length and leave risky balls. Keep Powerplay's XI, toss and walkthrough. Give the player one consistent timing cue, keep the lens quiet while they commit, then follow the ball and delay crowd and umpire reactions until the result is visible. Leave time to read the field and call a run. Preserve the player's replay and camera choices.

## Implementation notes

The renderer and simulation remain shared by both builds. No new external assets, sounds or dependencies were added. The existing match types, roster data, camera controls and network messages remain in place.

- The landing ring, length label, auto step and footwork rewards now share the same short, good and full thresholds. The green band means a contact quality above 0.62 for the current preview. Timing changes the placement error as well as the quality.
- In a one-over check, three automatic four-bye calls exposed a keeper who judged the ball at the striker. Routine takes now use the projected glove position at 13.65 m on the pitch axis. The scoring rules for genuine byes are unchanged. Computer swing bowlers also aim fuller to reduce accidental wides.
- Catch timing uses elapsed time even after the trajectory stops. A take or drop is committed once. Cues, crowd, trail, signals and the existing sound effects follow the outcome. The camera and radar share the trajectory and gather duration.
- In PowerShell, run `node verify.cjs` with no flags for standalone, or set `$env:WEB='1'` to exercise the multi-file entry. The optional `RUN_CHECK=1` and `CATCH_CHECK=1` environment flags select the running and catching scenarios respectively. Run each scenario separately. The harness saves diagnostic JPEGs in the current directory, uses a controlled toss and seeded deliveries, and advances frames manually. It is a functional check, not a hardware benchmark.

## Animation and presentation pass

- The original rig and pavilion are built with Three.js by `node tools/make-assets.mjs` using Node 22.2+ with zlib CRC32. Run this after changing the asset generator. The normal build uses the checked-in assets. There are no Mixamo files, player scans or captured performances. The skinned GLB covers the torso, arms and thighs. Existing procedural heads, pads, shins, boots, gloves, decals and bats retain the team customisation.
- `src/rig.js` uses AnimationMixer and 150 ms crossfades. The ten clips include a neutral pose and nine shot motions with a shared backlift, strike and finish timeline. The Stroke control drives the existing hand targets and wrist angle. Procedural adjustments place the bat at the simulated ball. The articulated version remains available on load failure.
- `src/director.js` records local transforms per frame, interpolates positions, scales and rotations, and reduces the sample density on exceptionally long sequences. The tape lasts one delivery. At most 300 samples per phase are kept in Eco and 720 otherwise. It stores no video or audio. Side-on, end-on review, chase and rope views use the same physical trajectory.
- Static skylight occlusion and rib shadows on the roof and fascia use the original precomputed stands texture on the pavilion GLB. The rest of the stadium retains the existing procedural materials. Eco draws 1,024 additional foreground spectator cards in one instanced draw. Contact shadows, boot scuffs and pitch roughness remain in all tiers. Cinematic alone runs the depth-based ambient occlusion, highlight blur and grading pass. Other profiles release its render target.
- The mix reuses the project's existing bat body, nick, air, pad and timber layers. A thick edge combines body and nick. A missed swing reuses the air layer, a leave stays quiet, and the bails follow the initial impact. Crowd levels respond to the remaining balls, chase pressure and wickets. No downloaded recordings were incorporated.
- The `RHYTHM_CHECK=1` and `REVIEW_CHECK=1` browser scenarios exercise three timed taps and LBW tracking. Use each flag separately with `node verify.cjs`. The full match check tests preselection, replay camera transitions and score stability.

## Physics and match rules

Distances use metres. Positive z runs from the bowler towards the striker. The simulation uses seconds and gravity of 9.81 m/s². The difficulty setting and slow motion change the presentation clock. The ball has a 36 mm collision radius and a minimum on-screen size so it stays readable in distant camera views.

- Deliveries use an aimed trajectory with swing, seam and a pitch-dependent rebound. The delivery speed after the bounce carries through to the stumps. The review projection remains separate from the ball that strikes the pad.
- After bat contact the engine integrates drag, spin, gravity and turf resistance at 120 Hz. It compares bounce and boundary times within a step. Each venue uses its own boundary radius. The six distance measures carry to the first landing.
- Choose a return with the up arrow for the keeper or the down arrow for the bowler. The target locks when the fielder releases the ball. Overthrow boundaries use the runner positions at release. The bails start moving at the wicket event.
- The model uses tuned coefficients, a timing-based bat collision, simplified pad and catch volumes, and estimated running speeds. It does not model individual grass blades, cloth deformation, player collisions or the stadium seats as rigid bodies. Computer-controlled runs are estimates. A leave assumes no pad contact.

Run `node --test test-physics.mjs` for focused checks and `npm test` for the complete suite. The focused tests cover both batting hands, all delivery families, all pitch types, each venue, both throwing ends and different frame rates.

## Decision reviews

In CPU matches and pass-and-play, each team gets two unsuccessful challenges per innings. Pause to check both balances. Practice gives you unlimited challenges on either side. Online play and the introductory walkthrough keep their existing decisions.

- For an LBW or caught-behind appeal, the side disadvantaged by the call can press **R** or select **Review** within eight seconds. **Enter** accepts the original decision. An expired countdown accepts it too. On a standard controller the top face button requests a review and the bottom one accepts.
- LBW tracking shows pitching, impact and projected wicket contact. The live ball still rebounds from the pad. Caught-behind reviews use the simulated edge and completed keeper take. A dropped catch cancels the appeal.
- The initial umpire estimate can differ from the recorded contact. An overturned decision or Umpire’s Call keeps the review. On Umpire’s Call the on-field decision stands. An unsuccessful review spends one challenge.
- The third umpire checks close returns and stumpings automatically, without spending a challenge. Use **Enter** to skip the evidence or continue after the decision. Once the score is posted, **R** plays an ordinary replay.

Run `node --test test-review.mjs` for the decision logic. Run `node verify.cjs` separately with `REVIEW_CHECK=1` for ball tracking and `DRS_CHECK=1` for a match with a failed review, save and resume, and a timed-out appeal.

## Super Overs

Quick matches, T20s, ODIs, series and knockout games go to a Super Over when the chase finishes level. Tests and practice keep their existing formats. The chasing team bats first in the next round. If scores are still level after both sides bat, the game opens another round.

- Choose the striker, non-striker and next batter when batting. Picking a name already in another slot swaps those players. Choose a bowler before fielding. In pass-and-play you can set both teams’ choices. Online games use automatic nominations.
- Each side gets six legal balls or two wickets. Wides and no-balls add runs without using a legal ball. A winning extra ends the chase immediately. Five fielders can stand outside the circle. In offline matches both teams start each Super Over innings with one review.
- The previous Super Over bowler sits out the next round. Dismissed Super Over batters sit out later rounds. If fewer than three players remain in the XI, the game readmits the earliest dismissals needed to fill the three places.
- The scorecard labels each round separately. The decider counts towards the match result, series and progression through the cup. Only regulation figures count towards player and career totals.

Run `node --test test-super-over.mjs` for scoring, eligibility, repeated ties and the simulated knockout bracket. Set `SUPER_CHECK=1` when running `node verify.cjs` for the browser scenario covering substitutions, saves, a chase and a repeat Super Over in a cup semi-final.
