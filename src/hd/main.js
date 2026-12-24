// Powerplay HD — Phase 1 delivery stage.
// One bowler, one batter, one keeper, one ground. Uses the real core ball model
// (src/core/cricket.js) and a code-authored skinned humanoid (tools/make-hd-player.mjs).
import * as T from 'three'
import { delivery, resolve, fieldPresets, lengthName } from '../core/cricket.js'
import { buildGround } from './ground.js'
import { loadTemplate, instantiate, defaultColours } from './rig.js'
import { solveArmIK, aimBat, lockFeet } from './ik.js'
import { playCue, setMuted, isMuted } from './audio.js'

const V = (x, y, z) => new T.Vector3(x, y, z)
const $ = (id) => document.getElementById(id)
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
const smooth = (t) => {
  const c = clamp(t)
  return c * c * (3 - 2 * c)
}
const lerp = (a, b, t) => a + (b - a) * t

// ---------------------------------------------------------------------------
// Renderer / scene / lights
// ---------------------------------------------------------------------------
const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
renderer.setSize(window.innerWidth, window.innerHeight)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFSoftShadowMap
renderer.toneMapping = T.ACESFilmicToneMapping
renderer.toneMappingExposure = 1.05
$('stage').appendChild(renderer.domElement)

const scene = new T.Scene()
scene.background = new T.Color(0x9cc3e8)
scene.fog = new T.FogExp2(0xcfe2f2, 0.0032)
const camera = new T.PerspectiveCamera(32, window.innerWidth / window.innerHeight, 0.05, 600)

const hemi = new T.HemisphereLight(0xeaf4ff, 0x4e6b3a, 1.25)
scene.add(hemi)
const sun = new T.DirectionalLight(0xfff1d6, 2.6)
sun.position.set(-28, 42, 18)
sun.castShadow = true
sun.shadow.mapSize.set(2048, 2048)
Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 1, far: 110 })
sun.shadow.bias = -0.0002
sun.shadow.normalBias = 0.02
scene.add(sun)
const rim = new T.DirectionalLight(0x9ec4ff, 0.6)
rim.position.set(24, 16, -30)
scene.add(rim)

// Simple gradient environment for PBR reflections (PMREM).
{
  const envScene = new T.Scene()
  const envMap = new T.CanvasTexture(
    (() => {
      const c = document.createElement('canvas')
      c.width = 64
      c.height = 256
      const g = c.getContext('2d')
      const grad = g.createLinearGradient(0, 0, 0, 256)
      grad.addColorStop(0, '#6ba3e0')
      grad.addColorStop(0.48, '#dceaf6')
      grad.addColorStop(0.52, '#5c8a3f')
      grad.addColorStop(1, '#2d4a20')
      g.fillStyle = grad
      g.fillRect(0, 0, 64, 256)
      return c
    })(),
  )
  envMap.mapping = T.EquirectangularReflectionMapping
  envMap.colorSpace = T.SRGBColorSpace
  envScene.background = envMap
  const pmrem = new T.PMREMGenerator(renderer)
  scene.environment = pmrem.fromScene(envScene, 0.04).texture
  pmrem.dispose()
}

const groundApi = buildGround(scene)

// ---------------------------------------------------------------------------
// Ball
// ---------------------------------------------------------------------------
const BALL_SCALE = 1.7
const ballMesh = new T.Mesh(
  new T.SphereGeometry(0.036 * BALL_SCALE, 24, 16),
  new T.MeshStandardMaterial({ color: 0xb3141f, roughness: 0.45, metalness: 0.05 }),
)
ballMesh.castShadow = true
scene.add(ballMesh)
const shadowBlob = new T.Mesh(
  new T.CircleGeometry(0.09, 20),
  new T.MeshBasicMaterial({ color: 0x0a1206, transparent: true, opacity: 0.35, depthWrite: false }),
)
shadowBlob.rotation.x = -Math.PI / 2
scene.add(shadowBlob)
const trailGeo = new T.BufferGeometry()
trailGeo.setAttribute('position', new T.Float32BufferAttribute(new Float32Array(3 * 16), 3))
const trail = new T.Line(trailGeo, new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 }))
trail.frustumCulled = false
scene.add(trail)

