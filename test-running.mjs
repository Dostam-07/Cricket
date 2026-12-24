import test from 'node:test'
import assert from 'node:assert/strict'
import { newRun, callRun, advance, settle, runnerAt, diveRun } from './src/core/running.js'
import { overRecapCard } from './src/broadcast.js'
import { innings, record, done, resolve, delivery } from './src/core/cricket.js'

function play(times, returnTime, needed) {
  const r = newRun(),
    result = { runs: 1, out: '' }
  for (let t = 0; t < returnTime; t++) {
    if (times[t]) callRun(r, times[t] === 'cancel')
    advance(r, t / 100, 0.01)
  }
  settle(r, result, needed)
  const s = innings(0)
  record(s, result)
  return { r, s, result }
}
test('no call, single, queued second and cancelled second', () => {
  assert.equal(play({}, 650).s.score, 0)
  assert.equal(play({ 35: 'run' }, 400).s.score, 1)
  assert.equal(play({ 35: 'run', 218: 'run' }, 650).s.score, 2)
  const { s, r } = play({ 35: 'run', 218: 'run', 239: 'cancel' }, 650)
  assert.equal(s.score, 1)
  assert.equal(s.wickets, 0)
  assert.equal(s.striker, 1)
  assert.ok(runnerAt(r, 1) > 0.1 && runnerAt(r, 1) < 0.4)
})
test('turning back to safety and getting stranded', () => {
  assert.equal(play({ 15: 'run', 52: 'cancel' }, 210).s.wickets, 0)
  const { s } = play({ 15: 'run', 100: 'cancel' }, 130)
  assert.equal(s.wickets, 1)
  assert.equal(s.batters[0].out, 'Run out')
})
test('a return at the keeper dismisses the runner approaching that end', () => {
  const first = play({ 10: 'run' }, 170).s
  assert.equal(first.batters[1].out, 'Run out')
  assert.equal(first.striker, 0)
  const { s } = play({ 10: 'run', 240: 'run' }, 420)
  assert.equal(s.batters[0].out, 'Run out')
  assert.equal(s.batters[0].runs, 1)
  assert.equal(s.striker, 1)
  assert.equal(s.partner, 2)
})
test('winning run ends the chase without a later run out', () => {
  const { s } = play({ 10: 'run', 240: 'run' }, 420, 1)
  assert.ok(done(s, 6, 1))
  assert.equal(s.wickets, 0)
})
test('a boundary overrides the running call', () => {
  for (let runs of [4, 6]) {
    const r = newRun(),
      res = { runs }
    callRun(r)
    advance(r, 0.7, 0.7)
    settle(r, res)
    assert.deepEqual(res, { runs })
  }
})

test('a catch, a return or a boundary ends pending runs once, preserving replay positions', () => {
  for (const res of [{out:'Caught',runs:0}, {out:'',runs:1}, {out:'',runs:4}]) {
    const r = newRun()
    callRun(r)
    callRun(r)
    advance(r, 1, 1)
    const snapshot = runnerAt(r, 1)
    assert.ok(snapshot > 0 && snapshot < 1)
    settle(r, res)
    const result = {...res}
    callRun(r)
    advance(r, 7, 6)
    settle(r, res)
    assert.deepEqual(res,result)
    assert.equal(r.finished,true)
    assert.ok(!r.active && !r.queued && !r.returning)
    assert.equal(runnerAt(r, 10),snapshot)
    assert.equal(runnerAt(r, 0.5),snapshot/2)
  }
})

test('manual crease dive extends safe reach near the crease and overRecapCard renders', () => {
  const rNoDive = newRun()
  callRun(rNoDive)
  advance(rNoDive, 2.53, 2.53)
  assert.ok(rNoDive.fraction > 0.91 && rNoDive.fraction < 0.969)
  const outRes = { runs: 0, out: '' }
  settle(rNoDive, outRes)
  assert.equal(outRes.out, 'Run out')

  const rDive = newRun()
  callRun(rDive)
  advance(rDive, 2.35, 2.35)
  assert.equal(diveRun(rDive), true)
  assert.equal(diveRun(rDive), false, 'dive can only be used once per run')
  advance(rDive, 2.48, 0.13)
  const safeRes = { runs: 0, out: '' }
  settle(rDive, safeRes)
  assert.equal(safeRes.out, '')
  assert.equal(safeRes.runs, 1)

  const html = overRecapCard({
    overNum: 1,
    scoreText: 'IND 10/1',
    overRuns: 10,
    overWkts: 1,
    balls: [0, 4, 1, 'W', 1, 4],
    bowlerName: 'Johnson',
    bowlerStats: { balls: 6, maidens: 0, runs: 10, wickets: 1 },
    isBowling: true,
  })
  assert.match(html, /END OF OVER 1/)
  assert.match(html, /Johnson/)
  assert.match(html, /Bowler \(F\)/)
})
