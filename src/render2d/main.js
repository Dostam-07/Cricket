// Powerplay 2D fallback renderer — zero WebGL required.
// Uses the exact same deterministic src/core/cricket.js engine as Lite & HD.
import { delivery, resolve, computerShot, innings, record, done, fieldPresets, field, overText, clamp } from '../core/cricket.js'
import { setCoreSeed } from '../core/rng.js'

const $ = (id) => document.getElementById(id)
const canvas = $('c')
const ctx = canvas.getContext('2d')
const W = canvas.width
const H = canvas.height

const LIMIT = 12
let s = innings(0)
let role = 'bat' // 'bat' | 'bowl'
let phase = 'ready' // 'ready' | 'run' | 'flight' | 'hit' | 'result'
let clock = 0
let d = null
let res = null
let shot = null
let aimAngle = 0
let line = 0
let length = 5.2
let runCalls = 0
let catchWindow = false
let msg = 'Press Enter to face ball · Arrows aim · S play · Shift+S loft · D run'
let needlePos = 0
const horizonY = H * 0.29

fieldPresets.Balanced.forEach((p, i) => {
  if (field[i]) {
    field[i][0] = p[0]
    field[i][1] = p[1]
  }
})

// Simple behind-the-bowler perspective projection (world z in [-22..68], x lateral).
function proj(x, y, z) {
  const camZ = -21.5
  const dz = Math.max(1.2, z - camZ)
  const scale = 680 / dz
  const sx = W * 0.5 + x * scale
  const sy = horizonY + 110 * (1 / Math.max(0.28, dz / 16)) - y * scale
  return { x: sx, y: sy, scale }
}

function updateHud() {
  $('score').textContent = `IND ${s.score}/${s.wickets} · ${overText(s.balls)} / ${LIMIT / 6} OV`
  $('modeTag').textContent = role === 'bat' ? 'BATTING' : 'BOWLING'
  $('btnRole').textContent = role === 'bat' ? 'Switch: Bowl' : 'Switch: Bat'
  $('msg').textContent = msg
  $('needle').style.left = `${clamp(needlePos, 0.02, 0.98) * 100}%`
}

function resetMatch() {
  setCoreSeed(671)
  s = innings(0)
  phase = 'ready'
  d = null
  res = null
  shot = null
  runCalls = 0
  catchWindow = false
  needlePos = 0.1
  msg = 'New 2-over match ready! Press Enter to start.'
  updateHud()
}

function startBall() {
  if (done(s, LIMIT, 0)) return resetMatch()
  if (phase === 'result') {
    phase = 'ready'
    d = null
    res = null
    shot = null
    runCalls = 0
    catchWindow = false
    msg = role === 'bat' ? 'Arrows aim · Enter face ball' : 'Arrows move marker · Enter bowl'
    updateHud()
    return
  }
  if (phase !== 'ready') return
  d = delivery({
    mode: 0,
    line: role === 'bowl' ? line : (Math.random() - 0.5) * 0.44,
    length: role === 'bowl' ? length : 3.2 + Math.random() * 3.4,
    side: 1,
    bowler: { style: 'pf', role: 'bowl', star: true },
    batter: { role: 'bat', hand: 'R', star: true },
    conf: s.batters[s.striker].conf,
  })
  shot = null
  res = null
  runCalls = 0
  catchWindow = false
  clock = 0
  phase = 'run'
  msg = role === 'bat' ? 'Watch the pitch! Press S (or Shift+S loft) in green.' : 'Press S in green to release!'
  updateHud()
}

function playShot(loft = false) {
  if (phase === 'flight' && role === 'bat' && !shot) {
    const t = clamp(clock / Math.max(0.2, d.flight), 0.1, 1.15)
    shot = { t, angle: aimAngle, type: loft ? 1 : 0, foot: d.bounce < 3.6 ? 'back' : 'front', power: 100 }
    msg = loft ? 'LOFTED!' : 'STROKE PLAYED!'
    return
  }
  if (phase === 'run' && role === 'bowl') {
    const err = (needlePos - 0.5) * 0.8
    d = delivery({
      mode: 0,
      line: line + err * 0.35,
      length,
      side: 1,
      bowler: { style: 'pf', role: 'bowl', star: true },
      batter: { role: 'bat', hand: 'R', star: true },
      conf: s.batters[s.striker].conf,
    })
    clock = 0
    phase = 'flight'
    msg = 'Ball in flight...'
    return
  }
  if (catchWindow && role === 'bowl') {
    catchWindow = false
    res = { ...res, out: 'Caught', runs: 0 }
    finishBall('CAUGHT! Great take!')
  }
}