// ---------------------------------------------------------------------------
// Delivery model (core)
// ---------------------------------------------------------------------------
const BOWLER = { style: 'pf', role: 'bowl', star: true, hand: 'R' }
const BATTER = { hand: 'R', role: 'bat' }
let aimLine = 0.04
let aimLength = 5.2
let shotIdx = 0
const SHOT_MODES = [
  { label: 'Drive', clip: 'FrontDrive', angle: 0.15, type: 0, foot: 'front', phase: 'FRONT-FOOT DRIVE' },
  { label: 'Pull', clip: 'BackPull', angle: -1.15, type: 1, foot: 'back', phase: 'BACK-FOOT PULL' },
  { label: 'Block', clip: 'Block', angle: 0.05, type: 2, foot: 'front', phase: 'FORWARD DEFENCE' },
]
const contactT = 0.915
let ballFlight, shot, shotResult, T_CONTACT, T_SHOT, contactGrip, batKeys
const contactDir = V(0, -0.85, -0.52).normalize()

// 3D Bowling Aim Ring & Ball-Tracking / Hawk-Eye Trajectory Group
const aimRing = new T.Mesh(
  new T.RingGeometry(0.18, 0.34, 32),
  new T.MeshBasicMaterial({ color: 0xc0fb43, transparent: true, opacity: 0.82, side: T.DoubleSide, depthWrite: false }),
)
aimRing.rotation.x = -Math.PI / 2
aimRing.position.y = 0.025
scene.add(aimRing)
const trackGroup = new T.Group()
trackGroup.visible = false
scene.add(trackGroup)

const T_RUN_END = 2.9
const T_GATHER = 2.9
const T_DELIV = 3.3
const T_REL = 3.64
const FLIGHT_SCALE = 1.2
const T_LOOP = 11.5
const STRIKER_Z = 8.84

function rebuildTrack() {
  while (trackGroup.children.length) {
    const ch = trackGroup.children.pop()
    ch.geometry?.dispose()
    ch.material?.dispose()
  }
  const fPts = []
  for (let i = 0; i <= 28; i++) {
    const [x, y, z] = ballFlight.pos(i / 28)
    fPts.push(V(x, Math.max(0.04, y), z))
  }
  const fTube = new T.Mesh(
    new T.TubeGeometry(new T.CatmullRomCurve3(fPts), 40, 0.038, 8, false),
    new T.MeshBasicMaterial({ color: 0x38e4ff, transparent: true, opacity: 0.86 }),
  )
  trackGroup.add(fTube)
  // Bounce marker disc
  const bRing = new T.Mesh(
    new T.CircleGeometry(0.24, 24),
    new T.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.85, side: T.DoubleSide }),
  )
  bRing.rotation.x = -Math.PI / 2
  bRing.position.set(ballFlight.x, 0.028, ballFlight.bounce)
  trackGroup.add(bRing)
  // Post-contact trajectory
  const sPts = []
  for (let i = 0; i <= 24; i++) {
    const [x, y, z] = shotResult.position(i * 0.09)
    sPts.push(V(x, Math.max(0.04, y), z))
  }
  const sTube = new T.Mesh(
    new T.TubeGeometry(new T.CatmullRomCurve3(sPts), 36, 0.036, 8, false),
    new T.MeshBasicMaterial({ color: 0xc0fb43, transparent: true, opacity: 0.78 }),
  )
  trackGroup.add(sTube)
}

