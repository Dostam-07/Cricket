import { DeliveryTape, shotFor, chaseMotion, reviewProgress } from './src/director.js'
import { Object3D } from 'three'
import { readFileSync } from 'node:fs'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { scoreContext } from './src/broadcast.js'
import { impactHold, releaseModel, strideTap, strides, crowdBed } from './src/core/feel.js'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  field,
  fieldNames,
  setField,
  delivery,
  resolve,
  contactModel,
  idealContact,
  catchWindow,
  decisionTime,
  computerShot,
  computerDelivery,
  gapScore,
  trace,
  innings,
  record,
} from './src/core/cricket.js'
import { graphicsPolicy, profiles, renderRatio } from './src/graphics.js'
import { wagonWheel, pitchMap } from './src/broadcast.js'
import { describe, direction } from './src/core/commentary.js'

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

test('LBW drops off the pad without going through to the keeper or the stumps', () => {
  for (const hand of ['L','R']) {
    const d = delivery({mode:0, line:0, length:7, batter:{hand}})
    const shot = { t:0.1, angle:0, type:0 }
    const r = resolve(d, shot, 1)
    assert.equal(r.out, 'Lbw')
    assert.equal(r.contact, 'pad')
    assert.equal(r.keeperTime, undefined)
    assert.equal(r.runs, 0)
    assert.equal(r.hawkEye.hitting, true)
    assert.deepEqual(r.position(0), d.at)
    let z = d.at[2]
    for (let i=1; i<=150; i++) {
      const p = r.position(i/60)
      assert.ok(p.every(Number.isFinite) && p[1]>=0.04 && p[2]<=z)
      z = p[2]
    }
    assert.ok(z < d.at[2])
    assert.equal(r.position(r.duration)[1], 0.04)
    assert.deepEqual(r.position(10), r.position(r.duration))
    assert.equal(reviewProgress(0), 0)
    assert.equal(reviewProgress(0.5), 1)
    assert.equal(resolve({...d,freeHit:true},shot,1).out, '')
    assert.equal(resolve({...d,noBall:true},shot,1).out, '')
    const beaten = resolve({...d,onTarget:false}, shot, 1)
    assert.ok(beaten.position(beaten.keeperTime)[2] > 13)
  }
})

test('the main and supporting fielders stop on pickup or at their support position', () => {
  for (const primary of [true,false]) {
    assert.equal(chaseMotion(0.5, 2, 18, primary).running, true)
    assert.equal(chaseMotion(2, 2, 18, primary).running, false)
    assert.deepEqual(chaseMotion(6, 2, 18, primary), chaseMotion(2, 2, 18, primary))
  }
  assert.equal(chaseMotion(0.8, 2, 3, false).running, false)
  assert.equal(chaseMotion(0.5, 2, 0, true).running, false)
})

