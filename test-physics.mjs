import { test } from 'node:test'
import assert from 'node:assert/strict'
import { delivery, resolve, trace, decisionTime, pitchTypes, venues, innings, record } from './src/core/cricket.js'
import { wicketZ, floorY, gravity, bounceHeight, planThrow, strikePose, hitsWicket } from './src/core/physics.js'
import { newRun, advance, callRun, runnerAt, settle } from './src/core/running.js'

const near = (x,y,eps=1e-7) => assert.ok(Math.abs(x-y)<eps, x+' vs '+y)
const radial = ([x,,z]) => Math.hypot(x,z)
const early = {t:0.1, type:0, angle:0}

test('gravity, restitution and a stationary ball at rest', () => {
  const h = floorY+1
  const drop = Math.sqrt(2/gravity)
  near(bounceHeight(h,0,drop),floorY)
  near(bounceHeight(h,0,1.5*drop,0.5),floorY+0.25)
  near(bounceHeight(h,0,2.25*drop,0.5),floorY+0.0625)
  near(bounceHeight(h,0,5),floorY)
})

test('stumps, bails, pad and gloves obey the order of physical contact', () => {
  assert.ok(hitsWicket([0.14,0.25]))
  assert.ok(!hitsWicket([0.16,0.25]))
  assert.ok(!hitsWicket([0,0.8]))
  const d = delivery({line:0,length:7,mode:0})
  const r = resolve(d,null,1)
  assert.equal(r.out,'Bowled')
  const t = decisionTime(r)
  near(r.position(t)[2],wicketZ)
  assert.ok(r.position(t-0.01)[2]<wicketZ)
  assert.ok(r.position(t+0.01)[2]-wicketZ < wicketZ-r.position(t-0.01)[2])
  const stumped = resolve(delivery({line:0.5,length:7,mode:0}),{...early,advance:true},1)
  assert.ok(stumped.keeperTime < decisionTime(stumped))
  near(stumped.position(decisionTime(stumped))[2],wicketZ)
  for (const hand of ['R','L']) {
    const sign = hand === 'R' ? 1 : -1
    const ball = {...d, batter:{hand}}
    for (const change of [{x:-sign*0.2},{at:[sign*0.24,0.42,8.84]},{noBall:true},{freeHit:true}]) {
      const pad = resolve({...ball,...change},early,1)
      assert.equal(pad.contact,'pad')
      assert.equal(pad.out,'')
      assert.ok(pad.position(1)[2] < 8.84)
    }
  }
})

test('blade reaches low, waist-high and rising deliveries without passing through the ground', () => {
  for (const height of [0.04,0.1,0.48,1.1,1.6,2.04]) {
    const {grip,direction,length} = strikePose(0.25,height,-0.56)
    near(Math.hypot(...direction),1)
    for (const [i,value] of [0.25,height,-0.56].entries()) near(grip[i]+direction[i]*length,value)
    assert.ok(grip[1]+0.739*direction[1] > 0)
  }
})

test('first bounce versus rope crossing determines four or six at every venue', () => {
  for (const {radius} of venues) {
    const six = trace([0,0.5,8.84],0,0.63,36,0,'normal',{radius})
    assert.equal(six.runs,6)
    assert.ok(six.firstBounce > six.duration)
    near(radial(six.position(six.duration)),radius)
    const four = trace([0,0.48,8.84],1.6,0.02,39,0,'normal',{radius})
    assert.equal(four.runs,4)
    assert.ok(four.firstBounce < four.duration)
    near(radial(four.position(four.duration)),radius)
  }
})

test('a retargeted throw follows a continuous gravity arc and locks on release', () => {
  for (const end of ['keeper','bowler']) {
    const r = trace([0,0.45,8.84],0.62,0.05,24,0,'normal',{forceOverthrow:false})
    const p = r.position(r.pickup)
    assert.ok(planThrow(r,end,r.pickup))
    assert.deepEqual(r.position(r.pickup),p)
    assert.equal(planThrow(r,'keeper',r.releaseTime),false)
    const t = (r.releaseTime+r.duration)/2
    near((r.position(t-0.01)[1]-2*r.position(t)[1]+r.position(t+0.01)[1])/0.0001,-gravity)
    near(r.position(r.duration)[2],end==='keeper' ? wicketZ : -wicketZ)
    near(r.position(r.duration)[0],0)
  }
})

test('overthrows continue beyond the correct end and reach the rope at the scoring time', () => {
  for (const end of ['keeper','bowler']) {
    const r = trace([0,0.45,8.84],0.62,0.05,24,0,'normal',{forceOverthrow:true,forceOverthrowBoundary:true})
    planThrow(r,end)
    const t = r.overthrowStart
    const a = r.position(t-0.01), b = r.position(t), c = r.position(t+0.01)
    assert.ok((b[0]-a[0])*(c[0]-b[0])+(b[2]-a[2])*(c[2]-b[2])>0)
    near(radial(r.position(r.duration)),r.radius)
    assert.ok(radial(r.position(r.duration-0.01)) < r.radius)
  }
})

test('queued run timing survives frame boundaries and long frames', () => {
  for (const hz of [1,24,60,144]) {
    const r = newRun()
    callRun(r)
    callRun(r)
    for (let i=1;i<=hz*6;i++) advance(r,i/hz,1/hz)
    near(runnerAt(r,2.72),1)
    near(runnerAt(r,3.1),1+0.38/2.91)
    near(runnerAt(r,5.63),2)
  }
})

test('overthrow boundary counts crossings at release and never credits a six', () => {
  for (const [releaseTime, expected] of [[1.2,4],[1.5,5],[4.3,6]]) {
    const r = newRun()
    callRun(r)
    callRun(r)
    advance(r,6,6)
    const res = {overthrow:true,overthrowBoundary:true,releaseTime,runs:4}
    settle(r,res)
    const s = innings(0)
    record(s,res)
    assert.equal(s.score, expected)
    assert.equal(s.batters[0].sixes || 0,0)
    assert.equal(s.batters[0].fours || 0,0)
  }
})

test('each delivery family and pitch keeps trajectories finite and above the surface', () => {
  for (const pitchType of Object.keys(pitchTypes)) for (const style of ['pf','pl','leg','off']) {
    for(let mode=0; mode<8; mode++) for(const length of [1.4,4.5,8.2]) {
      const d = delivery({mode, line:0.12, length, pitchType, bowler:{style,role:'bowl'}, wear:0.8})
      const r = resolve(d,{type:mode%2,t:0.915,angle:mode*0.39},1)
      near(d.point(d.bounce)[1],floorY)
      d.at.forEach((value,i) => near(r.position(0)[i],value))
      for (let t=0; t<=r.duration; t+=0.04) {
        const p = r.position(t)
        assert.ok(p.every(Number.isFinite) && p[1] >= floorY-1e-8)
      }
    }
  }
})
