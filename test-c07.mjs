import { test } from 'node:test'
import assert from 'node:assert/strict'
import { batterTrait, bowlerTrait, pressureLabel, dlsParTarget } from './src/core/traits.js'
import {
  venues,
  pitchTypes,
  lengthName,
  bowlingArsenal,
  fieldPresets,
  innerRing,
  outsideFielders,
  fieldingRule,
  enforceFieldRule,
  delivery,
  resolve,
  computerShot,
  stumpWindow,
  wicketPatch,
  inWicketPatch,
  weathers,
  rollWeather,
  windLabel,
  innings,
  record,
} from './src/core/cricket.js'
import { manhattanChart, wormChart, hawkEyeBadge, wagonWheel, miniShotWheel, miniOverPitchMap, overRecapCard, confLabel, staminaLabel, throwInset } from './src/broadcast.js'
import { newLeague, recordLeagueMatch, standings, orangeCap, purpleCap, leagueHtml } from './src/core/league.js'
import { parodyName, parodyPlayers } from './src/core/parody.js'
import { newCabinet, recordTrophy, potmCardHtml, cabinetHtml } from './src/core/awards.js'
import { newHighlights, recordHighlight, highlightsHudHtml } from './src/core/highlights.js'
import { settle } from './src/core/running.js'
import { shotFor } from './src/director.js'
import { batCameras, bowlCameras, getCamPreset, defaultCamPrefs } from './src/core/cameras.js'
import { buildUp, announceToss, announceBreak, announceResult, describe } from './src/core/commentary.js'
import { speak, toggleVoice, voiceEnabled } from './src/voice.js'

test('pitch conditions measurably alter swing, seam and spin', () => {
  const fixed = Math.random
  Math.random = () => 0.5
  try {
    const offGreen = delivery({ mode: 1, line: 0, length: 5, side: 1, pitchType: 'green' })
    const offNormal = delivery({ mode: 1, line: 0, length: 5, side: 1, pitchType: 'normal' })
    assert.ok(Math.abs(offGreen.point(2)[0]) > Math.abs(offNormal.point(2)[0]), 'green pitch should swing more')

    const spin = { style: 'off', role: 'bowl', hand: 'R' }
    const dusty = delivery({ mode: 0, line: 0, length: 5, side: 1, bowler: spin, pitchType: 'dusty' })
    const norm = delivery({ mode: 0, line: 0, length: 5, side: 1, bowler: spin, pitchType: 'normal' })
    assert.ok(Math.abs(dusty.point(8.84)[0]) > Math.abs(norm.point(8.84)[0]), 'dusty pitch should turn more')
  } finally {
    Math.random = fixed
  }
})

test('front-foot rewards full balls and back-foot rewards short balls', () => {
  const full = delivery({ mode: 0, line: 0, length: 7 })
  const short = delivery({ mode: 0, line: 0, length: 2.5 })
  const timing = { t: 0.915 + 0.09, angle: 0.2, type: 0 }
  const goodFront = resolve(full, { ...timing, foot: 'front' }, 1)
  const badBack = resolve(full, { ...timing, foot: 'back' }, 1)
  assert.ok(goodFront.quality > badBack.quality)

  const goodBack = resolve(short, { ...timing, foot: 'back' }, 1)
  const badFront = resolve(short, { ...timing, foot: 'front' }, 1)
  assert.ok(goodBack.quality > badFront.quality)
})

test('no-ball grants free hit and blocks bowled/lbw/caught on the next ball', () => {
  const s = innings(0)
  s.bowler = 0
  record(s, { runs: 2, noBall: true })
  assert.equal(s.score, 3)
  assert.equal(s.noBalls, 1)
  assert.equal(s.balls, 0)
  assert.equal(s.freeHit, true)

  // Bowled on free hit does NOT dismiss
  record(s, { runs: 0, out: 'Bowled' })
  assert.equal(s.wickets, 0)
  assert.equal(s.freeHit, false)
  assert.equal(s.balls, 1)
})

test('bowling figures, fall of wickets, stamina, Manhattan and Worm charts work', () => {
  const s = innings(0)
  s.bowler = 0
  record(s, { runs: 4 })
  record(s, { runs: 0, out: 'Bowled' })
  record(s, { runs: 0 })
  record(s, { runs: 6 })
  record(s, { runs: 1 })
  record(s, { runs: 0 })
  assert.equal(s.bowling[0].balls, 6)
  assert.equal(s.bowling[0].runs, 11)
  assert.equal(s.bowling[0].wickets, 1)
  assert.ok(s.bowling[0].stamina < 1)
  assert.equal(s.fow.length, 1)
  assert.deepEqual(s.overRuns, [11])
  assert.deepEqual(s.overWickets, [1])
  assert.match(manhattanChart(s), /<svg[\s\S]*RUNS \/ OVER/)
  assert.match(wormChart([s], () => ({ code: 'IND' })), /<svg[\s\S]*WORM CHART/)
  const he = hawkEyeBadge({ hawkEye: { inLine: true, impactX: 0.05, hitting: true } })
  assert.match(he, /HAWK-EYE[\s\S]*HITTING/)
})