function rebuildDelivery() {
  const sm = SHOT_MODES[shotIdx]
  ballFlight = delivery({ line: aimLine, length: aimLength, mode: 0, side: 1, bowler: BOWLER, batter: BATTER, conf: 0.5 })
  shot = { t: contactT, angle: sm.angle, type: sm.type, foot: sm.foot }
  shotResult = resolve(ballFlight, shot, 1)
  T_CONTACT = T_REL + FLIGHT_SCALE * ballFlight.flight * contactT
  T_SHOT = T_CONTACT - 0.52
  const C = ballFlight.at
  contactGrip = V(C[0], C[1], C[2]).addScaledVector(contactDir, -0.52)
  batKeys = [
    { t: T_SHOT - 0.42, g: V(-0.24, 0.86, 9.12), d: V(0.06, -0.94, 0.34) },
    { t: T_SHOT + 0.14, g: V(-0.26, 1.22, 9.2), d: V(0.15, 0.86, 0.49) },
    { t: T_SHOT + 0.4, g: V(-0.08, 1.08, 9.0), d: V(0.0, -0.5, -0.85) },
    { t: T_SHOT + 0.52, g: contactGrip.clone(), d: contactDir.clone() },
    { t: T_SHOT + 0.74, g: V(0.3, 1.22, 9.05), d: V(0.5, 0.72, -0.42) },
    { t: T_SHOT + 0.9, g: V(0.2, 1.02, 9.15), d: V(0.3, 0.5, -0.8) },
  ]
  aimRing.position.set(aimLine, 0.026, aimLength)
  aimRing.material.color.setHex(aimLength >= 5.7 ? 0xffd166 : aimLength >= 3.6 ? 0xc0fb43 : 0xff7070)
  const el = $('aimReadout')
  if (el) el.textContent = `${lengthName(aimLength)} · Line ${aimLine.toFixed(2)}m`
  rebuildTrack()
}
rebuildDelivery()
function batAt(t) {
  if (t <= batKeys[0].t) return { g: batKeys[0].g.clone(), d: batKeys[0].d.clone().normalize() }
  for (let i = 0; i < batKeys.length - 1; i++) {
    const a = batKeys[i], b = batKeys[i + 1]
    if (t <= b.t) {
      const k = smooth((t - a.t) / (b.t - a.t))
      return { g: a.g.clone().lerp(b.g, k), d: a.d.clone().lerp(b.d, k).normalize() }
    }
  }
  const last = batKeys[batKeys.length - 1]
  const back = batKeys[0]
  const k = smooth(clamp((t - last.t) / 0.45))
  return { g: last.g.clone().lerp(back.g, k), d: last.d.clone().lerp(back.d, k).normalize() }
}

// ---------------------------------------------------------------------------
// Characters
// ---------------------------------------------------------------------------
let bowler, batter, keeper, fielders = [], ready = false
const holder = new T.Group()
scene.add(holder)

async function boot() {
  const [tpl, lod2] = await Promise.all([
    loadTemplate('./assets/player-lod0.glb'),
    loadTemplate('./assets/player-lod2.glb').catch(() => null),
  ])
  const india = defaultColours({ skin: 0xb17852, shirt: 0x1a56c4, trousers: 0x123c8f, pads: 0xece4cf, helmet: 0x14264a })
  const aus = defaultColours({ skin: 0xd4a17c, shirt: 0xf0c21c, trousers: 0xd9ac12, pads: 0xece4cf, helmet: 0x0d3a2c })
  bowler = instantiate(tpl, aus, { withBat: false, withHelmet: false })
  batter = instantiate(tpl, india, { withBat: true, withHelmet: true })
  keeper = instantiate(tpl, aus, { withBat: false, withHelmet: true })
  holder.add(bowler.root, batter.root, keeper.root)
  batter.root.position.set(0, 0, 9.35)
  batter.root.rotation.y = Math.PI
  keeper.root.position.set(0, 0, 12.6)
  keeper.root.rotation.y = Math.PI
  // Full 11-player team on field: 9 outfielders on lightweight LOD2 sharing LOD0 animations!
  const fTpl = lod2
    ? { scene: lod2.scene, animations: lod2.animations?.length ? lod2.animations : tpl.animations }
    : tpl
  fielders = []
  const preset = fieldPresets.Balanced
  for (let i = 1; i <= 9; i++) {
    const [fx, fz] = preset[i]
    const f = instantiate(fTpl, aus, { withBat: false, withHelmet: false })
    f.home = V(fx, 0, fz)
    f.root.position.copy(f.home)
    f.root.rotation.y = Math.atan2(-fx, 8.84 - fz)
    holder.add(f.root)
    fielders.push(f)
  }
  ready = true
  $('status').textContent = 'HD stage ready · 11 players (LOD0 + LOD2)'
  render(0)
}

