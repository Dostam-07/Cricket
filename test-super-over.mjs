import test from 'node:test'
import assert from 'node:assert/strict'
import { innings, record, done, wicketLimit, fieldingRule } from './src/core/cricket.js'
import { teams } from './src/squads.js'
import { superOverPlan, superInnings } from './src/core/superOver.js'
import { simulateMatch } from './src/core/simulation.js'

const team = side => teams[side]
function tied(first=0) {
  return [first,1-first].map(side => {
    const a = innings(side)
    for (let i=0;i<12;i++) record(a,{runs:1})
    return a
  })
}
function begin(match) {
  const plan = superOverPlan(match,team,match.length===2 ? 12 : 6)
  const s = superInnings(plan)
  match.push(s)
  return {s,plan}
}
test('only a completed tie starts a tiebreak, with the last chasing side batting first', () => {
  for (const first of [1,0]) {
    const match = tied(first)
    assert.equal(superOverPlan(match.slice(0,1),team,12),null)
    assert.equal(superOverPlan(match,team,24),null)
    match[1].score++
    assert.equal(superOverPlan(match,team,12),null)
    match[1].score--
    const before = structuredClone(match)
    const {s,plan} = begin(match)
    assert.equal(s.side,1-first)
    assert.equal(plan.target,0)
    assert.equal(s.superOver,1)
    assert.deepEqual(s.reviews,[1,1])
    assert.equal(s.score,0)
    assert.equal(wicketLimit(s),2)
    assert.equal(fieldingRule(0,6,false,false,s.superOver).maxOutside,5)
    assert.equal(fieldingRule(0,6).maxOutside,2)
    assert.deepEqual(match.slice(0,2),before)
  }
})
test('extras extend an over, free hits protect wickets, a winning wide ends the chase', () => {
  const match = tied()
  const {s} = begin(match)
  record(s,{noBall:true,runs:0})
  record(s,{wide:true})
  record(s,{out:'Caught'})
  for(let i=0;i<4;i++) record(s,{runs:0})
  assert.equal(s.wickets,0)
  assert.equal(s.balls,5)
  assert.equal(done(s,6,0),false)
  record(s,{runs:1})
  assert.equal(done(s,6,0),true)
  const {s:chase,plan} = begin(match)
  assert.equal(chase.side,0)
  assert.equal(plan.target,4)
  record(chase,{runs:3})
  assert.equal(done(chase,6,4),false)
  assert.equal(superOverPlan(match,team,6),null)
  record(chase,{wide:true})
  assert.equal(done(chase,6,4),true)
  assert.equal(chase.balls,1)
  assert.equal(superOverPlan(match,team,6),null)
})
test('nominations survive a save and replace the correct batter on a run-out', () => {
  const match = tied(), plan = superOverPlan(match,team,12)
  assert.throws(() => superInnings(plan,[0,2,0]))
  assert.throws(() => superInnings(plan,[0,2,3],-1))
  const s = superInnings(plan,[4,2,6],plan.bowlers[1])
  record(s,{out:'Run out',partnerOut:true})
  const saved = JSON.parse(JSON.stringify(s))
  assert.deepEqual([saved.striker,saved.partner],[4,6])
  assert.equal(saved.bowler,plan.bowlers[1])
  record(saved,{out:'Bowled'})
  assert.ok(done(saved,6,0))
  assert.equal(saved.balls,2)
  assert.deepEqual(saved.fow.map(f => f.batter),[2,4])
  assert.equal(saved.bowling[saved.bowler].wickets,1)
  assert.equal(superOverPlan([...match,saved],team,6).target,1)
})
test('repeated ties alternate opening teams, rotate bowlers and exclude dismissed batters', () => {
  const match = tied()
  const dismissed = [new Set(),new Set()]
  for (let round=1;round<=4;round++) {
    for(const chasing of [false,true]) {
      const {s,plan} = begin(match)
      assert.equal(s.superOver,round)
      assert.equal(s.regulationLimit,12)
      assert.equal(s.side,chasing ? 1-round%2 : round%2)
      assert.equal(plan.target,chasing ? 1 : 0)
      assert.ok(!plan.bowlers.includes(plan.previousBowler))
      for (const index of [s.striker,s.partner,s.reserve]) assert.ok(!dismissed[s.side].has(index))
      assert.equal(plan.batters.length,11-2*(round-1))
      dismissed[s.side].add(s.striker)
      dismissed[s.side].add(s.reserve)
      assert.deepEqual(s.reviews,[1,1])
      s.reviews[0] = 0
      record(s,{out:'Bowled'})
      record(s,{out:'Caught'})
    }
  }
})
test('a long succession of ties never leaves a fixed XI unable to start', () => {
  const match = tied()
  for (let i=0;i<14;i++) {
    const {s} = begin(match)
    assert.equal(new Set([s.striker,s.partner,s.reserve]).size,3)
    record(s,{out:'Bowled'})
    record(s,{out:'Caught'})
  }
})
test('a successful defence ends the decider even when regulation totals remain tied', () => {
  const match = tied()
  const {s} = begin(match)
  for (let i=0;i<6;i++) record(s,{runs:1})
  const {s:chase} = begin(match)
  record(chase,{out:'Bowled'})
  record(chase,{out:'Bowled'})
  assert.equal(superOverPlan(match,team,6),null)
})
test('CPU knockout games settle tied scores using the same Super Over rules', t => {
  let seed = 140
  t.mock.method(Math,'random',() => (seed = seed*16807%2147483647)/2147483647)
  for (let i=0;i<100;i++) {
    const m = simulateMatch(team(0),team(1),6)
    if (m.first.score !== m.second.score) continue
    assert.ok(m.superOvers.length >= 2)
    const [a,b] = m.superOvers.slice(-2)
    assert.notEqual(a.score,b.score)
    assert.equal(m.winner,team(a.score > b.score ? a.side : b.side))
    assert.ok(m.superOvers.every(s => s.balls<=6 && s.wickets<=2))
    return
  }
  assert.fail('Expected a tied CPU fixture')
})