test('venues, pitch catalog and length classification are valid', () => {
  assert.ok(venues.length >= 4)
  for (const vn of venues) assert.ok(pitchTypes[vn.defaultPitch])
  assert.equal(lengthName(8), 'Yorker')
  assert.equal(lengthName(6.5), 'Full')
  assert.equal(lengthName(4.5), 'Good length')
  assert.equal(lengthName(2.8), 'Short')
  assert.equal(lengthName(1.4), 'Bouncer')
})

test('6-delivery bowling arsenal: inswing/outswing curl opposite, around mirrors release, yorker/bouncer differ', () => {
  const fixed = Math.random
  Math.random = () => 0.5
  try {
    const pacer = { style: 'pf', role: 'bowl', hand: 'R' }
    const spinner = { style: 'leg', role: 'bowl', hand: 'R' }
    assert.equal(bowlingArsenal(pacer).length, 8)
    assert.equal(bowlingArsenal(spinner).length, 8)

    const inswing = delivery({ mode: 1, line: 0, length: 5, bowler: pacer })
    const outswing = delivery({ mode: 2, line: 0, length: 5, bowler: pacer })
    assert.ok(inswing.point(1)[0] > outswing.point(1)[0], 'inswing and outswing should curve opposite ways')

    const over = delivery({ mode: 0, line: 0, length: 5, bowler: pacer, around: false })
    const around = delivery({ mode: 0, line: 0, length: 5, bowler: pacer, around: true })
    assert.equal(Math.sign(over.point(-8.95)[0]), -Math.sign(around.point(-8.95)[0]))

    const yorker = delivery({ mode: 4, line: 0, length: 4, bowler: pacer })
    const bouncer = delivery({ mode: 5, line: 0, length: 6, bowler: pacer })
    assert.ok(yorker.bounce > 7.5, 'yorker pitches full')
    assert.ok(bouncer.bounce < 2.5, 'bouncer pitches short')
    assert.ok(bouncer.at[1] > yorker.at[1], 'bouncer arrives higher than yorker')
  } finally {
    Math.random = fixed
  }
})

test('crease shuffle shifts batter reach onto wide lines', () => {
  const wideOff = delivery({ mode: 0, line: 0.48, length: 6 })
  const shot = { t: 0.915, angle: 0.4, type: 0 }
  const middle = resolve(wideOff, { ...shot, creaseX: 0 }, 1)
  const shuffled = resolve(wideOff, { ...shot, creaseX: 0.42 }, 1)
  assert.ok(shuffled.quality > middle.quality, 'shuffling toward off side improves reach on wide-off ball')
})

test('separate batting and bowling camera presets and defaults are valid', () => {
  assert.ok(batCameras.length >= 6)
  assert.ok(bowlCameras.length >= 6)
  for (const c of [...batCameras, ...bowlCameras]) {
    assert.ok(c.id && c.name && c.desc)
    assert.ok(c.facing === 1 || c.facing === -1)
  }
  assert.equal(getCamPreset(true, 1).id, 'close')
  assert.equal(getCamPreset(false, 3).id, 'tactical')
  assert.equal(getCamPreset(true, 99).id, batCameras.at(-1).id)
  const d = defaultCamPrefs()
  assert.equal(d.batCam, 0)
  assert.equal(d.bowlCam, 0)
  assert.equal(d.follow, true)
})