// ---------------------------------------------------------------------------
// Pose / IK for the batter (hands stay on the handle)
// ---------------------------------------------------------------------------
function poseBatter(t) {
  let clip = 'Stance'
  let ct = 0
  if (t >= T_SHOT && t <= T_SHOT + 0.9) {
    clip = SHOT_MODES[shotIdx].clip
    ct = t - T_SHOT
  } else if (t > T_SHOT + 0.9) {
    clip = 'Stance'
    ct = ((t - T_SHOT - 0.9) % 1.2) + 0.0
  } else {
    ct = t % 1.2
  }
  batter.pose(clip, ct)
  // Bat + both hands on the handle via IK.
  const { g, d } = batAt(t)
  const gripR = g
  const gripL = g.clone().addScaledVector(d, 0.17)
  // Bat blade direction is set after the right hand is solved.
  solveArmIK(batter.bones, 'R', gripR, V(-0.95, 0.85, 9.85))
  aimBat(batter.bones, d)
  solveArmIK(batter.bones, 'L', gripL, V(0.95, 0.85, 9.85))
  lockFeet(batter, 0, 0.04)
}

function poseBowler(t) {
  if (t < T_GATHER) {
    bowler.pose('RunUp', t % 0.72)
    // root motion along the pitch, feet locked to the stride by construction of the clip speed
    const k = t / T_GATHER
    bowler.root.position.set(0, 0, lerp(-24.5, -11.1, k))
  } else if (t < T_DELIV) {
    bowler.pose('Gather', t - T_GATHER)
    bowler.root.position.set(0, 0, -10.9)
  } else if (t < T_DELIV + 0.5) {
    bowler.pose('Delivery', t - T_DELIV)
    bowler.root.position.set(0, 0, lerp(-10.9, -9.6, clamp((t - T_DELIV) / 0.5)))
  } else {
    bowler.pose('FollowThrough', (t - T_DELIV - 0.5) % 0.95)
    const k = clamp((t - T_DELIV - 0.5) / 0.7)
    bowler.root.position.set(1.45 * k, 0, -9.5 - 1.6 * k)
  }
  bowler.root.rotation.y = t > T_DELIV + 0.5 ? 0.45 : 0
  lockFeet(bowler, 0, 0.04)
}

function poseKeeper(t) {
  const kt = t - 0.15
  if (kt >= 0 && kt <= 0.7) keeper.pose('KeeperTake', kt)
  else keeper.pose('KeeperTake', 0)
  lockFeet(keeper, 0, 0.04)
}

// ---------------------------------------------------------------------------
// Ball + camera direction
// ---------------------------------------------------------------------------
let camMode = 0
const camModes = ['Director', 'Batting', 'Side', 'Behind batter', 'Close-up']
const camPos = V(-2.4, 3.1, -19)
const camLook = V(0, 1.2, -2)
let camCut = -1

function ballState(t) {
  if (t < T_REL) return null
  const flightTime = FLIGHT_SCALE * ballFlight.flight
  if (t < T_REL + flightTime * contactT) {
    const p = (t - T_REL) / flightTime
    const [x, y, z] = ballFlight.pos(clamp(p, 0, 1))
    return { pos: V(x, y, z), phase: 'flight', speed: ballFlight.speed }
  }
  const s = t - T_CONTACT
  const [x, y, z] = shotResult.position(Math.max(0, s))
  return { pos: V(x, y, z), phase: 'shot', s }
}

