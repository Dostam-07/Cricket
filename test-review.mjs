import test from 'node:test'
import assert from 'node:assert/strict'
import { innings, record, delivery, computerDelivery, resolve } from './src/core/cricket.js'
import { appealFor, startReview, decideReview, reviewFrame, evidenceRows } from './src/core/review.js'
import { newRun, callRun, advance, settle } from './src/core/running.js'
import { shotFor } from './src/director.js'

const ball = { bounce:6, x:0, at:[0.3,0.47,8.84], pos:t => [0,0.3,9*t] }
// Reproduce opposite sight estimates at the same bounce point.
const shot = sign => ({ t:(Math.PI*(104 + sign/2) - 186)/157 })
const pad = (x,hitting) => ({
  contact:'pad', runs:0, out:hitting ? 'Lbw' : '',
  hawkEye:{pitchX:0,impactX:0.03,stumpsX:x,stumpsY:0.4,inLine:true,hitting},
})
function challenge(call,s,result) {
  const v = startReview(call,s,0,true,false)
  assert.equal(v.stage,'offer')
  v.stage = 'evidence'
  decideReview(v,s,result)
  assert.equal(v.stage,'verdict')
  return v
}
test('an LBW overturn changes the wicket before scoring for either side', () => {
  for (const hitting of [false,true]) {
    const s = innings(0), result = pad(hitting ? 0.11 : 0.16,hitting)
    const call = appealFor(ball,shot(hitting ? -1 : 1),result)
    assert.equal(call.field,!hitting)
    const v = challenge(call,s,result)
    assert.equal(v.side,hitting ? 1 : 0)
    assert.equal(v.changed,true)
    assert.equal(s.balls,0)
    record(s,result)
    assert.deepEqual(s.reviews,[2,2])
    assert.equal(s.balls,1)
    assert.equal(s.wickets,Number(hitting))
    assert.equal(s.bowling[0].wickets,Number(hitting))
    assert.equal(s.striker,hitting ? 2 : 0)
  }
})
test('umpire’s call preserves either original decision and the review', () => {
  for (const sign of [1,-1]) {
    const s = innings(0), result = pad(0.135,true)
    const call = appealFor(ball,shot(sign),result)
    assert.equal(evidenceRows(call)[2][1],'Clipping')
    const v = challenge(call,s,result)
    assert.equal(v.final,sign > 0)
    assert.equal(result.review,'Umpire’s Call')
    assert.deepEqual(s.reviews,[2,2])
  }
})
test('only unsuccessful challenges cost a review, once, and practice is unlimited', () => {
  const s = innings(1), result = pad(0.01,true)
  const call = appealFor(ball,shot(1),result)
  for (const n of [1,0]) {
    const v = challenge(call,s,result)
    decideReview(v,s,result)
    assert.deepEqual(s.reviews,[2,n])
  }
  assert.equal(startReview(call,s,1,false,false).stage,'accept')
  const nets = startReview(call,s,0,false,true)
  assert.equal(nets.stage,'offer')
  nets.stage = 'evidence'
  decideReview(nets,s,result)
  assert.deepEqual(s.reviews,[2,0])
  assert.deepEqual(innings(0).reviews,[2,2])
})
test('accepting or timing out honours the field call without a debit', () => {
  const s = innings(0), result = pad(0.16,false)
  const v = startReview(appealFor(ball,shot(1),result),s,0,false,false)
  assert.equal(v.stage,'offer')
  decideReview(v,s,result)
  assert.equal(result.out,'Lbw')
  assert.equal(result.review,undefined)
  assert.deepEqual(s.reviews,[2,2])
})
test('caught behind checks recorded contact and requires a completed take', () => {
  const s = innings(0)
  const edge = {out:'Caught',edged:true,fielder:0,runs:0}
  const miss = {out:'',miss:true,keeperTime:0.19,runs:0}
  const nick = appealFor(ball,shot(-1),edge)
  assert.equal(startReview(nick,s,0,false,false).stage,'evidence')
  assert.equal(evidenceRows(nick)[1][1],'Edge')
  assert.equal(challenge(nick,s,edge).final,true)
  const beaten = appealFor(ball,shot(1),miss)
  assert.equal(evidenceRows(beaten)[1][1],'No edge')
  assert.equal(challenge(beaten,s,miss).final,false)
  assert.deepEqual(s.reviews,[2,2])
  for (const r of [{...edge,dropped:true},{...edge,fielder:2},{...miss,byes:true},{...miss,wide:true}])
    assert.equal(appealFor(ball,shot(1),r),null)
  for (const restriction of ['freeHit','noBall'])
    for (const r of [edge, pad(0,true), {out:'Stumped'}])
      assert.equal(appealFor({...ball,[restriction]:true},shot(1),r),null)
})
test('a simulated fine edge actually carries into the keeper’s reach', t => {
  let seed = 130020377
  t.mock.method(Math,'random',() => (seed=seed*16807%2147483647)/2147483647)
  const b = delivery({...computerDelivery(true,1,6,7),bowler:{style:'pl'}})
  const stroke = {t:0.72+Math.random()*0.25,type:0,angle:0,foot:'auto',creaseX:0}
  const result = resolve(b,stroke,1)
  assert.equal(result.fielder,0)
  assert.ok(result.pickup < result.firstBounce)
  assert.equal(appealFor(b,stroke,result).kind,'Caught')
})
test('automatic referrals can show safe or short without spending reviews', () => {
  const s = innings(0)
  for (const fraction of [0.94,0.985]) {
    const runner = newRun(), result = {throwing:true,out:'',runs:0}
    callRun(runner)
    advance(runner,fraction*2.72,fraction*2.72)
    settle(runner,result)
    const v = startReview(appealFor(ball,null,result,runner),s,0,false,false)
    assert.equal(v.stage,'evidence')
    decideReview(v,s,result)
    assert.equal(v.final,fraction < 0.969)
    assert.equal(result.runs,Number(!v.final))
    assert.equal(result.review,'Third umpire')
    assert.equal(runner.active,false)
  }
  assert.equal(appealFor(ball,null,{out:'Run out'},{fraction:0.5}),null)
  const stumped = {out:'Stumped'}
  const v = startReview(appealFor(ball,shot(1),stumped),s,0,false,false)
  decideReview(v,s,stumped)
  assert.equal(v.final,true)
  assert.deepEqual(s.reviews,[2,2])
})
test('review camera uses its own playhead and never moves the live delivery', () => {
  for (const [kind,view] of [['Lbw','tracking'],['Caught','edge'],['Stumped','crease'],['Run out','crease']]) {
    const g = {delivery:ball,res:{duration:1},post:1,phase:'hit',replay:false,
      review:{kind,automatic:view==='crease',stage:'evidence',elapsed:1.2}}
    const frame = reviewFrame(g)
    assert.equal(shotFor(frame),view)
    assert.equal(frame.replay,true)
    assert.equal(g.replay,false)
    assert.ok(frame.post<g.post)
    assert.equal(g.post,1)
  }
})
