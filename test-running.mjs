import test from 'node:test'
import assert from 'node:assert/strict'
import { newRun, callRun, advance, settle, runnerAt } from './src/running.js'
import { innings, record, done, resolve, delivery } from './src/cricket.js'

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
