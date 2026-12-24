import * as T from 'three'
import { dress } from './rig.js'
import { shirtFront } from './shirt.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { clamp } from './core/cricket.js'
import { strikePose } from './core/physics.js'

const V = (x, y, z) => new T.Vector3(x, y, z),
  up = V(0, 1, 0),
  white = 0xf8f7ef,
  ink = 0x101f35
const cloth = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.68, metalness: 0.04 })
const geo = new Map()

function model(recipe, key) {
  if (key && geo.has(key)) return new T.Mesh(geo.get(key), cloth)
  const parts = []
  function part(g, c, x, y, z, rx = 0, ry = 0, rz = 0) {
    g.rotateX(rx)
    g.rotateY(ry)
    g.rotateZ(rz)
    g.translate(x, y, z)
    const tint = new T.Color(c),
      rgb = []
    for (let i = 0; i < g.attributes.position.count; i++) rgb.push(tint.r, tint.g, tint.b)
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    parts.push(g)
  }
  const egg = (c, x, y, z, w, h, d, ...r) =>
    part(new T.SphereGeometry(1, 14, 10).scale(w, h, d), c, x, y, z, ...r)
  const box = (c, x, y, z, w, h, d, ...r) => part(new T.BoxGeometry(w, h, d), c, x, y, z, ...r)
  const tube = (c, x, y, z, a, b, h, ...r) => part(new T.CylinderGeometry(a, b, h, 12), c, x, y, z, ...r)
  recipe(egg, box, tube, part)
  const g = mergeGeometries(parts)
  if (key) geo.set(key, g)
  return new T.Mesh(g, cloth)
}

function segment(mesh, a, b) {
  mesh.position.lerpVectors(a, b, 0.5)
  mesh.scale.y = Math.max(0.001, a.distanceTo(b))
  mesh.quaternion.setFromUnitVectors(up, b.clone().sub(a).normalize())
}

function label(team, name, num) {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')
  ctx.fillStyle = team.print
  ctx.font = 'bold 38px Arial'
  ctx.textAlign = 'center'
  ctx.fillText(name.split(' ').pop().toUpperCase(), 128, 45, 242)
  ctx.font = 'bold 200px Impact, Arial'
  ctx.fillText(num, 128, 222, 235)
  let m = new T.CanvasTexture(c)
  m.colorSpace = T.SRGBColorSpace
  const p = new T.Mesh(
    new T.PlaneGeometry(0.31, 0.32),
    new T.MeshBasicMaterial({ map: m, transparent: true, depthWrite: false }),
  )
  p.position.set(0, 0.33, 0.156)
  return p
}