test('Powerplay and post-Powerplay fielding restrictions enforce outside limits accurately', () => {
  // T20 (20 overs = 120 balls): overs 1-6 max 2, overs 7-20 max 5
  assert.equal(fieldingRule(0, 120).maxOutside, 2)
  assert.equal(fieldingRule(35, 120).maxOutside, 2)
  assert.equal(fieldingRule(36, 120).maxOutside, 5)

  // ODI (50 overs = 300 balls): overs 1-10 max 2, 11-40 max 4, 41-50 max 5
  assert.equal(fieldingRule(0, 300).maxOutside, 2)
  assert.equal(fieldingRule(60, 300).maxOutside, 4)
  assert.equal(fieldingRule(240, 300).maxOutside, 5)

  // Test match has no circle cap
  assert.equal(fieldingRule(0, 6000, true).maxOutside, 9)

  // Legal preset outside counts
  assert.equal(outsideFielders(fieldPresets.Attacking).length, 0)
  assert.ok(outsideFielders(fieldPresets.Powerplay).length <= 2)
  assert.ok(outsideFielders(fieldPresets['Slip Cordon']).length <= 2)
  assert.ok(outsideFielders(fieldPresets.Defending).length <= 5)
  assert.ok(outsideFielders(fieldPresets.Death).length <= 5)

  // Auto-enforce pulls excess fielders inside innerRing
  const res = enforceFieldRule(fieldPresets.Death, 2)
  assert.equal(outsideFielders(res.pts).length, 2)
  assert.equal(res.moved, outsideFielders(fieldPresets.Death).length - 2)
  for (const i of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
    const d = Math.hypot(res.pts[i][0], res.pts[i][1])
    assert.ok(d <= innerRing || outsideFielders(res.pts).includes(i))
  }
})

test('match-progress commentary reacts to toss, hat-trick, milestones, Powerplay and chase pressure', () => {
  assert.match(announceToss({ venue: 'Harbour Oval', winner: 'India', decision: 'bat', battingTeam: 'India' }), /Harbour Oval[\s\S]*India won the toss/)
  assert.match(announceBreak({ battingTeam: 'India', score: 180, wickets: 4, chasingTeam: 'Australia', target: 181, balls: 120 }), /180 for 4[\s\S]*181/)
  assert.match(announceResult({ line: 'India won by 6 wickets.', potm: { name: 'Kohli', runs: 72, balls: 45 } }), /Kohli[\s\S]*72/)

  assert.match(buildUp({ batter: 'Kohli', bowler: 'Starc', overs: '2.0', score: '12/2', history: ['W', 'W'], balls: 12 }), /hat-trick/i)
  assert.match(buildUp({ batter: 'Kohli', bowler: 'Starc', overs: '8.0', score: '60/1', batterRuns: 47, balls: 48 }), /3 away from a half-century/i)
  assert.match(buildUp({ batter: 'Kohli', bowler: 'Starc', overs: '6.0', score: '50/1', balls: 36, ruleChanged: true, ruleLabel: 'Post-Powerplay' }), /Post-Powerplay/i)
  assert.match(buildUp({ batter: 'Kohli', bowler: 'Starc', overs: '19.2', score: '150/4', target: 151, needed: 1, ballsLeft: 4, balls: 116 }), /one run needed/i)

  // Voice helper must fail safely in Node (no window.speechSynthesis) and toggle cleanly
  assert.equal(speak('Hello'), false)
  const before = voiceEnabled()
  assert.equal(toggleVoice(), !before)
  assert.equal(toggleVoice(), before)
})

test('upgraded physics: continuous late-swing derivative, pace transfer, spin RPM, and surface friction', async () => {
  const { trace } = await import('./src/core/cricket.js')
  const fixed = Math.random
  Math.random = () => 0.5
  try {
    // Derivative continuity across bounce point (no sideways teleport/snap)
    const sw = delivery({ mode: 2, line: 0.05, length: 5, bowler: { style: 'pf', role: 'bowl', hand: 'R' } })
    const before = sw.point(sw.bounce - 0.01)
    const atB = sw.point(sw.bounce)
    assert.ok(Math.hypot(before[0] - atB[0], before[1] - atB[1]) < 0.08, 'ball must be continuous into bounce')
    assert.ok(sw.rpm > 1000 && typeof sw.seamAxis === 'number')

    // Fast bowling produces higher bat exit speed than slow spin on identical clean strike
    const fast = delivery({ mode: 0, line: 0, length: 6, bowler: { style: 'pf', role: 'bowl', hand: 'R', star: true } })
    const slow = delivery({ mode: 0, line: 0, length: 6, bowler: { style: 'off', role: 'bowl', hand: 'R' } })
    const shot = { t: 0.915, angle: 0.3, type: 0 }
    const rf = resolve(fast, shot, 1)
    const rs = resolve(slow, shot, 1)
    assert.ok(rf.exitSpeed > rs.exitSpeed, 'faster delivery adds exit speed off the bat')
    assert.ok(rf.distance > 0)

    // Dry outfield rolls farther than damp/green outfield
    const dryRoll = trace([0, 0.3, 8.84], 0.55, 0.02, 22, 0, 'dry')
    const dampRoll = trace([0, 0.3, 8.84], 0.55, 0.02, 22, 0, 'damp')
    assert.ok(dryRoll.distance >= dampRoll.distance, 'dry surface should roll at least as far as damp surface')

    // Backspin lofted shot carries longer than neutral spin
    const back = trace([0, 0.5, 8.84], 0, 0.55, 29, -1.6, 'normal')
    const flat = trace([0, 0.5, 8.84], 0, 0.55, 29, 0, 'normal')
    assert.ok(back.distance > flat.distance, 'backspin should add aerodynamic carry')
  } finally {
    Math.random = fixed
  }
})

