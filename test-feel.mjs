import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  field,
  fieldNames,
  setField,
  delivery,
  resolve,
  trace,
  innings,
  record,
} from './src/cricket.js'
import { wagonWheel, pitchMap } from './src/broadcast.js'
import { describe, direction } from './src/commentary.js'

test('field presets place eleven fielders inside the rope and update the shared array in place', () => {
  const original = field
  for (const name of fieldNames) {
    assert.equal(setField(name), name)
    assert.equal(field, original)
    assert.equal(field.length, 11)
    for (const [x, z] of field) assert.ok(Math.hypot(x, z) < 64, name + ' fielder out of bounds')
    assert.deepEqual(field[10], [1, -7])
  }
  assert.equal(setField('nope'), 'Balanced')
  setField('Balanced')
})

test('a settled batter gets a wider timing window', () => {
  const ball = (conf) => delivery({ mode: 0, line: 0, length: 6, conf })
  const shot = { t: 0.915 + 0.2, angle: 0.2, type: 0 }
  const low = resolve(ball(0.15), shot, 2)
  const high = resolve(ball(1), shot, 2)
  assert.ok((high.quality || 0) > (low.quality || 0))
})

test('confidence rises with clean timing, falls after a miss, and shots are recorded', () => {
  const s = innings(0)
  record(s, { runs: 4, quality: 0.9, angle: 0.4 })
  assert.ok(s.batters[0].conf > 0.5)
  record(s, { runs: 0, quality: 0, angle: 0.4 })
  assert.ok(s.batters[0].conf < 0.5)
  assert.equal(s.shots.length, 2)
  const out = s.batters[0].conf
  record(s, { runs: 0, out: 'Bowled', miss: true })
  assert.equal(s.batters[2].conf, 0.35)
  assert.ok(s.batters[0].conf < out)
})

test('scorecard renders a wagon wheel and pitch map for each innings', () => {
  const s = innings(0)
  record(s, { runs: 6, quality: 0.9, angle: 0.5 })
  s.pitch.push({ x: 0.1, z: 5.2, wide: false, wicket: false, runs: 6 })
  assert.match(wagonWheel(s), /<svg[\s\S]*6 runs in shots/)
  assert.match(pitchMap(s), /<svg[\s\S]*1 balls bowled/)
})

test('commentary names the area of the field and reacts to each result', () => {
  assert.equal(direction(0.5, 1), 'through the covers')
  assert.equal(direction(-0.5, 1), 'through mid-wicket')
  assert.equal(direction(0, 1), 'straight down the ground')
  // left-hander mirrors the off side
  assert.equal(direction(0.5, -1), 'through mid-wicket')
  const six = describe({
    res: { runs: 6, feedback: 'Perfect', quality: 0.95, stroke: 'Straight drive' },
    shot: { angle: 0.1 },
    ball: { label: 'Seam', speed: 138 },
    batter: 'Kohli',
    bowler: 'Starc',
  })
  assert.equal(six.headline, 'SIX!')
  assert.match(six.line, /six|Maximum|enormous|over the ropes/i)
  const bowled = describe({
    res: { runs: 0, out: 'Bowled', feedback: 'Left alone', miss: true },
    shot: null,
    ball: { label: 'Seam', speed: 140 },
    batter: 'Rohit',
    bowler: 'Cummins',
  })
  assert.equal(bowled.headline, 'BOWLED!')
  assert.match(bowled.line, /Rohit|Timber|gate|Clean bowled/i)
})

test('a missed shot on target can be lbw, and charging down the pitch can be stumped', () => {
  const onTarget = delivery({ mode: 0, line: 0, length: 7 })
  const wide = delivery({ mode: 0, line: 0.48, length: 7 })
  const mistimed = { t: 1.6, angle: 0, type: 0 }
  assert.equal(resolve(onTarget, mistimed, 1).out, 'Lbw')
  assert.equal(resolve(onTarget, null, 1).out, 'Bowled')
  assert.equal(resolve(wide, { ...mistimed, advance: true }, 1).out, 'Stumped')
  // pitched outside leg is not lbw
  const legSide = delivery({ mode: 0, line: -0.6, length: 3 })
  assert.notEqual(resolve(legSide, mistimed, 0).out, 'Lbw')
})

test('CPU-vs-CPU tournament simulation produces a winner and valid scores', async () => {
  const { teams } = await import('./src/squads.js')
  const { simulateMatch } = await import('./src/simulation.js')
  const r = simulateMatch(teams[0], teams[1], 12, 1)
  assert.ok(r.first.score >= 0 && r.second.score >= 0)
  assert.ok(r.first.balls <= 12 && r.second.balls <= 12)
  assert.ok(r.winner === teams[0] || r.winner === teams[1])
})

test('the fourth special delivery is slower and distinct for pace and spin', () => {
  const pace = { style: 'pf', role: 'bowl', hand: 'R' }
  const stock = delivery({ mode: 0, line: 0, length: 5, side: 1, bowler: pace })
  const slower = delivery({ mode: 3, line: 0, length: 5, side: 1, bowler: pace })
  assert.ok(slower.speed < stock.speed)
  assert.ok(slower.flight > stock.flight)
  const spin = { style: 'off', role: 'bowl', hand: 'R' }
  const s0 = delivery({ mode: 0, line: 0, length: 5, side: 1, bowler: spin })
  const s3 = delivery({ mode: 3, line: 0, length: 5, side: 1, bowler: spin })
  assert.ok(s3.speed < s0.speed)
  // A stock ball and a special should never produce identical flight profiles.
  assert.notEqual(s3.flight.toFixed(4), s0.flight.toFixed(4))
})

test('boundaries and misses carry the ball on past the rope or keeper instead of freezing', () => {
  const six = trace([0, 0.5, 8.84], 0, 0.63, 33)
  assert.equal(six.runs, 6)
  assert.equal(six.extended, true)
  assert.ok(six.endTime > six.duration)
  const a = six.position(six.duration), b = six.position(six.duration + 0.4)
  assert.ok(Math.hypot(b[0] - a[0], b[2] - a[2]) > 1, 'six keeps travelling after the rope')
  const miss = resolve(delivery({ line: 0.48, length: 7, mode: 0 }), null, 1)
  assert.equal(miss.extended, true)
  const m1 = miss.position(0.58), m2 = miss.position(1.58)
  assert.ok(m2[2] > m1[2] + 5, 'beaten ball rolls past the keeper')
})