function updateCamera(t, dt, ballPos) {
  if (camMode === 1) {
    // Batting: low, behind the bowler, locked while reading the ball
    camPos.set(-0.55, 2.0, -12.8)
    camLook.set(0.0, 1.05, 8.6)
  } else if (camMode === 2) {
    camPos.set(13.5, 2.6, 2.5)
    camLook.copy(ballPos || V(0, 1.0, 2))
  } else if (camMode === 3) {
    camPos.set(0.35, 1.85, 6.1)
    camLook.set(ballPos ? ballPos.x : 0, ballPos ? ballPos.y : 1.1, -9)
  } else if (camMode === 4) {
    camPos.set(2.7, 1.5, 6.3)
    camLook.set(-0.1, 1.05, 8.7)
  } else {
    // Director: three ball-motivated shots per loop.
    // Shot 1 (reading window) stays completely LOCKED so line and length read cleanly!
    const shot = t < T_GATHER ? 0 : t < T_CONTACT + 0.34 ? 1 : 2
    if (shot !== camCut) {
      camCut = shot
      if (shot === 0) camPos.set(-2.4, 3.1, -19)
      if (shot === 1) camPos.set(-0.95, 1.88, -12.4)
      if (shot === 2) camPos.set(14.0, 3.6, 6.8)
    }
    if (shot === 0) {
      const k = clamp(t / T_GATHER)
      camPos.x = lerp(-2.6, -1.2, k)
      camPos.y = lerp(3.2, 2.55, k)
      camPos.z = lerp(-20, -14.8, k)
      camLook.set(0, 1.15, lerp(-20, -9, k))
    } else if (shot === 1) {
      // Locked low reading camera — zero drift or FOV pumping while judging the ball
      camPos.set(-0.95, 1.88, -12.4)
      camLook.set(0, 1.02, 8.6)
    } else {
      // Motivated follow camera after contact + short outcome hold
      const target = ballPos || V(0, 1.2, 3)
      const k = smooth(clamp((t - (T_CONTACT + 0.34)) / 1.5))
      camPos.x = 14.0
      camPos.y = 3.6
      camPos.z = lerp(6.8, target.z * 0.8 + 2.2, k)
      camLook.set(lerp(target.x * 0.45, target.x, k), lerp(1.0, Math.max(0.7, target.y), k), lerp(8.6, target.z, k))
    }
  }
  // Smooth the director camera except on cuts
  camera.position.copy(camPos)
  camera.lookAt(camLook)
  camera.fov = camMode === 4 ? 30 : camMode === 1 ? 26 : camMode === 0 ? (t >= T_GATHER && t < T_CONTACT + 0.34 ? 25 : 32) : 30
  camera.updateProjectionMatrix()
}

// ---------------------------------------------------------------------------
// Frame
// ---------------------------------------------------------------------------
let stageT = 0
let paused = false
let last = performance.now()
let fpsSmooth = 60
let frames = 0

function poseFielders(t, ballPos) {
  const walkIn = t < T_REL ? smooth(clamp(t / T_GATHER)) * 2.2 : 2.2
  const chaseIdx = typeof shotResult.fielder === 'number' && shotResult.fielder >= 1 && shotResult.fielder <= 9
    ? shotResult.fielder - 1
    : 2
  const sinceHit = Math.max(0, t - T_CONTACT)
  for (let i = 0; i < fielders.length; i++) {
    const f = fielders[i]
    const dir = V(0 - f.home.x, 0, 8.84 - f.home.z).normalize()
    f.root.position.copy(f.home).addScaledVector(dir, walkIn)
    const isChaser = i === chaseIdx && sinceHit > 0.15 && ballPos
    if (isChaser) {
      const toBall = V(ballPos.x - f.root.position.x, 0, ballPos.z - f.root.position.z)
      const dist = toBall.length()
      const sprint = Math.min(dist * 0.95, Math.max(0, sinceHit - 0.15) * 6.4)
      if (dist > 0.5) f.root.position.addScaledVector(toBall.normalize(), sprint)
    }
    const look = ballPos && t >= T_CONTACT ? ballPos : V(0, 0, 8.84)
    f.root.rotation.y = Math.atan2(look.x - f.root.position.x, look.z - f.root.position.z)
    f.pose(isChaser || t < T_REL ? 'RunUp' : 'Stance', isChaser ? (sinceHit * 1.65) % 0.72 : t < T_REL ? (t * 0.45) % 0.72 : (t * 0.5) % 1.2)
    if (!isChaser && f.bones.upperArmL && f.bones.upperArmR) {
      f.bones.upperArmL.rotation.z = 1.18
      f.bones.upperArmR.rotation.z = -1.18
    }
    lockFeet(f, 0, 0.04)
  }
}