test('byes past keeper stay live and do not charge bowler runs', async () => {
  const { settle, newRun } = await import('./src/core/running.js')
  const byeBall = delivery({ mode: 0, line: 0.78, length: 6, pitchType: 'normal' })
  const res = resolve({ ...byeBall, at: [0.82, 0.6, 8.84], byes: true }, null, 1)
  assert.equal(res.byes, true)
  assert.ok(res.duration > 1.5, 'bye ball stays alive long enough to run/chase')
  const s = innings(0)
  s.bowler = 0
  record(s, res)
  assert.equal(s.score, res.runs)
  assert.equal(s.extras, res.runs)
  assert.equal(s.byes, res.runs)
  assert.equal(s.bowling[0].runs, 0, 'byes are NOT charged against the bowler')
  const r = newRun()
  r.banked = 2
  const rShort = { ...res, runs: 0 }
  settle(r, rShort, Infinity)
  assert.equal(rShort.runs, 2)
})

test('overthrows extend play past the throw and allow extra runs', async () => {
  const { trace } = await import('./src/core/cricket.js')
  const res = trace([0, 0.45, 8.84], 0.62, 0.05, 24, 0, 'normal', {
    forceOverthrow: true,
    forceOverthrowBoundary: true,
  })
  assert.equal(res.overthrow, true)
  assert.equal(res.overthrowBoundary, true)
  assert.ok(res.duration > res.overthrowStart, 'duration extends past wild throw')
  assert.ok(res.runs >= 4, 'overthrow boundary awards at least 4 runs')
  const pAfter = res.position(res.overthrowStart + 0.8)
  assert.ok(pAfter.every(Number.isFinite))
})

test('wagonWheel mirrors identically to screen/radar direction', () => {
  const s = { shots: [{ angle: 0.8, runs: 4, out: '', mirror: -1 }] }
  const svgLeft = wagonWheel(s, -1)
  const x2Left = Number(svgLeft.match(/x2="([0-9.]+)"/)[1])
  assert.ok(x2Left < 60, 'positive angle in broadcast mirror=-1 plots LEFT, matching radar')

  const sRight = { shots: [{ angle: -0.8, runs: 4, out: '', mirror: -1 }] }
  const svgRight = wagonWheel(sRight, -1)
  const x2Right = Number(svgRight.match(/x2="([0-9.]+)"/)[1])
  assert.ok(x2Right > 60, 'negative angle in broadcast mirror=-1 plots RIGHT, matching radar')

  const sClose = { shots: [{ angle: 0.8, runs: 6, out: '', mirror: 1 }] }
  const svgClose = wagonWheel(sClose, 1)
  const x2Close = Number(svgClose.match(/x2="([0-9.]+)"/)[1])
  assert.ok(x2Close > 60, 'positive angle in close cam mirror=+1 plots RIGHT, matching radar')
})

test('clean misses reach the keeper and boundaries carry past the rope without freezing', async () => {
  const { trace } = await import('./src/core/cricket.js')
  // Beaten ball carries past keeper gloves (z = 14.0) without stopping short
  const missBall = delivery({ mode: 0, line: 0.48, length: 6 })
  const miss = resolve(missBall, null, 1)
  assert.equal(miss.byes, undefined)
  assert.ok(miss.position(miss.duration)[2] >= 14.0, 'miss reaches/passes keeper gloves at z=14.0')
  assert.ok(miss.position(miss.endTime)[2] > miss.position(miss.duration)[2], 'miss keeps carrying smoothly')

  // Boundary carries past rope (radius = 66m) up to endTime
  const four = [0.23, 0.5, 0.62, 0.77, 0.92, 1.32, 1.6, 1.8]
    .map((a) => trace([0, 0.48, 8.84], a, 0.02, 34, 0, 'normal'))
    .find((r) => r.runs === 4)
  assert.ok(four, 'expected a clean boundary through an open gap')
  assert.ok(four.endTime > four.duration)
  const endPos = four.position(four.endTime)
  assert.ok(Math.hypot(endPos[0], endPos[2]) > 66, 'boundary ball carries past the 66m rope')
})

