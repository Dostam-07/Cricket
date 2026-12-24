import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  delivery,
  resolve,
  innings,
  trace,
  record,
  done,
  overText,
  computerShot,
} from './src/core/cricket.js'

test('a single changes strike, an over changes ends, a wicket brings in the next batter', () => {
  const s = innings(0)
  for (const runs of [1, 2, 0, 0, 0, 0]) record(s, { runs })
  assert.equal(s.striker, 0)
  assert.equal(s.batters[1].runs, 2)
  assert.equal(s.batters[0].balls, 1)
  assert.equal(s.score, 3)
  assert.equal(overText(s.balls), '1.0')
  record(s, { runs: 0, out: 'Caught' })
  assert.equal(s.striker, 2)
  assert.equal(s.wickets, 1)
  assert.equal(s.batters[0].out, 'Caught')
  assert.equal(overText(s.balls), '1.1')
})
test('limit, all out and a successful chase end an innings', () => {
  const s = innings(1)
  record(s, { runs: 6 })
  assert.equal(done(s, 6, 6), true)
  assert.equal(done(s, 6, 7), false)
  for (let i = 0; i < 10; i++) record(s, { runs: 0, out: 'Bowled' })
  assert.ok(done(s, 120, 0))
  assert.ok(done({ ...s, wickets: 0 }, 6, 0))
})
test('the ball hits its landing mark and reaches the bat at the end of flight', () => {
  for (let mode = 0; mode < 4; mode++) {
    const d = delivery({ mode, line: 0.18, length: 6 })
    assert.deepEqual(d.point(6), [0.18, 0.04, 6])
    d.pos(1).forEach((x, i) => assert.ok(Math.abs(x - d.at[i]) < 1e-6))
  }
})
test('a leave can be bowled or go through to the keeper', () => {
  assert.equal(resolve(delivery({ line: 0, length: 7, mode: 0 }), null, 1).out, 'Bowled')
  assert.equal(resolve(delivery({ line: 0.48, length: 7, mode: 0 }), null, 1).out, '')
})
test('clean loft clears rope, cover drive through a gap goes for four, a fielder can take a catch', () => {
  assert.equal(trace([0, 0.5, 8.84], 0, 0.63, 33).runs, 6)
  assert.ok(
    [0.23, 0.3, 0.5, 0.62, 0.77, 0.92, 1.32, 1.6, 1.8].some(
      (a) => trace([0, 0.48, 8.84], a, 0, 34).runs === 4,
    ),
  )
  assert.equal(trace([0, 0.46, 8.84], 0.065, 0.19, 23).out, 'Caught')
})
test('a wide adds an extra without using a legal delivery', () => {
  const s = innings(0)
  const r = resolve(delivery({ line: 0.54, length: 2, mode: 1 }), null, 1)
  record(s, r)
  assert.equal(s.score, 1)
  assert.equal(s.extras, 1)
  assert.equal(s.balls, 0)
  assert.equal(s.batters[0].runs, 0)
})
test('simulated matches have finite trajectories, valid strike and consistent totals', () => {
  for (let i = 0; i < 30; i++) {
    const s = innings(i % 2)
    while (!done(s, 120, 0)) {
      const b = delivery({ mode: i % 3, line: Math.random() - 0.5, length: 1 + Math.random() * 7 })
      const shot = computerShot(b, 0.12, i % 3, 1, 8)
      const r = resolve(b, shot, 1)
      assert.ok([0, 1, 2, 3, 4, 5, 6, 7].includes(r.runs))
      assert.ok(r.duration > 0 && r.duration < 14)
      for (let t = 0; t <= r.duration; t += 0.1) assert.ok(r.position(t).every(Number.isFinite))
      record(s, r)
      if (s.wickets < 10) assert.notEqual(s.striker, s.partner)
    }
    assert.equal(
      s.score - s.extras,
      s.batters.reduce((n, b) => n + b.runs, 0),
    )
    assert.equal(s.balls + (s.wides || 0) + (s.noBalls || 0), s.history.length)
  }
})