function stage(t) {
  if (!ready) return
  poseBowler(t)
  poseBatter(t)
  poseKeeper(t)
  const bs = ballState(t)
  poseFielders(t, bs ? bs.pos : null)
  if (bs) {
    ballMesh.visible = true
    shadowBlob.visible = true
    ballMesh.position.copy(bs.pos)
    shadowBlob.position.set(bs.pos.x, 0.02, bs.pos.z)
    shadowBlob.material.opacity = clamp(0.38 - bs.pos.y * 0.03, 0.06, 0.38)
    const pts = []
    for (let i = 0; i < 16; i++) {
      const tt = Math.max(0, t - i * 0.012)
      const s2 = ballState(tt)
      const p = s2 ? s2.pos : bs.pos
      pts.push(p.x, p.y, p.z)
    }
    trailGeo.setAttribute('position', new T.Float32BufferAttribute(pts, 3))
    trail.visible = true
  } else {
    ballMesh.visible = false
    shadowBlob.visible = false
    trail.visible = false
  }
  updateCamera(t, 0, bs ? bs.pos : null)
  // Quiet delivery HUD: dim non-essential chrome during the reading window!
  document.body.classList.toggle('reading', t >= T_GATHER && t < T_CONTACT && !trackGroup.visible)
  aimRing.visible = t < T_CONTACT + 0.15
  // phase label
  $('phase').textContent =
    t < T_GATHER ? 'RUN-UP' : t < T_DELIV ? 'GATHER' : t < T_REL ? 'DELIVERY STRIDE' : t < T_CONTACT ? 'BALL IN FLIGHT' : t < T_SHOT + 0.9 ? SHOT_MODES[shotIdx].phase : 'FOLLOW-THROUGH'
  $('clips').textContent = `bowler ${bowler.clip} · batter ${batter.clip} · keeper ${keeper.clip}`
}

function render(dt) {
  stage(stageT)
  renderer.render(scene, camera)
  frames++
  const info = renderer.info.render
  $('stats').textContent = `${info.calls} calls · ${(info.triangles / 1000).toFixed(1)}k tris · ${fpsSmooth.toFixed(0)} fps · ${camModes[camMode]}`
}