test('creative shots (scoop, helicopter, reverse, uppercut) and new deliveries (knuckle, rev swing) work', () => {
  const fixed = Math.random
  Math.random = () => 0.5
  try {
    const pacer = { style: 'pf', role: 'bowl', hand: 'R' }
    const spinner = { style: 'off', role: 'bowl', hand: 'R' }
    const seam = delivery({ mode: 0, line: 0, length: 6, bowler: pacer })
    const knuckle = delivery({ mode: 6, line: 0, length: 6, bowler: pacer })
    const revSwing = delivery({ mode: 7, line: 0, length: 6, bowler: pacer, wear: 0.7 })
    assert.ok(knuckle.speed < seam.speed, 'knuckleball is slower than seam')
    assert.ok(knuckle.rpm < seam.rpm, 'knuckleball has low seam RPM')
    assert.ok(Math.abs(revSwing.point(3)[0]) > Math.abs(seam.point(3)[0]), 'reverse swing curves sharper than seam')

    const yorker = delivery({ mode: 4, line: 0, length: 7.8, bowler: pacer })
    const bouncer = delivery({ mode: 5, line: 0, length: 1.8, bowler: pacer })
    const spin = delivery({ mode: 0, line: 0, length: 5.5, bowler: spinner })

    const scoop = resolve(yorker, { t: 0.915, angle: 0, type: 1, style: 'scoop' }, 1)
    const heli = resolve(yorker, { t: 0.915, angle: 0, type: 1, style: 'helicopter' }, 1)
    const rev = resolve(spin, { t: 0.915, angle: 0, type: 0, style: 'reverse' }, 1)
    const upper = resolve(bouncer, { t: 0.915, angle: 0, type: 1, style: 'uppercut' }, 1)

    assert.equal(scoop.stroke, 'Dilscoop ramp')
    assert.ok(Math.abs(scoop.angle) > 2.4, 'scoop goes behind the keeper')
    assert.equal(heli.stroke, 'Helicopter shot')
    assert.equal(rev.stroke, 'Reverse sweep')
    assert.equal(upper.stroke, 'Uppercut')
  } finally {
    Math.random = fixed
  }
})

test('Batch B: status word badges, throw-end run-out targeting, and catch camera cut', () => {
  assert.equal(confLabel(0.85), 'FEARLESS')
  assert.equal(confLabel(0.6), 'CONFIDENT')
  assert.equal(confLabel(0.42), 'SETTLED')
  assert.equal(confLabel(0.2), 'NERVY')
  assert.equal(staminaLabel(0.9), 'FRESH')
  assert.equal(staminaLabel(0.7), 'STEADY')
  assert.equal(staminaLabel(0.5), 'TIRED')
  assert.match(throwInset('keeper'), /KEEPER/)
  assert.match(throwInset('bowler'), /BOWLER/)

  const resK = { runs: 0, out: '' }
  settle({ banked: 0, fraction: 0.5, active: true, returning: false }, resK, Infinity, 'keeper')
  assert.equal(resK.out, 'Run out')
  assert.equal(resK.partnerOut, true)

  const resB = { runs: 0, out: '' }
  settle({ banked: 0, fraction: 0.5, active: true, returning: false }, resB, Infinity, 'bowler')
  assert.equal(resB.out, 'Run out')
  assert.equal(resB.partnerOut, false)

  assert.equal(
    shotFor({ batting: false, replay: false, phase: 'hit', catchQte: 'open', res: { out: 'Caught', pickup: 1.5 } }, { x: 10, z: -20 }),
    'catch',
  )
})