function callRun() {
  if (phase === 'hit' && role === 'bat' && res && !res.out && res.runs < 4 && runCalls < 3) {
    runCalls++
    msg = `RUNNING! ${runCalls} called`
  }
}

function finishBall(label) {
  if (!res) return
  if (runCalls > 0 && !res.out && res.runs < 4) {
    res = { ...res, runs: Math.max(res.runs, Math.min(3, runCalls)) }
  }
  record(s, res)
  phase = 'result'
  clock = 0
  catchWindow = false
  msg = `${label} · Press Enter for next ball`
  updateHud()
}

function step(dt) {
  if (phase === 'run') {
    clock += dt
    needlePos = (clock / 0.85) % 1
    if (role === 'bat' && clock >= 0.85) {
      clock = 0
      phase = 'flight'
      needlePos = 0
    } else if (role === 'bowl' && clock >= 1.25) {
      clock = 0
      phase = 'flight'
      msg = 'Released!'
    }
  } else if (phase === 'flight') {
    clock += dt
    needlePos = clamp(clock / Math.max(0.25, d.flight), 0, 1)
    if (clock >= d.flight * 0.96) {
      const chosen = role === 'bat' ? shot : computerShot(d, 0, 1, 0, 7)
      res = resolve(d, chosen, 1)
      clock = 0
      phase = 'hit'
      catchWindow = role === 'bowl' && res.out === 'Caught'
      msg = catchWindow
        ? 'CATCH CHANCE! Press S now!'
        : res.out
          ? `${res.out.toUpperCase()}!`
          : res.runs >= 6
            ? 'SIX!'
            : res.runs === 4
              ? 'FOUR!'
              : `${res.stroke || 'Played'} · Press D to run`
    }
  } else if (phase === 'hit') {
    clock += dt
    if (clock >= Math.min(3.2, Math.max(1.2, res.duration || 1.2))) {
      const label = res.out ? res.out.toUpperCase() : res.runs === 6 ? 'SIX!' : res.runs === 4 ? 'FOUR!' : `${res.runs} run${res.runs === 1 ? '' : 's'}`
      finishBall(label)
    }
  }
  updateHud()
}

function drawPlayer(x, y, z, fill, accent, hasBat = false, swing = 0) {
  const p = proj(x, y, z)
  const h = 1.78 * p.scale
  const w = h * 0.24
  ctx.fillStyle = 'rgba(0,0,0,0.28)'
  ctx.beginPath()
  ctx.ellipse(p.x, p.y, w * 0.9, w * 0.26, 0, 0, Math.PI * 2)
  ctx.fill()
  // Legs
  ctx.fillStyle = accent
  ctx.fillRect(p.x - w * 0.42, p.y - h * 0.44, w * 0.34, h * 0.44)
  ctx.fillRect(p.x + w * 0.08, p.y - h * 0.44, w * 0.34, h * 0.44)
  // Torso
  ctx.fillStyle = fill
  ctx.fillRect(p.x - w * 0.52, p.y - h * 0.78, w * 1.04, h * 0.36)
  // Head
  ctx.fillStyle = '#c48a64'
  ctx.beginPath()
  ctx.arc(p.x, p.y - h * 0.89, w * 0.32, 0, Math.PI * 2)
  ctx.fill()
  if (hasBat) {
    ctx.save()
    ctx.translate(p.x + w * 0.45, p.y - h * 0.58)
    ctx.rotate(-0.4 + swing * 1.6)
    ctx.fillStyle = '#d9b472'
    ctx.fillRect(-w * 0.1, 0, w * 0.2, h * 0.46)
    ctx.restore()
  }
}