let slowMo = false
let firedRel = false, firedBnc = false, firedBat = false
function resetCues() { firedRel = firedBnc = firedBat = false }
function loop(now) {
  const rawDt = Math.min(0.05, (now - last) / 1000)
  last = now
  if (rawDt > 0) fpsSmooth = fpsSmooth * 0.94 + (1 / rawDt) * 0.06
  if (!paused && ready) {
    const prevT = stageT
    stageT += rawDt * (slowMo ? 0.35 : 1)
    if (stageT > T_LOOP) { stageT = 0; resetCues() }
    const tBounce = T_REL + FLIGHT_SCALE * ballFlight.flight * clamp((ballFlight.bounce + 9) / 18, 0.25, 0.85)
    if (!firedRel && prevT < T_REL && stageT >= T_REL) { firedRel = true; playCue('release') }
    if (!firedBnc && prevT < tBounce && stageT >= tBounce) { firedBnc = true; playCue('bounce') }
    if (!firedBat && prevT < T_CONTACT && stageT >= T_CONTACT) { firedBat = true; playCue('bat') }
  }
  render(rawDt)
  requestAnimationFrame(loop)
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight
  camera.updateProjectionMatrix()
  renderer.setSize(window.innerWidth, window.innerHeight)
})
let lightMode = 0
const lightModes = [
  { name: 'Day', bg: 0x9cc3e8, fog: 0xcfe2f2, sun: 0xfff1d6, sunI: 2.6, sunPos: [-28, 42, 18], hemiSky: 0xeaf4ff, hemiGnd: 0x4e6b3a, hemiI: 1.25, rimI: 0.6, exp: 1.05 },
  { name: 'Dusk', bg: 0xe39e6d, fog: 0xdca178, sun: 0xffb36c, sunI: 2.35, sunPos: [-36, 16, 22], hemiSky: 0xffd2a8, hemiGnd: 0x3f4a2e, hemiI: 0.92, rimI: 0.85, exp: 1.0 },
  { name: 'Floodlit', bg: 0x0b1629, fog: 0x162640, sun: 0xd8e8ff, sunI: 1.75, sunPos: [-22, 34, -18], hemiSky: 0x5c7aa8, hemiGnd: 0x1e2c1a, hemiI: 0.88, rimI: 1.2, exp: 1.15 },
]
function applyLight(idx) {
  lightMode = ((idx % lightModes.length) + lightModes.length) % lightModes.length
  const m = lightModes[lightMode]
  scene.background.setHex(m.bg)
  scene.fog.color.setHex(m.fog)
  sun.color.setHex(m.sun)
  sun.intensity = m.sunI
  sun.position.set(...m.sunPos)
  hemi.color.setHex(m.hemiSky)
  hemi.groundColor.setHex(m.hemiGnd)
  hemi.intensity = m.hemiI
  rim.intensity = m.rimI
  renderer.toneMappingExposure = m.exp
  groundApi?.setLighting?.(lightMode)
  if ($('btnLight')) $('btnLight').textContent = m.name
}
function toggleTrack(force) {
  trackGroup.visible = force === undefined ? !trackGroup.visible : !!force
  $('btnTrack')?.classList.toggle('on', trackGroup.visible)
}
function toggleSlow(force) {
  slowMo = force === undefined ? !slowMo : !!force
  $('btnSlow')?.classList.toggle('on', slowMo)
}
function cycleCam() {
  camMode = (camMode + 1) % camModes.length
  if ($('btnCam')) $('btnCam').textContent = `Cam: ${camModes[camMode]}`
}
function setShotMode(idx) {
  shotIdx = ((idx % SHOT_MODES.length) + SHOT_MODES.length) % SHOT_MODES.length
  if ($('btnShot')) $('btnShot').textContent = `Shot: ${SHOT_MODES[shotIdx].label}`
  rebuildDelivery()
}
function toggleAudio() {
  setMuted(!isMuted())
  const b = $('btnAudio')
  if (b) {
    b.textContent = isMuted() ? 'Sound: Off' : 'Sound: On'
    b.classList.toggle('on', !isMuted())
  }
}
if ($('btnShot')) $('btnShot').onclick = () => setShotMode(shotIdx + 1)
if ($('btnAudio')) $('btnAudio').onclick = toggleAudio
if ($('btnLight')) $('btnLight').onclick = () => applyLight(lightMode + 1)
if ($('btnSlow')) $('btnSlow').onclick = () => toggleSlow()
if ($('btnTrack')) $('btnTrack').onclick = () => toggleTrack()
if ($('btnCam')) $('btnCam').onclick = cycleCam
window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    paused = !paused
    e.preventDefault()
  }
  if (e.code === 'Digit1') setShotMode(0)
  if (e.code === 'Digit2') setShotMode(1)
  if (e.code === 'Digit3') setShotMode(2)
  if (e.code === 'KeyM') toggleAudio()
  if (e.code === 'KeyR') { stageT = 0; resetCues() }
  if (e.code === 'KeyC') cycleCam()
  if (e.code === 'KeyL') applyLight(lightMode + 1)
  if (e.code === 'KeyB') toggleTrack()
  if (e.code === 'KeyP') toggleSlow()
  // Forgiving bowling aim adjustments (smooth small steps!)
  if (e.code === 'ArrowLeft') { aimLine = clamp(aimLine - 0.05, -0.55, 0.55); rebuildDelivery() }
  if (e.code === 'ArrowRight') { aimLine = clamp(aimLine + 0.05, -0.55, 0.55); rebuildDelivery() }
  if (e.code === 'ArrowUp') { aimLength = clamp(aimLength + 0.28, 1.8, 8.2); rebuildDelivery() }
  if (e.code === 'ArrowDown') { aimLength = clamp(aimLength - 0.28, 1.8, 8.2); rebuildDelivery() }
})
$('lods').onchange = async (e) => {
  // Hot-swap the LOD template (keeps the same animation clips).
  const lod = e.target.value
  const tpl = await loadTemplate(`./assets/player-${lod}.glb`)
  const colours = [
    defaultColours({ skin: 0xd4a17c, shirt: 0xf0c21c, trousers: 0xd9ac12, helmet: 0x0d3a2c }),
    defaultColours({ skin: 0xb17852, shirt: 0x1a56c4, trousers: 0x123c8f, helmet: 0x14264a }),
    defaultColours({ skin: 0xd4a17c, shirt: 0xf0c21c, trousers: 0xd9ac12, helmet: 0x0d3a2c }),
  ]
  const fresh = [
    instantiate(tpl, colours[0], { withBat: false, withHelmet: false }),
    instantiate(tpl, colours[1], { withBat: true, withHelmet: true }),
    instantiate(tpl, colours[2], { withBat: false, withHelmet: true }),
  ]
  holder.remove(bowler.root, batter.root, keeper.root)
  bowler = fresh[0]
  batter = fresh[1]
  keeper = fresh[2]
  holder.add(bowler.root, batter.root, keeper.root)
  batter.root.position.set(0, 0, 9.35)
  batter.root.rotation.y = Math.PI
  keeper.root.position.set(0, 0, 12.6)
  keeper.root.rotation.y = Math.PI
  ready = true
  render(0)
}