test('CPU-vs-CPU tournament simulation produces a winner and valid scores', async () => {
  const { teams } = await import('./src/squads.js')
  const { simulateMatch } = await import('./src/core/simulation.js')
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

test('the live green band tracks actual good contact across profiles and strokes', () => {
  for (const level of [0, 1, 2]) for (const type of [0, 1, 2]) {
    const ball = { at: [0.25, 0.55], bounce: 5, conf: 0.45 }
    const shot = { t: idealContact, type, angle: 0.24, foot: 'auto' }
    const { goodWindow } = contactModel(ball, shot, level)
    for (const side of [-1, 1]) {
      const quality = (factor) => contactModel(ball, { ...shot, t: idealContact + side * goodWindow * factor }, level).quality
      assert.ok(quality(0.99) > 0.62)
      assert.ok(quality(1.01) < 0.62)
    }
  }
})

test('correct timing identifies reach, cross-bat and wrong-foot errors, and a shuffle restores reach', () => {
  const shot = { t: idealContact, type: 0, foot: 'front', angle: 0 }
  const model = (x, bounce, extra) => contactModel({ at: [x, 0.4], bounce }, { ...shot, ...extra }, 1)
  assert.equal(model(0, 2).feedback, 'Try back foot')
  assert.equal(model(0, 7, {foot: 'back'}).feedback, 'Try front foot')
  assert.equal(model(0, 7, {angle: 1.4}).feedback, 'Play straighter')
  assert.equal(model(1.03, 5).goodWindow, 0)
  assert.equal(model(1.03, 5).feedback, 'Reaching')
  assert.ok(model(1.03, 5, {creaseX: 0.45}).quality > 0.8)
})

test('short and deep catches have a playable cue and expire beyond the capped flight time', () => {
  for (const pickup of [0.12, 1.15, 4.28]) {
    assert.equal(catchWindow(pickup, 0).sweet, false)
    assert.equal(catchWindow(pickup, pickup * 0.96).sweet, true)
    assert.equal(catchWindow(pickup, pickup + 0.081).open, false)
    assert.equal(catchWindow(pickup, pickup + 0.081).expired, true)
    assert.equal(decisionTime({ out: 'Caught', duration: pickup }), pickup)
  }
  assert.equal(decisionTime({ runs: 6, duration: 4 }), 4)
  assert.equal(decisionTime({ out: 'Run out', duration: 3.8 }), 3.8)
})

test('a gap beats an occupied lane and the CPU takes more risks in a chase', () => {
  assert.ok(gapScore(0, [[0, -14]]) < gapScore(0.8, [[0, -14]]))
  const shot = (required, ballsLeft) => computerShot({ at: [0, 0.8], bounce: 3 }, 0, 1, 0, required,
    { wickets: 6, ballsLeft, random: () => 0.5 })
  assert.equal(shot(4, 80).type, 0)
  assert.equal(shot(15, 4).type, 1)
  assert.equal(shot(15, 4).foot, 'back')
})

test('CPU plans use the full bowling arsenal and respect yorker and bouncer lengths', () => {
  for (const pace of [true, false]) {
    const modes = new Set()
    for (let i = 0; i < 100; i++) {
      const plan = computerDelivery(pace, -1, 6, 12, () => i / 100)
      modes.add(plan.mode)
      if (pace && plan.mode === 4) assert.ok(plan.length >= 7.65)
      if (pace && plan.mode === 5) assert.ok(plan.length <= 2.2)
      assert.ok(Math.abs(plan.line) <= 0.58)
    }
    assert.equal(modes.size, 8)
  }
})

test('Auto ignores isolated stalls, scales down on slow hardware and respects manual choices', () => {
  const policy = graphicsPolicy({ hardwareConcurrency: 8, deviceMemory: 8 })
  for (let i = 0; i < 75; i++) policy.sample(i % 5 ? 16 : 420)
  assert.equal(policy.effective('Auto'), 'Balanced')
  for (let i = 0; i < 75; i++) policy.sample(42)
  assert.equal(policy.effective('Auto'), 'Eco')
  assert.equal(policy.effective('Cinematic'), 'Cinematic')
  assert.equal(graphicsPolicy({hardwareConcurrency: 2}).effective('Auto'), 'Eco')
  for (const p of Object.values(profiles)) {
    assert.ok(renderRatio(p, 3840, 2160, 2) ** 2 * 3840 * 2160 <= p.pixels + 0.01)
  }
})

test('keeper takes a high bounce within reach, and a genuine miss still produces live byes', () => {
  const ball = delivery({ mode: 0, line: 0.3, length: 3.4 })
  const high = { ...ball, onTarget: false, at: [0.45, 1.48, 8.84] }
  const take = resolve({ ...high, point: z => [0.7, 1.56, z] }, null, 1)
  assert.ok(take.keeperTime > 0 && take.keeperTime < take.duration)
  assert.equal(take.runs, 0)
  const past = resolve({ ...high, point: z => [2.3, 1.5, z] }, null, 1)
  assert.equal(past.byes, true)
  assert.equal(past.runs, 4)
})

test('hit-stop is brief, graded and never holds an edge or a miss', () => {
  assert.equal(impactHold({quality:1}),0.056)
  assert.equal(impactHold({quality:0.73}),0.042)
  for (const flag of ['edged','topEdge','miss']) assert.equal(impactHold({quality:0.98,[flag]:true}),0)
  assert.equal(impactHold({quality:0.42}),0)
})

test('shot choice, foot and difficulty alter the contact window and grades change speed and risk', () => {
  const ball = delivery({mode:0, length:6.5, line:0.35})
  const shot = {angle:0.72, t:idealContact, foot:'front', type:0}
  const width = (level, extra) => contactModel(ball, {...shot,...extra},level).goodWindow
  assert.ok(width(0)>width(2))
  assert.ok(width(1)>width(1,{foot:'back'}))
  assert.ok(width(1)>width(1,{angle:-0.72}))
  const results = [0,-0.035,-0.12,0.12].map(dt=>resolve(ball,{...shot,foot:'auto',t:idealContact+dt},1))
  assert.deepEqual(results.map(r=>r.grade),['Perfect','Good','Early','Late'])
  assert.ok(results[0].exitSpeed > results[1].exitSpeed)
  assert.ok(results[1].edgeRisk < results[3].edgeRisk)
})

test('three accurate taps reduce the miss distance with the same release offset', () => {
  const taps = []
  for (const t of strides) {
    assert.equal(strideTap(taps,t),true)
    assert.equal(strideTap(taps,t+0.01),false)
  }
  assert.equal(releaseModel(taps,0).rhythm,1)
  function distance(taps) {
    const {error} = releaseModel(taps,0.12)
    const d = delivery({mode:0,line:0,length:5,error})
    return Math.hypot(d.x,d.bounce-5)
  }
  assert.ok(distance(taps) < distance([]))
  assert.ok(distance([]) < distance([0,0,0]))
})

test('replay records real transforms, interpolates, caps memory and isolates phases', () => {
  const node = new Object3D()
  const tape = new DeliveryTape([node], 10)
  for(let n=0;n<55;n++) {
    node.position.x = n
    node.rotation.y = n/55
    node.scale.y = 1+n/55
    tape.capture('hit',n)
  }
  assert.ok(tape.frames.hit.length<=10)
  assert.equal(tape.play('flight',1),false)
  assert.equal(tape.play('hit',20.5),true)
  assert.ok(Math.abs(node.position.x-20.5)<0.001)
  assert.ok(Math.abs(node.rotation.y-20.5/55)<0.001)
  assert.ok(Math.abs(node.scale.y-1-20.5/55)<0.001)
})

test('director honours follow preference and switches to LBW tracking in replays', () => {
  const g={phase:'hit',post:2.7,res:{fielder:4,pickup:3}}
  assert.equal(shotFor(g,{x:10,z:20}),'chase')
  assert.equal(shotFor(g,{x:60,z:0}),'rope')
  assert.equal(shotFor({...g,camFollow:false},{x:60,z:0}),'batting')
  g.res.out='Lbw'
  assert.equal(shotFor({...g,replay:true},{x:0,z:9}),'tracking')
})

test('partnership resets after wickets, projection respects format and late chases lift the crowd', () => {
  const s={score:81,balls:54,wickets:2,fow:[{score:40},{score:67}]}
  assert.deepEqual(scoreContext(s,120,0,false),{stand:14,projected:180})
  assert.equal(scoreContext(s,120,100,false).projected,null)
  assert.equal(scoreContext(s,6000,0,true).projected,null)
  assert.ok(crowdBed(81,54,60,90,7)>crowdBed(81,54,120,90,2))
})

test('shipped GLB contains a weighted skeleton and aligned three-stage shots', async () => {
  const file=readFileSync(new URL('./src/assets/player.glb',import.meta.url))
  const gltf=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.length),'')
  const player=gltf.scene.getObjectByName('Cricketer')
  assert.ok(player.isSkinnedMesh && player.skeleton.bones.length>=8)
  assert.ok(player.geometry.attributes.skinWeight.count>500)
  assert.equal(gltf.animations.length,10)
  for(const clip of gltf.animations) {
    const stroke=clip.tracks.find(t=>t.name==='Stroke.position')
    assert.ok(Math.abs(stroke.times[4]-0.67)<0.001)
    assert.equal(stroke.values[13],0.5)
  }
})