function draw() {
  // Sky
  const sky = ctx.createLinearGradient(0, 0, 0, horizonY + 20)
  sky.addColorStop(0, '#103568')
  sky.addColorStop(1, '#79b2e6')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, W, horizonY + 20)

  // Stand strip
  ctx.fillStyle = '#182b47'
  ctx.fillRect(0, horizonY - 34, W, 38)
  ctx.fillStyle = '#c0fb43'
  ctx.fillRect(0, horizonY + 1, W, 3)

  // Outfield mown grass
  ctx.fillStyle = '#4e8a35'
  ctx.fillRect(0, horizonY + 4, W, H - horizonY)
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)'
    ctx.fillRect(0, horizonY + 4 + i * 64, W, 32)
  }

  // Perspective pitch trapezoid
  const pTL = proj(-1.7, 0, 11.4)
  const pTR = proj(1.7, 0, 11.4)
  const pBR = proj(1.7, 0, -11.4)
  const pBL = proj(-1.7, 0, -11.4)
  ctx.fillStyle = '#cbb289'
  ctx.beginPath()
  ctx.moveTo(pTL.x, pTL.y)
  ctx.lineTo(pTR.x, pTR.y)
  ctx.lineTo(pBR.x, pBR.y)
  ctx.lineTo(pBL.x, pBL.y)
  ctx.closePath()
  ctx.fill()

  // Creases
  ctx.strokeStyle = 'rgba(255,255,255,0.85)'
  ctx.lineWidth = 2
  for (const cz of [-8.84, 8.84]) {
    const a = proj(-1.6, 0, cz)
    const b = proj(1.6, 0, cz)
    ctx.beginPath()
    ctx.moveTo(a.x, a.y)
    ctx.lineTo(b.x, b.y)
    ctx.stroke()
  }

  // Landing marker
  const mk = proj(role === 'bowl' ? line : d ? d.x : line, 0, role === 'bowl' ? length : d ? d.bounce : length)
  ctx.strokeStyle = phase === 'flight' ? '#ffdd57' : '#c0fb43'
  ctx.lineWidth = 2.5
  ctx.beginPath()
  ctx.ellipse(mk.x, mk.y, mk.scale * 0.45, mk.scale * 0.16, 0, 0, Math.PI * 2)
  ctx.stroke()

  // Far stumps
  const st = proj(0, 0, 10.06)
  ctx.fillStyle = '#fff5dc'
  for (const dx of [-0.1, 0, 0.1]) {
    const sTop = proj(dx, 0.72, 10.06)
    ctx.fillRect(sTop.x - 1.5, sTop.y, 3, st.y - sTop.y)
  }

  // Fielders, keeper, batter, bowler (depth-sorted back to front)
  const actors = []
  for (let i = 1; i < 10; i++) {
    if (field[i]) actors.push({ x: field[i][0], z: field[i][1], c: '#eab308', a: '#ca8a04' })
  }
  actors.push({ x: 0, z: 12.6, c: '#eab308', a: '#ca8a04' })
  actors.push({ x: 0.2, z: 8.84, c: '#2563eb', a: '#1d4ed8', bat: true, swing: phase === 'hit' ? Math.min(1, clock * 3) : 0 })
  const bz = phase === 'run' ? -18 + (clock / 0.85) * 9 : -9
  actors.push({ x: 0.9, z: bz, c: '#eab308', a: '#ca8a04' })
  actors.sort((a, b) => b.z - a.z)
  for (const a of actors) drawPlayer(a.x, 0, a.z, a.c, a.a, a.bat, a.swing)

  // Live ball + shadow
  let bp = null
  if (phase === 'flight' && d) bp = d.pos(clamp(clock / d.flight, 0, 1))
  else if (phase === 'hit' && res) bp = res.position(clock)
  if (bp) {
    const sh = proj(bp[0], 0, bp[2])
    const bl = proj(bp[0], bp[1], bp[2])
    ctx.fillStyle = 'rgba(0,0,0,0.34)'
    ctx.beginPath()
    ctx.ellipse(sh.x, sh.y, Math.max(2, sh.scale * 0.08), Math.max(1, sh.scale * 0.03), 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#c81e2c'
    ctx.beginPath()
    ctx.arc(bl.x, bl.y, Math.max(3.5, bl.scale * 0.065), 0, Math.PI * 2)
    ctx.fill()
  }
}

let last = performance.now()
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  step(dt)
  draw()
  requestAnimationFrame(loop)
}

window.addEventListener('keydown', (e) => {
  if (e.code === 'ArrowLeft') { aimAngle = clamp(aimAngle - 0.16, -1.6, 1.6); line = clamp(line - 0.08, -0.7, 0.7) }
  if (e.code === 'ArrowRight') { aimAngle = clamp(aimAngle + 0.16, -1.6, 1.6); line = clamp(line + 0.08, -0.7, 0.7) }
  if (e.code === 'ArrowUp') length = clamp(length + 0.35, 1.6, 8.2)
  if (e.code === 'ArrowDown') length = clamp(length - 0.35, 1.6, 8.2)
  if (e.code === 'Enter') startBall()
  if (e.code === 'KeyS') playShot(e.shiftKey)
  if (e.code === 'KeyD') callRun()
  if (e.code === 'KeyR') resetMatch()
})
$('btnRole').onclick = () => { role = role === 'bat' ? 'bowl' : 'bat'; phase = 'ready'; updateHud() }
$('btnAction').onclick = startBall
$('btnHit').onclick = () => playShot(false)
$('btnLoft').onclick = () => playShot(true)
$('btnRun').onclick = callRun
$('btnReset').onclick = resetMatch

resetMatch()
window.__p2d = {
  state: () => ({ role, phase, score: s.score, wickets: s.wickets, balls: s.balls }),
  startBall,
  playShot,
}
requestAnimationFrame(loop)