// Test / capture hooks (deterministic stage time)
window.__hd = {
  setTime(t) {
    stageT = t
    paused = true
    render(0)
  },
  camera(mode) {
    camMode = mode
    render(0)
  },
  lighting(mode) {
    applyLight(mode)
    render(0)
  },
  track(on) {
    toggleTrack(on)
    render(0)
  },
  slowMo(on) {
    toggleSlow(on)
    render(0)
  },
  aim(line, length) {
    aimLine = clamp(line, -0.55, 0.55)
    aimLength = clamp(length, 1.8, 8.2)
    rebuildDelivery()
    render(0)
  },
  shot(idx) {
    setShotMode(idx)
    render(0)
  },
  get time() {
    return stageT
  },
  get ready() {
    return ready
  },
  timeline: { T_RUN_END, T_GATHER, T_DELIV, T_REL, T_FLIGHT: FLIGHT_SCALE * ballFlight.flight, T_CONTACT, T_SHOT, T_LOOP },
  contact: () => ({ ball: ballFlight.at, result: { runs: shotResult.runs, out: shotResult.out } }),
  stats: () => ({ ...renderer.info.render, ...renderer.info.memory }),
  inspect: () => {
    const out = []
    holder.traverse((o) => {
      if (!o.isSkinnedMesh) return
      const si = o.geometry.attributes.skinIndex
      let max = 0
      for (let i = 0; i < si.count * 4; i++) max = Math.max(max, si.array[i])
      out.push({ name: o.name, mat: o.material.name, bones: o.skeleton.bones.length, missing: o.skeleton.bones.filter((b) => !b).length, maxIdx: max, bind: o.skeleton.boneInverses.length })
    })
    return out
  },
}

boot().then(() => {
  requestAnimationFrame(loop)
})
