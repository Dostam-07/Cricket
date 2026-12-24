# Reference study — Cricket 07 and Ashes Cricket 2009

Research date: 24 December 2026. Sources are public pages read as text (no videos were
played in this environment). Anything that describes motion and is not stated in a
published source is tagged **[VERIFY]** and needs a clip or notes from the product owner.
No third-party assets, models, audio or text were imported into the project; this file
only records observations that guide original work.

## Sources

| Ref | Source | Date on page | Read |
| --- | --- | --- | --- |
| D1 | Worthplaying, *Cricket 07 (PS2/PC) Developer Diary #1* — https://www.worthplaying.com/article/2006/11/2/news/37478-cricket-07-ps2pc-developer-diary-1/ | 2 Nov 2006, 12:14 a.m. PST | full text |
| D2 | Worthplaying, *Developer Diary #2* — https://www.worthplaying.com/article/2006/11/3/news/37498-cricket-07-ps2pc-developer-diary-2/ | 3 Nov 2006, 12:37 a.m. PST | full text |
| D3 | Worthplaying, *Developer Diary #3* (Justin Forrest, producer) — https://worthplaying.com/article/2006/11/13/news/37744-cricket-07-ps2pc-developer-diary-3 | 13 Nov 2006, 5:14 p.m. PST | full text |
| GS | GameSpot, *Cricket 07 Review* (Randolph Ramsay) — https://www.gamespot.com/reviews/cricket-07-review/1900-6162251/ | 23 Nov 2006 (re-dated 25 Jun 2007) | article text via search index; the live page blocks automated fetch |
| VG07 | VideoGamer, *EA Sports Cricket 07 Review* (Tom Orry) — https://www.videogamer.com/reviews/ea-sports-cricket-07-review/ | 28 Nov 2006 (updated 6 Jun 2021) | full text |
| VG09 | VideoGamer, *Ashes Cricket 2009 Review* (Tom Orry) — https://www.videogamer.com/reviews/ashes-cricket-2009-review | 2009 (updated 6 Jun 2021) | full text |
| GP | Gamepeople / Sports Gamer, *Cricket 07 PS2 Review* — https://www.gamepeople.co.uk/sports_ps2_cricket07.html | 6 May 2009 | full text |
| GFAQ | GameFAQs user review, *Cricket 07* (hotpiesauce) — https://gamefaqs.gamespot.com/ps2/935546-cricket-07/reviews/112723 | 17 Apr 2007 | text via search index |
| EA | EA's Cricket 07 page — https://www.ea.com/en-gb/games/cricket/cricket-2007 | — | returns the EA 404 page at the time of reading; no content used |

## Published observations by topic

### Run-up and camera movement before release
- D3: the default batting camera was widened and made more dynamic *specifically* so the
  bowler's run-in is visible and anticipated. Earlier EA Cricket cameras were tighter and
  the bowler "would almost magically appear at the edge of the screen and immediately bowl".
  "The build up to the ball being released was lost."
- D3: two reverse-perspective ("facing the bowler") cameras exist; the *Behind Batsman* cam
  makes the batter and keeper **semi-transparent** so the pitch marker stays readable; the
  new *Flip Cam* sits where the marker is visible without transparency and **flips for a
  left-hander**.
- D3: a third fielding camera by default shows much more of the field than the close
  fielding camera of the earlier games, specifically to help shot placement decisions.
- D3: the picture-in-picture window shows the **bowler side-on during the run-up** (in the
  style of TV run-up cameras) and the batter's shot live afterwards.
- Exact run-up length (metres/seconds), the camera easing curve and the point where the
  camera settles before release are not published. **[VERIFY — clip request]**

### How early the batter can read line and length
- D1: by default the player chooses shot, direction and timing; advanced controls add
  front/back-foot choice. D3 adds that the optional timing gauge is off by default and
  exists to teach the timing windows of the different shots.