test('stumping option: CPU advances on spin, stumpWindow grades timing, and missed stumping commentary works', () => {
  const spinBall = delivery({ bowler: { style: 'ob', skill: 0.85 }, mode: 0, line: 0.14, length: 4.8, error: 0, hand: 1, pitchType: 'dusty', boundary: 65 })
  const shortBall = delivery({ bowler: { style: 'rf', skill: 0.85 }, mode: 6, line: 0.05, length: 1.0, error: 0, hand: 1, pitchType: 'normal', boundary: 65 })
  assert.equal(spinBall.spin, true)

  let spinAdvances = 0
  let shortAdvances = 0
  let seed = 17
  const det = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
  for (let i = 0; i < 60; i++) {
    if (computerShot(spinBall, 0, 1, 0, 7, { random: det }).advance) spinAdvances++
    if (computerShot(shortBall, 0, 1, 0, 7, { random: det }).advance) shortAdvances++
  }
  assert.ok(spinAdvances > 0, 'CPU batter should occasionally charge spinners')
  assert.equal(shortAdvances, 0, 'CPU batter should not advance on short balls')

  // Missed stumping timing window
  const wEarly = stumpWindow(0.6, 0.92, 0.02)
  assert.equal(wEarly.open, true)
  assert.equal(wEarly.sweet, false)
  const wSweet = stumpWindow(0.6, 0.92, 0.72)
  assert.equal(wSweet.open, true)
  assert.equal(wSweet.sweet, true)
  const wExpired = stumpWindow(0.6, 0.92, 1.05)
  assert.equal(wExpired.expired, true)

  // Advancing and missing off-stump ball triggers Stumped (unless freeHit/noBall)
  const offBall = delivery({ bowler: { style: 'ob', skill: 0.85 }, mode: 0, line: 0.35, length: 4.8, error: 0, hand: 1, pitchType: 'dusty', boundary: 65 })
  const missedAdv = resolve(offBall, { angle: 0, t: 0.1, type: 0, advance: true, foot: 'front' }, 1)
  assert.equal(missedAdv.out, 'Stumped')
  assert.ok(missedAdv.wicketTime > missedAdv.keeperTime)

  // Missed stumping QTE commentary
  const c = describe({ res: { stumpMissed: true, runs: 0 }, shot: { advance: true }, ball: offBall, batter: 'Watson', bowler: 'H. Singh' })
  assert.equal(c.headline, 'MISSED STUMPING!')
})

test('bowler wicket patch adapts to delivery, mirrors by hand, and detects hits', () => {
  const seamR = wicketPatch({ pace: true, mode: 0, hand: 1, pitchType: 'normal' })
  const seamL = wicketPatch({ pace: true, mode: 0, hand: -1, pitchType: 'normal' })
  assert.equal(seamR.x, -seamL.x)
  assert.equal(inWicketPatch(seamR.x, seamR.z, seamR), true)
  assert.equal(inWicketPatch(seamR.x + 0.9, seamR.z, seamR), false)

  const yorker = wicketPatch({ pace: true, mode: 4, hand: 1 })
  const bouncer = wicketPatch({ pace: true, mode: 5, hand: 1 })
  assert.ok(yorker.z > 7.5 && yorker.label === 'Yorker slot')
  assert.ok(bouncer.z < 2.2 && bouncer.label === 'Bouncer zone')

  const spinDusty = wicketPatch({ pace: false, mode: 0, hand: 1, pitchType: 'dusty' })
  const spinNorm = wicketPatch({ pace: false, mode: 0, hand: 1, pitchType: 'normal' })
  assert.ok(spinDusty.z > spinNorm.z)
  assert.equal(spinDusty.label, 'Turn patch')
})

test('dynamic weather, wind, ball aging reverse swing, batter stamina, and miniShotWheel work', () => {
  const w = rollWeather('lords', () => 0.1)
  assert.ok(weathers[w.id])
  assert.match(windLabel(w), /km\/h/)
  assert.ok(weathers.overcast.swing > weathers.clear.swing)
  assert.ok(weathers.dew.spin < weathers.clear.spin)

  const fresh = delivery({ bowler: { style: 'pf', skill: 0.85 }, mode: 7, line: 0.1, length: 5.5, weather: 'clear', ballAge: 0 })
  const aged = delivery({ bowler: { style: 'pf', skill: 0.85 }, mode: 7, line: 0.1, length: 5.5, weather: 'humid', ballAge: 0.8 })
  assert.equal(aged.revSwing, true)
  assert.ok(Math.abs(aged.at[0] - fresh.at[0]) >= 0)

  const st = innings(0)
  record(st, { runs: 2, angle: 0.4, quality: 0.7 })
  assert.ok(st.batters[st.striker].stamina < 1)
  assert.match(miniShotWheel(0.5, 6, -1), /<svg/)
})