export class Player {
  constructor(team, index, role, mirror = false, isBowler = false) {
    const root = (this.root = new T.Group()),
      add = (m) => {
        root.add(m)
        return m
      }
    this.role = role
    this.mirror = mirror
    this.isBowler = isBowler
    if (mirror) root.scale.x = -1
    const batter = role === 'bat',
      keeper = role === 'keep',
      ump = role === 'ump',
      guard = batter || keeper
    const shirt = ump ? 0xd9e4ee : team.kit,
      trim = ump ? ink : team.accent,
      leg = ump ? 0x172133 : team.pants
    const skin = team.skin[index % team.skin.length],
      helmet = team.helmet
    this.body = add(
      model(
        (egg, box, tube) => {
          egg(leg, 0, 0, 0, 0.2, 0.146, 0.182)
          tube(shirt, 0, 0.25, 0, 0.252, 0.185, 0.47)
          egg(shirt, 0, 0.472, 0, 0.285, 0.132, 0.222)
          tube(trim, 0, 0.552, 0, 0.134, 0.142, 0.05)
          tube(skin, 0, 0.612, 0, 0.09, 0.102, 0.092)
          tube(leg, 0, 0.038, 0, 0.19, 0.192, 0.044)
          for (let s of [-1, 1]) {
            box(trim, s * 0.219, 0.33, 0, 0.028, 0.355, 0.074, 0, 0, -s * 0.12)
            egg(trim, s * 0.188, 0.545, 0.01, 0.096, 0.022, 0.14, 0, 0, -s * 0.29)
          }
          if (ump || team.whites) egg(trim, -0.11, 0.414, -0.206, 0.034, 0.041, 0.014)
        },
        'body' + shirt + skin + role,
      ),
    )
    this.body.scale.z = 0.705
    if (!ump && !team.whites && team.shirt) this.body.add(shirtFront(team, mirror))
    if (!ump) {
      this.tag = label(team, team.players[index], index * 6 + 7)
      this.tag.position.z = 0.253
      if (mirror) this.tag.scale.x = -1
      this.body.add(this.tag)
    }
    this.head = add(
      model(
        (egg, box, tube, part) => {
          egg(skin, 0, 0, 0, 0.122, 0.152, 0.132)
          egg(skin, 0, -0.055, -0.037, 0.102, 0.095, 0.1)
          egg(skin, 0, -0.022, -0.132, 0.02, 0.031, 0.026)
          egg(0x241d1b, 0, 0.036, 0.035, 0.13, 0.137, 0.12)
          if (index % 3 !== 2) egg(0x34251e, 0, -0.105, -0.058, 0.091, 0.056, 0.08)
          for (let s of [-1, 1]) {
            egg(skin, 0.118 * s, -0.017, 0, 0.023, 0.04, 0.023)
            egg(ink, 0.047 * s, 0.005, -0.121, 0.012, 0.008, 0.009)
          }
          if (guard) {
            part(
              new T.SphereGeometry(0.158, 22, 12, 0, Math.PI * 2, 0, 1.66).scale(1, 1, 1.07),
              helmet,
              0,
              0.04,
              0,
            )
            egg(helmet, 0, 0.045, -0.114, 0.15, 0.014, 0.124)
            egg(trim, 0, 0.1, -0.155, 0.024, 0.027, 0.01)
            for (let s of [-1, 1]) {
              egg(helmet, s * 0.136, -0.009, 0, 0.027, 0.09, 0.084)
              tube(0x9aa4ad, s * 0.137, -0.047, -0.112, 0.005, 0.005, 0.18, 0.84)
              tube(0x9aa4ad, s * 0.093, -0.098, -0.181, 0.004, 0.004, 0.085, 0.1)
            }
            for (let y of [-0.058, -0.099, -0.14]) {
              const pts = Array.from({ length: 17 }, (_, i) =>
                V(0.151 * Math.cos((i * Math.PI) / 16), y, -0.04 - 0.171 * Math.sin((i * Math.PI) / 16)),
              )
              part(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 18, 0.005, 5, false), 0x89919d, 0, 0, 0)
            }
          } else if (isBowler) {
            // Bowlers run in bare-headed (no cap/visor flying off during the run-up).
            egg(0x241d1b, 0, 0.056, 0.012, 0.132, 0.128, 0.13)
            egg(0x241d1b, 0, 0.088, -0.028, 0.118, 0.072, 0.105)
          } else {
            tube(ump ? white : leg, 0, 0.114, 0, 0.109, 0.139, 0.094)
            egg(
              ump ? white : leg,
              0,
              0.068,
              ump ? 0 : -0.1,
              ump ? 0.242 : 0.136,
              0.015,
              ump ? 0.238 : 0.123,
            )
          }
        },
        'h' + skin + shirt + guard + (isBowler ? 'b' : '') + (index % 3),
      ),
    )
    const pad = team.whites ? white : team.pants
    this.limbs = [-1, 1].map((s) => {
      const limb = (name, recipe) => add(model(recipe, name + role + shirt + skin))
      return {
        thigh: limb('th', (e, b, t) => {
          t(leg, 0, 0, 0, 0.112, 0.079, 1)
          b(trim, s * 0.09, 0.14, 0, 0.013, 0.68, 0.028, 0, 0, -s * 0.037)
        }),
        shin: limb('sh', (e, b, t) => {
          t(leg, 0, 0, 0, 0.083, 0.054, 1)
          if (guard) {
            e(pad, 0, 0.12, -0.064, 0.098, 0.61, 0.058)
            for (let i = -2; i <= 2; i++) e(pad, i * 0.032, 0.02, -0.1, 0.019, 0.417, 0.026)
            b(trim, 0, 0.39, -0.12, 0.152, 0.031, 0.019)
            b(trim, 0, 0.53, -0.11, 0.07, 0.082, 0.017)
            for (let y of [-0.26, 0.18]) t(pad, 0, y, 0, 0.082, 0.082, 0.096)
          }
        }),
        foot: limb('ft', (e, b) => {
          e(white, 0, 0, -0.055, 0.082, 0.07, 0.154)
          b(ink, 0, -0.044, -0.05, 0.138, 0.027, 0.232)
          e(trim, s * 0.07, 0.001, -0.06, 0.015, 0.02, 0.064, -0.3)
        }),
        sleeve: limb('sl', (e, b, t) => {
          t(skin, 0, 0, 0, 0.077, 0.054, 1)
          t(shirt, 0, 0.19, 0, 0.094, 0.081, 0.65)
          t(trim, 0, -0.123, 0, 0.082, 0.082, 0.058)
          e(shirt, 0, 0.46, 0, 0.093, 0.285, 0.092)
        }),
        arm: limb('ar', (e, b, t) => {
          t(skin, 0, 0, 0, 0.06, 0.038, 1)
          t(guard ? white : trim, 0, -0.41, 0, 0.046, 0.048, 0.142)
        }),
        hand: limb('gl', (e, b) => {
          e(guard ? white : skin, 0, 0, 0, 0.063, 0.072, 0.067)
          if (guard) {
            for (let i = -1; i <= 1; i++) e(white, i * 0.038, 0, 0.044, 0.022, 0.062, 0.037)
            b(trim, 0, 0, 0.075, 0.092, 0.026, 0.012)
          }
        }),
      }
    })
    if (batter)
      this.bat = add(
        model((e, b, t) => {
          t(ink, 0, 0.135, 0, 0.019, 0.019, 0.35)
          b(0xf7d395, 0, -0.31, 0, 0.119, 0.59, 0.06)
          b(0xfdf1ce, 0, -0.32, 0.031, 0.102, 0.572, 0.006)
          b(ink, 0, -0.206, 0.036, 0.092, 0.238, 0.008)
          for (let i = 0; i < 3; i++)
            b(0xbdff3c, 0, -0.158 - i * 0.047, 0.043, 0.076, 0.022, 0.008, 0, 0, -0.25)
          b(0xbd402b, 0, -0.608, 0, 0.114, 0.012, 0.062)
        }, 'bat'),
      )
    if (!ump) dress(this, [leg,shirt,trim,skin])
  }

  pose({
    time = 0,
    run = 0,
    bowl = -1,
    pace = 1,
    bowlStyle = '',
    swing = -1,
    clip = 'stance',
    clipTime = 0,
    stride = null,
    angle = 0,
    type = 0,
    style = '',
    foot = 'auto',
    reach = 0,
    height = 0.48,
    load = 0,
    catchY = -1,
    throwAge = -1,
    plant = 0,
    padBlock = 0,
    strikeZ = -0.45,
    dive = 0,
    celebrate = 0,
    celeb = '',
    celebPhase = 0,
    signal = '',
  } = {}) {
    let bat = this.role === 'bat',
      keep = this.role === 'keep',
      ump = this.role === 'ump'
    const cMode = celeb || (celebrate === 1 ? 'jump' : celebrate === 2 ? 'batraise' : celebrate === 3 ? 'clap' : '')
    const cTime = time + celebPhase
    const step = stride == null ? Math.sin(cTime * 13) : Math.cos(stride),
      lift = stride == null ? Math.cos(cTime * 13) : -Math.sin(stride),
      move = run > 0,
      stance = bat && !move,
      crouch = move || cMode ? 0 : keep ? 0.44 : stance ? 0.128 - 0.042 * load : ump ? 0 : 0.077
    const motion = bat && this.rig?.sample(stance && !cMode ? clip : 'stance', clipTime, time)
    if (motion && stance && !cMode && clip !== 'stance') {
      load = motion.x
      // Every clip has an exact contact constraint, even mid-crossfade.
      if (swing > 0 && swing !== 0.5) swing = motion.y
    }
    const a = clamp(swing),
      impact = Math.sin(a * Math.PI),
      bend = catchY < 0 || cMode ? 0 : clamp(1.05 - catchY) * 0.36
    const isBack = foot === 'back'

    // Per-mode dynamic body motion for expressive Cricket 07 player celebrations
    const diveLean = dive > 0 ? dive * 1.18 : 0
    let cJump = 0, cLean = 0, cYaw = 0, cRoll = 0, headPitch = -0.04, headYaw = 0
    if (cMode === 'jump') {
      cJump = Math.abs(Math.sin(cTime * 7.8)) * 0.28
      cLean = -0.08 + Math.sin(cTime * 7.8) * 0.08
      headPitch = -0.18
    } else if (cMode === 'roar') {
      cJump = Math.abs(Math.sin(cTime * 5.2)) * 0.1
      cLean = 0.16 + Math.sin(cTime * 6.5) * 0.07
      headPitch = -0.32
      headYaw = Math.sin(cTime * 3.8) * 0.22
    } else if (cMode === 'airplane') {
      cJump = move ? 0 : Math.abs(Math.sin(cTime * 10)) * 0.08
      cLean = -0.32
      cRoll = Math.sin(cTime * 5.6) * 0.18
      headPitch = -0.22
    } else if (cMode === 'kneeslide') {
      cJump = -0.34
      cLean = 0.18
      headPitch = -0.26
    } else if (cMode === 'highfive') {
      cJump = Math.max(0, Math.sin(cTime * 6.4)) * 0.2
      cLean = -0.1
      headPitch = -0.12
    } else if (cMode === 'clap') {
      cLean = -0.04
      headPitch = -0.06 + Math.sin(cTime * 6) * 0.05
    } else if (cMode === 'batraise' || cMode === 'batraise100') {
      const h = cMode === 'batraise100'
      cJump = h ? Math.max(0, Math.sin(cTime * 5.5)) * 0.12 : 0
      cLean = h ? 0.08 : 0.03
      cYaw = Math.sin(cTime * 1.45) * 0.85
      headPitch = h ? -0.22 : -0.12
      headYaw = Math.sin(cTime * 1.45) * 0.32
    } else if (cMode === 'fistpump') {
      cJump = Math.max(0, Math.sin(cTime * 6.2)) * 0.08
      cLean = 0.06
      cYaw = -0.35 + Math.sin(cTime * 2.4) * 0.25
      headPitch = -0.14
    } else if (cMode === 'walkoff') {
      cLean = -0.26
      headPitch = 0.38
      headYaw = Math.sin(cTime * 3.1) * 0.14
    } else if (cMode === 'disappointed') {
      cLean = -0.1
      headPitch = 0.16
      headYaw = Math.sin(cTime * 5.2) * 0.26
    } else if (cMode === 'coinready') {
      cLean = 0.02
      headPitch = 0.08
    } else if (cMode === 'coinflick' || cMode === 'coinwatch') {
      cLean = 0.04
      headPitch = -0.44
    } else if (cMode === 'coinwin') {
      cLean = 0.04
      headPitch = -0.12
    } else if (cMode === 'coinpoint') {
      cLean = 0
      headPitch = -0.04
    }

    let hip = V(
      stance && !cMode ? (reach - 0.32) * 0.52 * load : 0,
      0.95 -
        crouch +
        (bowl >= 0 ? (pace ? 0.175 : 0.085) * Math.exp(-(((bowl - 0.34) * 6) ** 2)) : 0) +
        run * 0.066 * (stride == null ? Math.sin(cTime * 26) : -Math.cos(2 * stride)) -
        bend -
        dive * 0.58 +
        cJump -
        0.075 * impact,
      0,
    )
    if (padBlock && stance && !cMode) {
      // Bring the hips over the planted leg so the knee tracks the pad.
      hip.x += (reach - 0.08 - hip.x) * padBlock
      hip.z += (strikeZ + 0.41) * padBlock
    }
    let lean = cMode
      ? cLean
      : stance
        ? (isBack ? -0.21 : -0.41) + 0.13 * load - 0.18 * impact
        : move
          ? -0.28
          : ump
            ? 0
            : -0.21 - crouch - bend
    if (dive > 0) lean = -diveLean
    if (bowl >= 0 && !cMode) {
      // 10 distinct authentic bowling actions:
      // higharm, sling, skiddy, express, windmill, roundarm, offspin, legspin, chinaman, dart
      const isSling = bowlStyle === 'sling'
      const isLeg = bowlStyle === 'legspin'
      const isOff = bowlStyle === 'offspin'
      const isSkid = bowlStyle === 'skiddy'
      const isExp = bowlStyle === 'express'
      const isWind = bowlStyle === 'windmill'
      const isRound = bowlStyle === 'roundarm'
      const isChin = bowlStyle === 'chinaman'
      const isDart = bowlStyle === 'dart'
      const arch = isSling ? 0.02 : isExp ? 0.12 : isWind ? 0.1 : isLeg ? 0.09 : isChin ? 0.08 : isOff ? 0.06 : isDart ? 0.02 : isSkid ? 0.04 : isRound ? 0.05 : 0.05
      const followLean = isExp ? 0.36 : isSkid ? 0.34 : isWind ? 0.3 : isSling ? 0.22 : isRound ? 0.26 : isLeg ? 0.24 : isChin ? 0.22 : isDart ? 0.25 : isOff ? 0.16 : pace ? 0.28 : 0.18
      lean = arch * Math.sin(clamp(bowl / 0.57) * Math.PI) - followLean * clamp((bowl - 0.56) * 2.1)
    }
    let yaw = cMode
      ? (bat && cMode !== 'walkoff' ? cYaw : 0)
      : stance
        ? clamp(-1.28 + a * (isBack ? 0.78 : 0.68), -1.65, -0.35)
        : move
          ? 0.28 * step
          : 0
    if (bowl >= 0 && !cMode) {
      // Modest coil per action so bowlers look distinct without ever turning their back
      const coil = bowlStyle === 'sling' ? 0.42
        : bowlStyle === 'legspin' ? 0.36
        : bowlStyle === 'chinaman' ? 0.38
        : bowlStyle === 'roundarm' ? 0.34
        : bowlStyle === 'windmill' ? 0.32
        : bowlStyle === 'express' ? 0.35
        : bowlStyle === 'offspin' ? 0.24
        : bowlStyle === 'skiddy' ? 0.18
        : bowlStyle === 'dart' ? 0.16
        : pace ? 0.3 : 0.2
      const exit = bowlStyle === 'sling' ? 0.28 : bowlStyle === 'legspin' || bowlStyle === 'chinaman' ? 0.24 : 0.16
      yaw = -coil * Math.sin(clamp(bowl / 0.62) * Math.PI) + exit * clamp((bowl - 0.58) * 2.2)
    }

    this.body.position.copy(hip)
    this.body.rotation.set(lean, yaw, dive * 0.28 + cRoll, 'YXZ')
    const local = (x, y, z) => V(x, y, z).applyQuaternion(this.body.quaternion).add(hip)
    this.head.position.copy(local(0, 0.745, -0.037))
    this.head.rotation.set(bowl >= 0 && !cMode ? 0.06 : headPitch, cMode ? headYaw : bowl >= 0 ? -yaw * 0.92 : 0.22 * yaw - angle * 0.3, 0)

    let grip, dir
    if (bat) {
      const pose = strikePose(reach + 0.24 * padBlock, height, strikeZ - 0.11)
      const strike = V(...pose.grip)
      const rest = V(0.375 + load * 0.128, 0.733 + load * (isBack ? 0.42 : 0.32) + 0.012 * Math.sin(time * 3), -0.073),
        finish = V(
          -0.42 + 0.3 * Math.sin(angle),
          type === 1 ? 1.62 : Math.abs(angle) > 1.12 ? 1.16 : 1.34,
          -0.31,
        )
      const low = V(...pose.direction)
      if (cMode === 'batraise' || cMode === 'batraise100') {
        // Iconic Cricket 07 bat-raise salute acknowledging the crowd on both sides
        const wave = Math.sin(cTime * 2.8) * 0.26
        grip = V(0.28 + wave * 0.42, (cMode === 'batraise100' ? 1.64 : 1.54) + Math.abs(Math.sin(cTime * 3.4)) * 0.07, -0.18)
        dir = V(0.22 + wave, 0.96, -0.16).normalize()
      } else if (cMode === 'fistpump') {
        grip = V(0.34, 1.16, -0.22)
        dir = V(0.38, 0.88, -0.22).normalize()
      } else if (cMode === 'walkoff') {
        // Bat tucked downward as the dismissed batter trudges off
        grip = V(0.28, 0.7, -0.12)
        dir = V(0.16, -0.82, 0.54).normalize()
      } else if (move) {
        grip = V(0.36, 0.77, -0.18)
        dir = V(0.1, -0.55, 0.83)
      } else if (a <= 0.5) {
        const f = a * 2
        grip = rest.lerp(strike, f)
        dir = V(
          0.23 + 0.52 * load,
          -0.96 + load * 0.94 + 0.34 * Math.sin(f * Math.PI),
          0.25 + 0.52 * load,
        )
          .lerp(low, f)
          .normalize()
      } else {
        const f = (a - 0.5) * 2
        if (type === 2) {
          grip = strike
          dir = low
        } else {
          grip = strike.lerp(finish, f)
          dir = V(
            -0.55 * f + Math.sin(angle) * Math.sin(f * Math.PI),
            -Math.cos(f * (type === 1 ? 3.25 : 3.13)),
            -0.23 - Math.sin(f * 3.15),
          ).normalize()
        }
      }
      if (!move && !cMode && a > 0.5 && type !== 2 && style) {
        const f = (a - 0.5) * 2
        const baseGrip = grip, baseDir = dir
        if (style === 'scoop') {
          grip = V(0.05, 0.85 + f * 0.45, -0.18 + f * 0.35)
          dir = V(0.08, 0.35 + f * 0.82, 0.72).normalize()
        } else if (style === 'helicopter') {
          const swirl = f * Math.PI * 1.45
          grip = V(-0.18 + Math.cos(swirl) * 0.25, 1.05 + f * 0.45, -0.25)
          dir = V(-Math.sin(swirl), 0.75 * f - 0.2, -Math.cos(swirl) * 0.65).normalize()
        } else if (style === 'reverse') {
          grip = V(-0.32 - f * 0.22, 0.82 + f * 0.2, -0.3)
          dir = V(-0.9 * Math.sin(f * Math.PI), -0.35 + f * 0.6, -0.45).normalize()
        } else if (style === 'uppercut') {
          grip = V(0.32 + f * 0.14, 1.25 + f * 0.32, -0.12 + f * 0.25)
          dir = V(0.65, 0.68, 0.32).normalize()
        }
        // Preserve the contact constraint as the wrists open into the finish.
        const blend = clamp(f / 0.44)
        grip = baseGrip.lerp(grip, blend)
        dir = baseDir.lerp(dir, blend).normalize()
      } else if (!move && !cMode && a > 0.5 && type !== 2 && Math.abs(angle) > 1.12) {
        const f = (a - 0.5) * 2
        dir = V(
          Math.sign(angle) * Math.sin(f * Math.PI),
          -Math.cos(f * (isBack ? 1.85 : 2.15)),
          -0.25 - f * 0.36,
        ).normalize()
      }
      if (!move && !cMode) {
        if (a > 0.5 && type !== 2) dir.lerp(low, clamp(1 - (a-0.5)*9)).normalize()
        grip.y = Math.max(grip.y, 0.012 - 0.739*dir.y)
      }
      this.bat.quaternion.setFromUnitVectors(up, dir.clone().normalize().negate())
      if (motion && !move && !cMode) this.bat.rotateY(motion.z)
      this.bat.position.copy(grip).addScaledVector(dir, 0.125)
    }

    for (let i = 0; i < 2; i++) {
      const s = i * 2 - 1,
        l = this.limbs[i]
      let footPos = V(
        s * (stance ? 0.16 : move ? 0.108 : ump ? 0.154 : cMode === 'roar' ? 0.24 : 0.22),
        0.073 + (cJump > 0 ? cJump * 0.82 : 0) + run * 0.29 * Math.max(0, -s * lift),
        s * (stance ? 0.26 : cMode === 'kneeslide' ? 0.28 : run * step * 0.44),
      )
      if (dive > 0) {
        footPos.set(s * 0.16, 0.11 + dive * 0.22, 0.42 + dive * 0.52)
      } else if (bowl >= 0 && !cMode) {
        const plant = clamp((bowl - 0.33) * 5)
        const follow = clamp((bowl - 0.65) * 2.2)
        footPos.z = footPos.z * (1 - plant) + s * (pace ? 0.38 : 0.3) * plant - (s === 1 ? follow * (pace ? 0.58 : 0.42) : 0)
        footPos.y = 0.073 + (s === 1 ? (pace ? 0.22 : 0.14) * Math.sin(follow * Math.PI) : (pace ? 0.28 : 0.17) * Math.sin(Math.PI * clamp(bowl / 0.49)))
      }
      if (cMode === 'kneeslide') {
        footPos.set(s * 0.2, 0.08, 0.56)
      }
      if (stance && !cMode) footPos.x += (reach - 0.32) * load * (s < 0 ? 0.56 : 0.29)
      if (stance && !cMode && s < 0) {
        footPos.z -= Math.max(plant, impact) * (isBack ? -0.14 : 0.28)
        footPos.x += 0.09 * impact
        if (padBlock) footPos.lerp(V(reach, 0.073, strikeZ + 0.03), padBlock)
      }
      const top = V(hip.x + s * 0.096, hip.y, s * (stance ? 0.081 : 0))
      const knee = top
        .clone()
        .lerp(footPos, 0.5)
        .add(V(s * crouch * 0.24, cMode === 'kneeslide' ? -0.18 : 0, -0.07 - crouch * 0.49 - run * 0.16 - bend * 0.3 - (cMode === 'kneeslide' ? 0.36 : 0)))
      if (padBlock && s < 0 && !cMode) {
        knee.x += (reach - knee.x) * padBlock
        knee.z += (strikeZ + 0.04 - knee.z) * padBlock
      }
      segment(l.thigh, knee, top)
      segment(l.shin, footPos, knee)
      l.foot.position.copy(footPos)
      l.foot.rotation.y = stance && !cMode ? -0.54 : -s * 0.22

      const shoulder = local(s * 0.238, 0.454, 0)
      let hand = shoulder.clone().add(V(s * 0.115, -0.565, -0.12 + run * step * s * 0.54))
      if (ump && signal) {
        if (signal === 'six') hand = shoulder.clone().add(V(s * 0.14, 0.62, -0.04))
        else if (signal === 'wide') hand = shoulder.clone().add(V(s * 0.62, 0.04, -0.04))
        else if (signal === 'noball' && s === 1) hand = shoulder.clone().add(V(0.62, 0.04, -0.04))
        else if (signal === 'out' && s === 1) hand = shoulder.clone().add(V(0.14, 0.66, -0.08))
        else if (signal === 'four' && s === 1) hand = shoulder.clone().add(V(0.28 + 0.36 * Math.sin(time * 9), 0.12, -0.22))
      } else if (cMode === 'roar' && !bat) {
        // Arms flung wide/pumping in triumphant bowler/catcher roar!
        const pump = Math.sin(cTime * 11) * 0.14
        hand = shoulder.clone().add(V(s * (0.42 + pump * 0.4), 0.42 + pump, -0.26))
      } else if (cMode === 'airplane' && !bat) {
        // Iconic Cricket 07 airplane wing run celebration!
        hand = shoulder.clone().add(V(s * 0.68, 0.14 + Math.sin(cTime * 8) * 0.06, 0.12))
      } else if (cMode === 'jump' && !bat) {
        const pump = Math.sin(cTime * 10 + s * 0.9) * 0.16
        hand = shoulder.clone().add(V(s * 0.24, 0.64 + pump, -0.1))
      } else if (cMode === 'highfive' && !bat) {
        // Reaching high & forward to slap hands in the huddle
        hand = s === 1
          ? shoulder.clone().add(V(0.08, 0.56 + Math.sin(cTime * 8.5) * 0.12, -0.44))
          : shoulder.clone().add(V(-0.22, 0.18, -0.2))
      } else if (cMode === 'kneeslide' && !bat) {
        hand = s === 1
          ? shoulder.clone().add(V(0.18, 0.68, -0.08))
          : shoulder.clone().add(V(-0.46, 0.1, 0.06))
      } else if (cMode === 'clap' && !bat) {
        const gap = Math.abs(Math.sin(cTime * 13)) * 0.11
        hand = shoulder.clone().add(V(s * (0.04 + gap), 0.12, -0.34))
      } else if (cMode === 'disappointed' && !bat) {
        // Hands on hips looking down in disbelief after being hit for 6
        hand = shoulder.clone().add(V(s * 0.22, -0.42, -0.04))
      } else if (cMode === 'coinready' && !bat) {
        hand = s === 1
          ? shoulder.clone().add(V(-0.02, -0.08, -0.46))
          : shoulder.clone().add(V(-0.14, -0.46, -0.04))
      } else if (cMode === 'coinflick' && !bat) {
        hand = s === 1
          ? shoulder.clone().add(V(0.02, 0.34, -0.36))
          : shoulder.clone().add(V(-0.14, -0.46, -0.04))
      } else if (cMode === 'coinwatch' && !bat) {
        hand = shoulder.clone().add(V(s * 0.15, -0.42, -0.06))
      } else if (cMode === 'coinwin' && !bat) {
        hand = s === 1
          ? shoulder.clone().add(V(0.16, 0.44 + Math.sin(cTime * 6) * 0.06, -0.22))
          : shoulder.clone().add(V(-0.16, -0.42, -0.06))
      } else if (cMode === 'coinpoint' && !bat) {
        hand = s === 1
          ? shoulder.clone().add(V(0.46, 0.02, -0.28))
          : shoulder.clone().add(V(-0.16, -0.46, -0.04))
      } else if (cMode === 'fistpump' && bat && s === -1) {
        // Batter pumps free fist high after hitting a six or boundary
        const pump = Math.sin(cTime * 9.5) * 0.18
        hand = shoulder.clone().add(V(-0.26, 0.52 + pump, -0.24))
      } else if ((cMode === 'batraise' || cMode === 'batraise100') && bat && s === -1) {
        // Free arm waving high to the stadium on 50 / 100
        hand = shoulder.clone().add(V(-0.34, 0.58 + Math.sin(cTime * 5.2) * 0.14, -0.16))
      } else if (cMode === 'walkoff' && bat && s === -1) {
        hand = shoulder.clone().add(V(-0.1, -0.5, -0.08))
      } else if (dive > 0) {
        hand = shoulder.clone().add(V(s * 0.16, 0.06, -0.68))
      } else if (keep && catchY < 0) {
        hand = V(s * 0.095, 0.137, -0.56)
      } else if (bat) {
        hand = grip.clone().addScaledVector(dir, s * 0.068)
      } else if (throwAge >= 0 && throwAge < 0.64) {
        // Gather, release at the same instant as the simulated throw, then follow through.
        const gather = clamp(throwAge / 0.2)
        const release = clamp((throwAge - 0.2) / 0.12)
        const follow = clamp((throwAge - 0.32) / 0.32)
        hand = V(s * 0.07, 0.26, -0.36)
          .lerp(s > 0 ? V(0.42, 1.75, 0.32) : V(-0.24, 1.31, -0.5), gather)
          .lerp(s > 0 ? V(0.19, 1.42, -0.61) : V(-0.3, 0.98, 0.09), release)
          .lerp(V(s * 0.28, 0.78, -0.14), follow)
      } else if (catchY >= 0) {
        hand = V(s * 0.067, clamp(catchY, 0.18, 2.02), -0.36)
      } else if (bowl >= 0) {
        const isSling = bowlStyle === 'sling'
        const isLeg = bowlStyle === 'legspin'
        const isOff = bowlStyle === 'offspin'
        const isSkid = bowlStyle === 'skiddy'
        const isExp = bowlStyle === 'express'
        const isWind = bowlStyle === 'windmill'
        const isRound = bowlStyle === 'roundarm'
        const isChin = bowlStyle === 'chinaman'
        const isDart = bowlStyle === 'dart'
        const rate = isSling ? 5.9 : isWind ? 6.6 : isExp ? 5.5 : isSkid ? 5.6 : isRound ? 5.1 : isDart ? 4.9 : isLeg ? 4.4 : isChin ? 4.6 : isOff ? 4.1 : pace ? 5.2 : 4.3
        const phase = (bowl - 0.57) * rate + (s === 1 ? 0 : Math.PI - 0.35)
        const armX = s === 1
          ? (isSling ? 0.52 : isRound ? 0.36 : isChin ? 0.3 : isLeg ? 0.26 : isOff ? 0.18 : isExp ? 0.14 : 0.16)
          : (s * (isSling ? 0.24 : isRound ? 0.22 : 0.16))
        const armY = s === 1
          ? (isSling ? 0.42 : isRound ? 0.62 : isExp ? 0.84 : isWind ? 0.82 : isLeg ? 0.78 : isChin ? 0.76 : isDart ? 0.66 : isOff ? 0.72 : 0.76)
          : (isLeg || isChin ? 0.58 : isExp ? 0.56 : 0.5)
        const armZ = s === 1 ? (isSling ? 0.82 : isExp ? 0.8 : isSkid ? 0.7 : isDart ? 0.68 : 0.74) : 0.36
        hand = shoulder.clone().add(V(armX, armY * Math.cos(phase), -armZ * Math.sin(phase)))
      }

      let elbow = hand.clone().lerp(shoulder, 0.49)
      if (bowl >= 0 && !cMode && s < 0) elbow.add(V(-0.12, 0.03, 0.15))
      if (move && !bat && bowl < 0 && catchY < 0 && dive <= 0 && !cMode) {
        const drive = step * s * run
        hand = shoulder.clone().add(V(s * 0.02, -0.28 + 0.31 * drive, -0.22 - 0.4 * drive))
        elbow = shoulder.clone().add(V(s * 0.056, -0.26, 0.09 - 0.2 * drive))
      }
      if (cMode === 'disappointed' && !bat) elbow.add(V(s * 0.18, 0.04, 0.04))
      if (bowl < 0 && !move && !signal && !cMode && dive <= 0)
        elbow.add(V(s * (bat ? 0.149 : 0.08), -0.062, 0.122 + run * 0.093))
      segment(l.sleeve, elbow, shoulder)
      segment(l.arm, hand, elbow)
      l.hand.position.copy(hand)
    }
    this.rig?.sync()
  }
}