- GS: at easier difficulties boundaries were "criminally easy"; on higher difficulties
  "timing and placement become much more crucial"; lower-order batters get "significantly
  smaller" timing windows and the timing gauge becomes essential.
- The number of milliseconds of flight over which a delivery's line and length become
  readable is not published. **[VERIFY — clip request]**

### Backlift, trigger movement, contact, follow-through, recovery into running
- Described only qualitatively in reviews. VG09 criticises Ashes 2009 for "wooden
  animations" and "clunky" transitions that "don't blend into one another well at all".
- No published frame-by-frame detail exists for either game. **[VERIFY — clip request]**
  This is the single biggest gap for Phase 1 animation timing: we need 2–3 short clips
  (batting stance → drive, bowling run-up → follow-through, fielder collect → throw).

### Camera cuts after contact
- D3 describes the batting, reverse and fielding cameras, and the PIP; it does not
  describe auto-cut direction after contact.
- Sequence and timing of cuts (follow → fielder → boundary camera → interview) for
  singles, fours, sixes, catches and wickets are **[VERIFY — clip request]**.
- VG07 criticises the ball "warping" into a fielder's hands — our director must always
  show the ball travelling to the catcher without teleporting.

### Crowd, commentary and umpire reaction timing
- VG09: Ashes 2009 has "a strange delay when a wicket is taken — you'll know you're out
  but the fielders won't react … a second later they'll all leap into the air". Lesson:
  keep any reaction delay short and motivated (ball must reach the stumps/hands first).
- VG07: commentary "often get things totally wrong, both in terms of who is at the crease
  and what has just happened" — the commentary mapping must be checked against state.
- D3 confirms the HUD's PIP shows the batsman's shot in realtime after contact.
- Exact milliseconds for crowd swell and umpire signals are **[VERIFY — clip request]**.

### What players praised
- GS: "EA's best effort at replicating the sport to date"; Century Stick "feels more
  intuitive than the old button-mapped method"; huge shot variety.
- D1/D3: the wider batting camera showing the run-up; the fielding radar with four custom
  field slots; the optional timing gauge.
- GFAQ: presentation of statistics (wagon wheel, Manhattan, spider, heartbeat graphs).
- GP: TV-like presentation and commentary.

### What players criticised (must not repeat)
- GS/VG07/GP: bowling is a finicky, tedious meter; "finicky bowling controls" are the main
  weakness, touchy aim. Design rule for Phase 2: forgiving aim movement, a clear sweet
  spot, and consistency rewarded.
- VG07: ball warping into fielders, bails coming off after missing by inches (visual
  outcome must match the simulated geometry).
- VG07/GS: easy difficulty is a boundary slugfest; hard is a grind. Keep timing windows
  and shot quality readable at all levels.
- VG09: wooden/clunky animation blending and a one-second delayed wicket reaction.
- VG09: frame rate "a fraction too slow" — keep the HD tier within budget and provide
  Eco/lite fallbacks.
- GP/GFAQ: long bowling innings become tedious — keep the match flow brisk.

## Design implications for Powerplay HD (original work)

1. Keep the delivery build-up visible: the batting camera holds still while the player
   reads the ball, with the bowler's run-in framed (D3).
2. A short, physics-justified outcome delay (ball reaches the stumps/gloves first), then
   reaction — never a blanket one-second pause (VG09).
3. Every cut motivated by the ball; no teleporting (VG07).
4. Bowling aim must be easy to move and hard to perfect, with visible length/line feedback
   (GS/VG07).
5. Animation blending and recovery into running are the highest visual priorities (VG09).
6. Commentary must only name players and events that match the current state (VG07).

## Open [VERIFY] items

1. Run-up length and camera movement before release — need a clip or timings.
2. How early line/length is readable at each difficulty — need a clip.
3. Backlift, trigger movement, contact, follow-through and recovery timing — need clips.
4. Camera cut sequence/timing after contact for singles, boundaries, catches, wickets.
5. Crowd, commentary and umpire reaction timings.