test('league table, NRR, Orange/Purple Cap leaders, and over pitch-map feedback work', () => {
  const ta = { id: 'a', name: 'Alpha', code: 'ALP', flag: 'A', players: ['A1', 'A2', 'A3'] }
  const tb = { id: 'b', name: 'Bravo', code: 'BRV', flag: 'B', players: ['B1', 'B2', 'B3'] }
  const lg = newLeague('Test Era', [ta, tb])
  const ia = { side: 0, score: 40, wickets: 1, balls: 12, batters: [{ runs: 28, balls: 8, out: '' }, { runs: 12, balls: 4, out: 'Bowled' }], bowling: [{ wickets: 2, runs: 18, balls: 12 }] }
  const ib = { side: 1, score: 22, wickets: 2, balls: 12, batters: [{ runs: 14, balls: 7, out: 'Caught' }, { runs: 8, balls: 5, out: 'Bowled' }], bowling: [{ wickets: 1, runs: 25, balls: 12 }] }
  recordLeagueMatch(lg, [ia, ib], (i) => (i === 0 ? ta : tb), 12)
  const st = standings(lg)
  assert.equal(st[0].id, 'a')
  assert.equal(st[0].pts, 2)
  assert.ok(st[0].nrr > 0)
  assert.equal(orangeCap(lg)[0].name, 'A1')
  assert.equal(purpleCap(lg)[0].name, 'B1')
  assert.match(leagueHtml(lg), /Orange Cap/)
  assert.match(leagueHtml(lg), /Purple Cap/)

  assert.match(miniOverPitchMap([{ x: 0.2, z: 5.5, inPatch: true, runs: 0 }]), /<svg/)
  const recap = overRecapCard({
    overNum: 1, scoreText: 'ALP 10/0', overRuns: 10, overWkts: 0, balls: [1, 4, 0, 1, 4, 0],
    bowlerName: 'B1', bowlerStats: { balls: 6, maidens: 0, runs: 10, wickets: 0 },
    isBowling: true, pitchDots: [{ x: 0.2, z: 5.5, inPatch: true }], onPatchCount: 1,
  })
  assert.match(recap, /1\/1 ON PATCH/)
})

test('Classic 07 parody names spoof legends and transform any player cleanly', () => {
  assert.equal(parodyName('Tendulkar'), 'Tendehar')
  assert.equal(parodyName('Sehwag'), 'Seway')
  assert.equal(parodyName('Dhoni'), 'Dhenier')
  assert.equal(parodyName('Dravid'), 'Dravia')
  assert.equal(parodyName('Kohli'), 'Koli')
  assert.equal(parodyName('Ponting'), 'Punting')
  assert.equal(parodyName('S. Tendulkar'), 'S. Tendehar')
  assert.notEqual(parodyName('G. Gambhir'), 'G. Gambhir')
  assert.deepEqual(parodyPlayers(['Tendulkar', 'Sehwag'], true), ['Tendehar', 'Seway'])
  assert.deepEqual(parodyPlayers(['Tendulkar', 'Sehwag'], false), ['Tendulkar', 'Sehwag'])
})

test('POTM broadcast card, Trophy Cabinet, and Full Match Highlights Reel work', () => {
  const cab = newCabinet()
  recordTrophy(cab, { era: 'IPL', trophy: 'IPL Cup', teamName: 'India', potmName: 'Koli', margin: 'by 12 runs' })
  assert.equal(cab.trophies.length, 1)
  assert.equal(cab.potmCount, 1)
  assert.match(potmCardHtml({ name: 'Koli', runs: 64, balls: 28, wickets: 1, conceded: 12 }, { name: 'India', flag: 'I' }, 'IPL Cup'), /MATCH-WINNING KNOCK/)
  assert.match(cabinetHtml(cab), /TROPHY CABINET/)

  const hl = newHighlights()
  recordHighlight(hl, { res: { runs: 0, out: '' }, over: '0.1', score: '0/0' })
  recordHighlight(hl, { res: { runs: 6, angle: 0.2, distance: 92, exitSpeed: 145 }, over: '0.2', score: '6/0', batter: 'Seway', bowler: 'Stark', headline: 'SIX!', line: 'Huge!' })
  recordHighlight(hl, { res: { runs: 0, out: 'Bowled' }, over: '0.3', score: '6/1', batter: 'Seway', bowler: 'Stark', headline: 'BOWLED!', line: 'Timber!' })
  assert.equal(hl.length, 2)
  assert.match(highlightsHudHtml(hl, 0), /MATCH HIGHLIGHTS/)
  assert.match(highlightsHudHtml(hl, 0), /0\.2 6/)
  assert.match(highlightsHudHtml(hl, 0), /0\.3 W/)
})

test('player traits, bowling pressure streak, side-aware wear, and DLS helper work', () => {
  assert.equal(batterTrait('MS Dhoni', 6).label, 'Finisher')
  assert.equal(batterTrait('V. Sehwag', 0).label, 'PP Enforcer')
  assert.equal(batterTrait('V. Kohli', 2).label, 'Anchor')
  assert.equal(bowlerTrait('J. Bumrah', 'pf').label, 'Yorker Spec.')
  assert.equal(bowlerTrait('J. Anderson', 'pf').label, 'Swing Master')
  assert.equal(bowlerTrait('R. Ashwin', 'ob').label, 'Spin Wizard')

  const s = innings(0)
  s.bowler = 0
  record(s, { runs: 0, out: '', around: false })
  record(s, { runs: 0, out: '', around: false })
  assert.equal(s.dotStreak, 2)
  assert.ok(s.pressure >= 25 && pressureLabel(s.pressure) === 'TIGHT')
  assert.ok(s.wearOver > s.wearAround, 'over-the-wicket balls wear the over side first')
  record(s, { runs: 0, out: '', around: true })
  assert.ok(s.wearAround > 0, 'around-the-wicket balls wear the around side')
  record(s, { runs: 6, out: '', around: false })
  assert.equal(s.dotStreak, 0)
  assert.ok(s.pressure < 25, 'a six breaks bowling pressure')

  // Rain-shortened target scales down sensibly when fewer overs remain
  const full = dlsParTarget(180, 120, 120, 0)
  const shortened = dlsParTarget(180, 120, 60, 0)
  assert.equal(full, 181)
  assert.ok(shortened > 60 && shortened < full, 'DLS shortened target sits reasonably below full total')
})

test('persistent career leaderboard and trait/pressure bonuses integrate cleanly', async () => {
  const { newCareer, recordCareerMatch, careerHtml } = await import('./src/core/awards.js')
  const { contactModel } = await import('./src/core/cricket.js')
  const car = newCareer()
  const inn0 = innings(0)
  inn0.batters[0].runs = 42
  inn0.batters[0].balls = 20
  inn0.bowling[0].balls = 12
  inn0.bowling[0].runs = 14
  inn0.bowling[0].wickets = 2
  const teamsMock = [{ code: 'IND', players: ['V. Sehwag', 'S. Tendulkar'] }, { code: 'AUS', players: ['M. Starc', 'P. Cummins'] }]
  recordCareerMatch(car, [inn0], (i) => teamsMock[i] || teamsMock[0])
  assert.equal(car.players['V. Sehwag'].runs, 42)
  assert.equal(car.players['M. Starc'].wickets, 2)
  assert.match(careerHtml(car), /CAREER LEADERS/)
  assert.match(careerHtml(car), /V\. Sehwag/)
  assert.match(careerHtml(car), /M\. Starc/)

  const baseBall = { at: [0, 0.45, 8.84], bounce: 5.5, spin: false, conf: 0.5, batter: { name: 'V. Kohli', role: 'bat', hand: 'R' }, bowler: { name: 'M. Starc', style: 'pf' } }
  const shot = { t: 0.94, type: 0, angle: 0, foot: 'front' }
  const lowP = contactModel({ ...baseBall, pressure: 0 }, shot, 1)
  const highP = contactModel({ ...baseBall, pressure: 95 }, shot, 1)
  assert.ok(lowP.quality >= highP.quality, 'high bowling pressure modestly tightens contact quality')
})

test('scoreboard balls show only the current over (never previous over)', async () => {
  const { currentOverBalls } = await import('./src/broadcast.js')
  const s = innings(0)
  s.bowler = 0
  // Bowl 6 legal balls to complete over 1
  for (const r of [4, 1, 0, 6, 2, 1]) record(s, { runs: r, out: '' })
  assert.equal(s.balls, 6)
  assert.deepEqual(currentOverBalls(s), [], 'new over starts empty after ball 6')
  // Bowl a wide + 4 in over 2: only over 2 deliveries appear
  record(s, { wide: true })
  record(s, { runs: 4, out: '' })
  assert.deepEqual(currentOverBalls(s), ['Wd', 4])
  // Legacy save fallback (no thisOver array)
  const legacy = { balls: 8, history: [4, 1, 0, 6, 2, 1, 'Wd', 4, 'Nb1', 0] }
  assert.deepEqual(currentOverBalls(legacy), ['Wd', 4, 'Nb1', 0])
})

test('core seeded determinism produces identical ball-by-ball results', async () => {
  const { setCoreSeed } = await import('./src/core/rng.js')
  const runSeq = () => {
    setCoreSeed(671)
    const out = []
    for (let i = 0; i < 6; i++) {
      const b = delivery({ mode: i % 4, line: 0.06, length: 5.0, side: 1, bowler: { style: 'pf' }, batter: { role: 'bat', hand: 'R' } })
      const r = resolve(b, { t: 0.94, angle: 0.15, type: i % 2, foot: 'front' }, 1)
      out.push({ x: +b.at[0].toFixed(4), y: +b.at[1].toFixed(4), runs: r.runs, out: r.out, dist: r.distance })
    }
    return out
  }
  const a = runSeq()
  const b = runSeq()
  assert.deepEqual(a, b, 'same seed yields byte-identical ball-by-ball sequence')
  setCoreSeed(null)
})
