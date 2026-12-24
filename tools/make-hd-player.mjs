// Powerplay HD — original, code-authored skinned humanoid (full body, ~48 bones,
// LOD0/LOD1/LOD2) with keyframed animation clips. No third-party models or motion.
//
//   node tools/make-hd-player.mjs
//
// Writes src/assets/hd/player-lod{0,1,2}.glb. Units: metres, Y up, facing +Z.
// Right side of the character is +X. Bind pose: T-pose, arms along X, legs down.
import * as T from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { mkdirSync, writeFileSync } from 'node:fs'

globalThis.FileReader = class {
  readAsArrayBuffer(blob) {
    blob.arrayBuffer().then((data) => {
      this.result = data
      this.onloadend()
    })
  }
}
mkdirSync('src/assets/hd', { recursive: true })

// ---------------------------------------------------------------------------
// Skeleton (world rest positions; parent-relative offsets computed below)
// ---------------------------------------------------------------------------
const D = (x, y, z) => new T.Vector3(x, y, z)
const boneDefs = [] // { name, parent, pos }
const B = (name, parent, x, y, z) => boneDefs.push({ name, parent, pos: D(x, y, z) })

B('root', null, 0, 0, 0)
B('hips', 'root', 0, 0.98, 0)
B('spine', 'hips', 0, 1.06, 0)
B('spine1', 'spine', 0, 1.17, 0)
B('spine2', 'spine1', 0, 1.30, 0)
B('spine3', 'spine2', 0, 1.43, 0)
B('neck', 'spine3', 0, 1.52, 0)
B('head', 'neck', 0, 1.62, 0)
for (const [s, sx] of [['L', -1], ['R', 1]]) {
  B('clavicle' + s, 'spine3', 0.04 * sx, 1.45, 0)
  B('upperArm' + s, 'clavicle' + s, 0.17 * sx, 1.45, 0)
  B('foreArm' + s, 'upperArm' + s, 0.47 * sx, 1.45, 0)
  B('hand' + s, 'foreArm' + s, 0.74 * sx, 1.45, 0)
  // Fingers: thumb, index, middle, pinky (two joints each) — 8 bones per hand
  const fx = 0.86 * sx
  B('thumb1' + s, 'hand' + s, fx - 0.04 * sx, 1.43, 0.04)
  B('thumb2' + s, 'thumb1' + s, fx, 1.41, 0.07)
  B('index1' + s, 'hand' + s, fx, 1.45, 0.032)
  B('index2' + s, 'index1' + s, fx + 0.06 * sx, 1.45, 0.032)
  B('middle1' + s, 'hand' + s, fx, 1.45, 0.010)
  B('middle2' + s, 'middle1' + s, fx + 0.065 * sx, 1.45, 0.010)
  B('pinky1' + s, 'hand' + s, fx, 1.45, -0.026)
  B('pinky2' + s, 'pinky1' + s, fx + 0.05 * sx, 1.45, -0.026)
  B('thigh' + s, 'hips', 0.095 * sx, 0.96, 0)
  B('shin' + s, 'thigh' + s, 0.095 * sx, 0.52, 0)
  B('foot' + s, 'shin' + s, 0.095 * sx, 0.09, 0)
  B('toe' + s, 'foot' + s, 0.095 * sx, 0.03, 0.12)
  B('pad' + s, 'shin' + s, 0.095 * sx, 0.56, 0.02)
  B('glove' + s, 'hand' + s, 0.74 * sx, 1.45, 0)
  B('shoulder' + s, 'clavicle' + s, 0.165 * sx, 1.47, 0)
}
B('helmet', 'head', 0, 1.66, 0)
B('bat', 'handR', 0.74, 1.42, 0.06)
// bat bone points down from the hands in the bind pose
const boneWorld = Object.fromEntries(boneDefs.map((b) => [b.name, b.pos]))
const boneIndex = Object.fromEntries(boneDefs.map((b, i) => [b.name, i]))

// Segment definitions for automatic skinning (head->tail in world space)
const segments = []
const SEG = (name, to) => segments.push([name, boneWorld[name], to])
SEG('root', D(0, 0.98, 0))
SEG('hips', D(0, 1.06, 0))
SEG('spine', D(0, 1.17, 0))
SEG('spine1', D(0, 1.30, 0))
SEG('spine2', D(0, 1.43, 0))
SEG('spine3', D(0, 1.52, 0))
SEG('neck', D(0, 1.62, 0))
SEG('head', D(0, 1.72, 0))
for (const [s, sx] of [['L', -1], ['R', 1]]) {
  SEG('clavicle' + s, D(0.17 * sx, 1.45, 0))
  SEG('upperArm' + s, D(0.47 * sx, 1.45, 0))
  SEG('foreArm' + s, D(0.74 * sx, 1.45, 0))
  SEG('hand' + s, D(0.86 * sx, 1.45, 0))
  SEG('thigh' + s, D(0.095 * sx, 0.52, 0))
  SEG('shin' + s, D(0.095 * sx, 0.09, 0))
  SEG('foot' + s, D(0.095 * sx, 0.03, 0.12))
  SEG('toe' + s, D(0.095 * sx, 0.02, 0.24))
}
const segNames = segments.map((s) => s[0])

// ---------------------------------------------------------------------------
// Geometry builder: every part is a list of rings (centre, rx, rz, axis)
// ---------------------------------------------------------------------------
// Material slots: 0 skin, 1 cloth (vertex-tinted), 2 leather, 3 willow, 4 metal/helmet
function makeBuilder(detail) {
  const pos = [], skinIdx = [], skinW = [], idx = [], parts = [] // parts: { triStart, triCount, mat }
  const sidesFor = (base) => Math.max(6, Math.round(base * detail))

  function weightAt(p, forced) {
    if (forced) {
      return [boneIndex[forced] ?? 0, 0, 0, 0]
    }
    const best = []
    for (let k = 0; k < segments.length; k++) {
      const a = segments[k][1], b = segments[k][2]
      const ab = b.clone().sub(a)
      const t = T.MathUtils.clamp(p.clone().sub(a).dot(ab) / Math.max(1e-6, ab.lengthSq()), 0, 1)
      const c = a.clone().addScaledVector(ab, t)
      best.push([k, p.distanceTo(c)])
    }
    best.sort((x, y) => x[1] - y[1])
    const use = best.slice(0, 2)
    const w = use.map(([, d]) => 1 / Math.pow(Math.max(d, 0.012), 3.2))
    const sum = w[0] + w[1]
    return [boneIndex[segNames[use[0][0]]] ?? 0, boneIndex[segNames[use[1][0]]] ?? 0, w[0] / sum, w[1] / sum]
  }

  // Rings in the XZ plane for vertical parts (axis 'y'), or YZ for arms ('x').
  function limb(inputRings, axis, sides, mat, slot, forced, caps = true) {
    const sub = detail > 0.8 ? 6 : detail > 0.45 ? 2 : 1
    const rings = []
    for (let i = 0; i < inputRings.length - 1; i++) {
      const a = inputRings[i], b = inputRings[i + 1]
      for (let k = 0; k < sub; k++) {
        const t = k / sub
        rings.push(a.map((v, j) => v + (b[j] - v) * t))
      }
    }
    rings.push(inputRings[inputRings.length - 1])
    const base = pos.length / 3
    for (const r of rings) {
      const [cx, cy, cz, ra, rb] = r
      for (let k = 0; k < sides; k++) {
        const a = (k / sides) * 2 * Math.PI
        const p =
          axis === 'y'
            ? D(cx + Math.cos(a) * ra, cy, cz + Math.sin(a) * rb)
            : D(cx, cy + Math.cos(a) * ra, cz + Math.sin(a) * rb)
        pos.push(p.x, p.y, p.z)
        const w = weightAt(p, forced)
        skinIdx.push(w[0], w[1], 0, 0)
        skinW.push(w[2], w[3], 0, 0)
      }
    }
    const triStart = idx.length / 3
    for (let i = 1; i < rings.length; i++) {
      const a0 = base + (i - 1) * sides, b0 = base + i * sides
      for (let k = 0; k < sides; k++) {
        const a = a0 + k, b = a0 + ((k + 1) % sides)
        const c = b0 + k, d = b0 + ((k + 1) % sides)
        idx.push(a, c, b, b, c, d)
      }
    }
    parts.push({ triStart, triCount: idx.length / 3 - triStart, mat })
  }

  function ellipsoid(cx, cy, cz, rx, ry, rz, seg, rings, mat, slot, forced) {
    const base = pos.length / 3
    for (let j = 0; j <= rings; j++) {
      const phi = (j / rings) * Math.PI
      for (let i = 0; i < seg; i++) {
        const th = (i / seg) * 2 * Math.PI
        const p = D(cx + Math.sin(phi) * Math.cos(th) * rx, cy + Math.cos(phi) * ry, cz + Math.sin(phi) * Math.sin(th) * rz)
        pos.push(p.x, p.y, p.z)
        const w = weightAt(p, forced)
        skinIdx.push(w[0], w[1], 0, 0)
        skinW.push(w[2], w[3], 0, 0)
      }
    }
    const triStart = idx.length / 3
    for (let j = 1; j <= rings; j++) {
      for (let i = 0; i < seg; i++) {
        const a = base + (j - 1) * seg + i, b = base + (j - 1) * seg + ((i + 1) % seg)
        const c = base + j * seg + i, d = base + j * seg + ((i + 1) % seg)
        idx.push(a, c, b, b, c, d)
      }
    }
    parts.push({ triStart, triCount: idx.length / 3 - triStart, mat })
  }

  function box(cx, cy, cz, w, h, d, mat, slot, forced) {
    const hx = w / 2, hy = h / 2, hz = d / 2
    const pts = []
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) pts.push(D(cx + sx * hx, cy + sy * hy, cz + sz * hz))
    const base = pos.length / 3
    for (const p of pts) {
      pos.push(p.x, p.y, p.z)
      const wgt = weightAt(p, forced)
      skinIdx.push(wgt[0], wgt[1], 0, 0)
      skinW.push(wgt[2], wgt[3], 0, 0)
    }
    const triStart = idx.length / 3
    const faces = [[0, 1, 3, 2], [4, 6, 7, 5], [0, 4, 5, 1], [2, 3, 7, 6], [0, 2, 6, 4], [1, 5, 7, 3]]
    for (const f of faces) {
      idx.push(base + f[0], base + f[1], base + f[2], base + f[0], base + f[2], base + f[3])
    }
    parts.push({ triStart, triCount: 12, mat })
  }

  return { pos, skinIdx, skinW, idx, parts, limb, ellipsoid, box, sidesFor }
}

// ---------------------------------------------------------------------------
// Humanoid body parts
// ---------------------------------------------------------------------------
function buildHumanoid(detail) {
  const b = makeBuilder(detail)
  const s = (n) => b.sidesFor(n)

  // Torso: trousers → shirt → neckline (24 → 8 sides by LOD)
  b.limb(
    [
      [0, 0.92, 0, 0.150, 0.112],
      [0, 0.99, 0, 0.162, 0.118],
      [0, 1.06, 0, 0.152, 0.108],
      [0, 1.12, 0, 0.160, 0.112],
      [0, 1.16, 0, 0.164, 0.113],
    ],
    'y', s(40), 2, 0, null, false,
  )
  b.limb(
    [
      [0, 1.16, 0, 0.164, 0.113],
      [0, 1.22, 0, 0.176, 0.120],
      [0, 1.33, 0, 0.196, 0.128],
      [0, 1.42, 0, 0.208, 0.128],
      [0, 1.47, 0, 0.184, 0.116],
      [0, 1.51, 0, 0.112, 0.088],
    ],
    'y', s(40), 1, 0, null, false,
  )
  // Neck + head
  b.limb([[0, 1.50, 0, 0.058, 0.056], [0, 1.60, 0, 0.052, 0.052]], 'y', s(16), 0, 0, 'neck', false)
  b.ellipsoid(0, 1.68, 0.005, 0.086, 0.112, 0.100, s(26), Math.max(8, Math.round(16 * detail)), 0, 0, 'head')
  // Nose
  b.ellipsoid(0, 1.67, 0.098, 0.018, 0.026, 0.022, 8, 5, 0, 0, 'head')

  // Helmet shell (leather slot 2, tinted navy at runtime) + grille
  b.ellipsoid(0, 1.705, -0.004, 0.104, 0.108, 0.112, s(20), Math.max(8, Math.round(12 * detail)), 4, 0, 'helmet')
  if (detail > 0.4) {
    for (const zz of [0.085, 0.10]) b.box(0, 1.648, zz, 0.15, 0.012, 0.010, 4, 0, 'helmet')
    for (const xx of [-0.05, 0, 0.05]) b.box(xx, 1.648, 0.092, 0.010, 0.09, 0.010, 4, 0, 'helmet')
  }

  for (const [sIdx, sx] of [['L', -1], ['R', 1]]) {
    // Sleeve + arm (horizontal along X)
    const armRings = []
    const armPts = [
      [0.155, 0.062, 0.062, 1],
      [0.20, 0.060, 0.060, 1],
      [0.26, 0.056, 0.056, 1],
      [0.30, 0.050, 0.050, 0],
      [0.36, 0.046, 0.046, 0],
      [0.47, 0.040, 0.041, 0],
      [0.56, 0.037, 0.038, 0],
      [0.66, 0.032, 0.033, 0],
      [0.74, 0.028, 0.028, 0],
    ]
    // cloth sleeve
    for (const [x, ry, rz, slot] of armPts.filter((p) => p[3] === 1))
      armRings.push([x * sx, 1.45, 0, ry, rz])
    b.limb(armRings, 'x', s(24), 1, 0, null, false)
    // skin forearm/hand
    b.limb(
      armPts.filter((p) => p[3] === 0).map(([x, ry, rz]) => [x * sx, 1.45, 0, ry, rz]),
      'x', s(24), 0, 0, null, false,
    )
    // Glove/batting hand (leather)
    b.limb([[0.74 * sx, 1.45, 0, 0.034, 0.036], [0.80 * sx, 1.45, 0, 0.040, 0.040], [0.86 * sx, 1.45, 0, 0.030, 0.034]], 'x', s(14), 5, 0, 'glove' + sIdx, false)
    // Fingers on LOD0 only
    if (detail > 0.55) {
      for (const [name, z, len] of [['index', 0.030, 0.07], ['middle', 0.008, 0.075], ['pinky', -0.026, 0.055]]) {
        b.limb(
          [[0.86 * sx, 1.45, z, 0.011, 0.011], [(0.86 + len * 0.55) * sx, 1.44, z, 0.010, 0.010], [(0.86 + len) * sx, 1.42, z, 0.007, 0.007]],
          'x', 6, 0, 0, null, false,
        )
      }
      // thumb
      b.limb([[0.78 * sx, 1.45, 0.04, 0.012, 0.012], [0.845 * sx, 1.42, 0.06, 0.011, 0.011], [0.87 * sx, 1.40, 0.07, 0.007, 0.007]], 'x', 6, 0, 0, null, false)
    }

    // Leg: trouser thigh + shin
    b.limb(
      [
        [0.095 * sx, 0.95, 0, 0.090, 0.100],
        [0.095 * sx, 0.86, 0, 0.088, 0.096],
        [0.095 * sx, 0.72, 0, 0.078, 0.086],
        [0.095 * sx, 0.58, 0, 0.068, 0.074],
        [0.095 * sx, 0.52, 0, 0.064, 0.068],
        [0.095 * sx, 0.42, 0, 0.062, 0.066],
        [0.095 * sx, 0.24, 0, 0.054, 0.058],
        [0.095 * sx, 0.10, 0, 0.046, 0.050],
      ],
      'y', s(24), 2, 0, null, false,
    )
    // Batting pad (leather) — cream at runtime
    b.limb(
      [
        [0.095 * sx, 0.58, 0.028, 0.076, 0.070],
        [0.095 * sx, 0.50, 0.034, 0.082, 0.076],
        [0.095 * sx, 0.36, 0.030, 0.078, 0.070],
        [0.095 * sx, 0.22, 0.026, 0.070, 0.064],
        [0.095 * sx, 0.12, 0.022, 0.062, 0.058],
      ],
      'y', s(20), 3, 0, null, false,
    )
    // Boot
    b.limb([[0.095 * sx, 0.10, 0.00, 0.050, 0.055], [0.095 * sx, 0.055, 0.03, 0.052, 0.075], [0.095 * sx, 0.035, 0.09, 0.050, 0.085], [0.095 * sx, 0.025, 0.17, 0.044, 0.060]], 'y', s(12), 6, 0, null, false)
  }

  // Bat (willow) hanging from the right hand in the bind pose, weighted to the bat bone
  const bx = 0.74, by = 1.42, bz = 0.06
  b.limb([[bx, by + 0.02, bz, 0.016, 0.016], [bx, by - 0.22, bz, 0.018, 0.018]], 'y', 10, 7, 0, 'bat', false) // handle
  b.box(bx, by - 0.52, bz, 0.036, 0.60, 0.108, 7, 0, 'bat') // blade (flat face toward Z)
  return b
}

// ---------------------------------------------------------------------------
// Three.js assembly
// ---------------------------------------------------------------------------
const materials = [
  new T.MeshStandardMaterial({ color: 0xc98e68, roughness: 0.62, metalness: 0 }), // 0 skin
  new T.MeshStandardMaterial({ color: 0x2156a8, roughness: 0.84, metalness: 0 }), // 1 shirt
  new T.MeshStandardMaterial({ color: 0x1b3f7a, roughness: 0.86, metalness: 0 }), // 2 trousers
  new T.MeshStandardMaterial({ color: 0xe9e1cc, roughness: 0.55, metalness: 0 }), // 3 pads (leather)
  new T.MeshStandardMaterial({ color: 0x132644, roughness: 0.42, metalness: 0.15 }), // 4 helmet shell / grille
  new T.MeshStandardMaterial({ color: 0xe6dfcf, roughness: 0.6, metalness: 0 }), // 5 gloves
  new T.MeshStandardMaterial({ color: 0x16181d, roughness: 0.7, metalness: 0 }), // 6 boots
  new T.MeshStandardMaterial({ color: 0xd9b472, roughness: 0.46, metalness: 0 }), // 7 willow
]
;['skin', 'shirt', 'trousers', 'pads', 'helmet', 'gloves', 'boots', 'willow'].forEach((n, i) => (materials[i].name = n))

function buildMesh(detail, name) {
  const b = buildHumanoid(detail)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(b.pos, 3))
  geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(b.skinIdx, 4))
  geo.setAttribute('skinWeight', new T.Float32BufferAttribute(b.skinW, 4))
  geo.computeVertexNormals()
  // Sort triangles into material buckets so each group is a contiguous index range.
  const buckets = [[], [], [], [], [], [], [], []]
  for (const part of b.parts) {
    for (let t = part.triStart; t < part.triStart + part.triCount; t++) {
      buckets[part.mat].push(b.idx[t * 3], b.idx[t * 3 + 1], b.idx[t * 3 + 2])
    }
  }
  const index = []
  for (let mi = 0; mi < buckets.length; mi++) {
    if (!buckets[mi].length) continue
    const start = index.length
    for (const v of buckets[mi]) index.push(v)
    geo.addGroup(start, buckets[mi].length, mi)
  }
  geo.setIndex(index)

  const bones = boneDefs.map((d) => Object.assign(new T.Bone(), { name: d.name }))
  const map = Object.fromEntries(bones.map((bn) => [bn.name, bn]))
  for (const d of boneDefs) {
    if (d.parent) {
      map[d.parent].add(map[d.name])
      const p = boneWorld[d.parent]
      map[d.name].position.set(d.pos.x - p.x, d.pos.y - p.y, d.pos.z - p.z)
    } else map[d.name].position.copy(d.pos)
  }
  const usedMats = materials.map((m) => m.clone())
  const mesh = new T.SkinnedMesh(geo, usedMats)
  mesh.name = name
  const rootBone = map.root
  mesh.add(rootBone)
  mesh.bind(new T.Skeleton(bones))
  return { mesh, bones: map }
}

async function exportGLB(name, scene, animations) {
  const data = await new GLTFExporter().parseAsync(scene, { binary: true, animations })
  writeFileSync('src/assets/hd/' + name + '.glb', Buffer.from(data))
  return data.byteLength
}

// ---------------------------------------------------------------------------
// Animation clips (world-axis Euler degrees per bone, because bind rotations are identity)
// ---------------------------------------------------------------------------
const deg = (d) => (d * Math.PI) / 180
function quatTrack(name, times, eulers) {
  const values = []
  for (const e of eulers) {
    const q = new T.Quaternion().setFromEuler(new T.Euler(deg(e[0]), deg(e[1]), deg(e[2]), 'XYZ'))
    values.push(q.x, q.y, q.z, q.w)
  }
  return new T.QuaternionKeyframeTrack(name + '.quaternion', times, values)
}
// A clip helper: pose frames as { bone: [x,y,z] } at given times (seconds)
function makeClip(name, times, poses) {
  const bones = new Set()
  for (const p of poses) for (const k of Object.keys(p)) bones.add(k)
  const tracks = []
  for (const bn of bones) {
    const eulers = times.map((_, i) => poses[i][bn] || [0, 0, 0])
    tracks.push(quatTrack(bn, times, eulers))
  }
  return new T.AnimationClip(name, times[times.length - 1], tracks)
}

// Run-up loop (0.72 s, two strides). Legs swing about X, arms counter-swing.
function runUp() {
  const T0 = 0.72, N = 8
  const times = [], poses = []
  for (let i = 0; i <= N; i++) {
    const t = (i / N) * T0
    const ph = (t / T0) * 2 * Math.PI
    times.push(t)
    poses.push({
      spine: [8 + 2 * Math.sin(ph * 2), 0, 0],
      spine2: [6, -6 * Math.sin(ph), 0],
      hips: [4, 6 * Math.sin(ph), 0],
      thighL: [-36 * Math.cos(ph) - 6, 0, 0],
      thighR: [36 * Math.cos(ph) - 6, 0, 0],
      shinL: [Math.max(0, 48 * Math.sin(ph)) + 8, 0, 0],
      shinR: [Math.max(0, -48 * Math.sin(ph)) + 8, 0, 0],
      footL: [-10 * Math.cos(ph), 0, 0],
      footR: [10 * Math.cos(ph), 0, 0],
      upperArmL: [20 * Math.cos(ph) - 12, 0, -14],
      upperArmR: [-20 * Math.cos(ph) - 12, 0, 14],
      foreArmL: [0, 0, -62],
      foreArmR: [0, 0, 62],
      head: [-4, 0, 0],
    })
  }
  return makeClip('RunUp', times, poses)
}

function gather() {
  return makeClip(
    'Gather',
    [0, 0.2, 0.4],
    [
      { spine: [10, 0, 0], thighL: [-25, 0, 0], thighR: [20, 0, 0], shinL: [20, 0, 0], shinR: [30, 0, 0], upperArmL: [-20, 0, -70], upperArmR: [20, 0, 70], foreArmL: [0, 0, -60], foreArmR: [0, 0, 60] },
      { spine: [16, -10, 0], thighL: [-45, 0, 0], thighR: [28, 0, 0], shinL: [35, 0, 0], shinR: [55, 0, 0], upperArmL: [-60, 20, -70], upperArmR: [-30, -10, 70], foreArmL: [0, 0, -40], foreArmR: [0, 0, 40] },
      { spine: [20, 14, 0], spine2: [10, 12, 0], thighL: [-10, 0, 0], thighR: [-55, 0, 0], shinL: [15, 0, 0], shinR: [70, 0, 0], upperArmL: [-95, 10, -80], upperArmR: [20, 0, 60], foreArmL: [0, 0, -25], foreArmR: [0, 0, 55] },
    ],
  )
}

function deliveryStride() {
  return makeClip(
    'Delivery',
    [0, 0.16, 0.3, 0.5],
    [
      { spine: [14, 30, 0], spine2: [8, 18, 0], thighL: [-40, 0, 0], thighR: [25, 0, 0], shinL: [55, 0, 0], shinR: [10, 0, 0], upperArmL: [40, 0, -85], upperArmR: [-20, 0, 75], foreArmL: [0, 0, -20], foreArmR: [0, 0, 30] },
      { spine: [18, 34, 0], spine2: [12, 20, 0], thighL: [-50, 0, 0], thighR: [12, 0, 0], shinL: [35, 0, 0], shinR: [30, 0, 0], upperArmL: [100, -15, -110], upperArmR: [15, 0, 60], foreArmL: [0, 0, -8], foreArmR: [0, 0, 25], head: [4, -10, 0] },
      { spine: [22, 34, 0], spine2: [14, 20, 0], thighL: [-55, 0, 0], thighR: [10, 0, 0], shinL: [22, 0, 0], shinR: [34, 0, 0], upperArmL: [130, -20, -125], upperArmR: [30, 0, 55], foreArmL: [0, 0, -6], foreArmR: [0, 0, 20], head: [8, -10, 0] },
      { spine: [26, 22, 0], spine2: [18, 12, 0], thighL: [-55, 0, 0], thighR: [8, 0, 0], shinL: [18, 0, 0], shinR: [40, 0, 0], upperArmL: [150, -25, -135], upperArmR: [55, 0, 40], foreArmL: [0, 0, -10], foreArmR: [0, 0, 30], head: [10, -6, 0] },
    ],
  )
}

function followThrough() {
  return makeClip(
    'FollowThrough',
    [0, 0.3, 0.7, 0.95],
    [
      { spine: [18, 12, 0], spine2: [12, 8, 0], thighL: [-25, 0, 0], thighR: [25, 0, 0], shinL: [40, 0, 0], shinR: [12, 0, 0], upperArmL: [70, 0, -100], upperArmR: [20, 0, 50], foreArmL: [0, 0, -40], foreArmR: [0, 0, 60] },
      { spine: [8, 4, 0], spine2: [5, 2, 0], thighL: [-10, 0, 0], thighR: [15, 0, 0], shinL: [30, 0, 0], shinR: [10, 0, 0], upperArmL: [25, 0, -70], upperArmR: [10, 0, 30], foreArmL: [0, 0, -50], foreArmR: [0, 0, 40] },
      { spine: [4, 0, 0], thighL: [-4, 0, 0], thighR: [6, 0, 0], shinL: [14, 0, 0], shinR: [6, 0, 0], upperArmL: [10, 0, -40], upperArmR: [5, 0, 14], foreArmL: [0, 0, -45], foreArmR: [0, 0, 25] },
      { spine: [2, 0, 0], thighL: [0, 0, 0], thighR: [0, 0, 0], shinL: [4, 0, 0], shinR: [4, 0, 0], upperArmL: [0, 0, -20], upperArmR: [0, 0, 12], foreArmL: [0, 0, -45], foreArmR: [0, 0, 22] },
    ],
  )
}

// Batting stance with trigger movement (loop, 1.2 s)
function stance() {
  return makeClip(
    'Stance',
    [0, 0.3, 0.6, 0.9, 1.2],
    [
      { spine: [12, 6, 0], spine2: [8, -4, 0], thighL: [-18, 0, 4], thighR: [-16, 0, -4], shinL: [22, 0, 0], shinR: [20, 0, 0], head: [-6, 4, 0], footL: [10, 0, 0], footR: [8, 0, 0] },
      { spine: [14, 6, 0], spine2: [9, -5, 0], thighL: [-22, 0, 4], thighR: [-20, 0, -4], shinL: [26, 0, 0], shinR: [24, 0, 0], head: [-6, 4, 0], footL: [12, 0, 0], footR: [10, 0, 0] },
      { spine: [15, 8, 0], spine2: [10, -6, 0], thighL: [-26, 0, 4], thighR: [-24, 0, -4], shinL: [30, 0, 0], shinR: [28, 0, 0], head: [-5, 4, 0], footL: [14, 0, 0], footR: [12, 0, 0] },
      { spine: [14, 7, 0], spine2: [9, -5, 0], thighL: [-22, 0, 4], thighR: [-20, 0, -4], shinL: [26, 0, 0], shinR: [24, 0, 0], head: [-6, 4, 0], footL: [12, 0, 0], footR: [10, 0, 0] },
      { spine: [12, 6, 0], spine2: [8, -4, 0], thighL: [-18, 0, 4], thighR: [-16, 0, -4], shinL: [22, 0, 0], shinR: [20, 0, 0], head: [-6, 4, 0], footL: [10, 0, 0], footR: [8, 0, 0] },
    ],
  )
}

// Front-foot drive: backlift (0–0.26), stride + swing (0.26–0.5), contact ~0.5, follow-through (0.5–0.9)
function frontFootDrive() {
  return makeClip(
    'FrontDrive',
    [0, 0.14, 0.28, 0.42, 0.52, 0.66, 0.9],
    [
      { spine: [14, 8, 0], spine2: [10, -6, 0], thighL: [-24, 0, 4], thighR: [-22, 0, -4], shinL: [28, 0, 0], shinR: [26, 0, 0], head: [-6, 4, 0], upperArmL: [10, 0, -28], upperArmR: [10, 0, 28], foreArmL: [0, 0, -45], foreArmR: [0, 0, 45] },
      { spine: [10, 14, 0], spine2: [8, -10, 0], thighL: [-20, 0, 4], thighR: [-18, 0, -4], shinL: [24, 0, 0], shinR: [22, 0, 0], head: [-4, 8, 0], upperArmL: [30, 0, -55], upperArmR: [45, 0, 60], foreArmL: [0, 0, -70], foreArmR: [0, 0, 80] },
      { spine: [8, 16, 0], spine2: [8, -12, 0], thighL: [-34, 0, 4], thighR: [-10, 0, -4], shinL: [42, 0, 0], shinR: [22, 0, 0], head: [-2, 8, 0], upperArmL: [42, 0, -70], upperArmR: [60, 0, 74], foreArmL: [0, 0, -80], foreArmR: [0, 0, 96] },
      { spine: [6, 20, 0], spine2: [6, -14, 0], thighL: [-40, 0, 4], thighR: [-4, 0, -4], shinL: [46, 0, 0], shinR: [20, 0, 0], head: [0, 10, 0], upperArmL: [40, 0, -64], upperArmR: [72, 0, 66], foreArmL: [0, 0, -70], foreArmR: [0, 0, 80] },
      { spine: [4, 22, 0], spine2: [4, -16, 0], thighL: [-44, 0, 4], thighR: [0, 0, -4], shinL: [48, 0, 0], shinR: [18, 0, 0], head: [0, 10, 0], upperArmL: [30, 0, -50], upperArmR: [56, 0, 40], foreArmL: [0, 0, -52], foreArmR: [0, 0, 56] },
      { spine: [2, 26, 0], spine2: [2, -18, 0], thighL: [-46, 0, 4], thighR: [4, 0, -4], shinL: [50, 0, 0], shinR: [16, 0, 0], head: [0, 8, 0], upperArmL: [14, 0, -40], upperArmR: [40, 0, 24], foreArmL: [0, 0, -44], foreArmR: [0, 0, 45] },
      { spine: [4, 18, 0], spine2: [4, -12, 0], thighL: [-34, 0, 4], thighR: [4, 0, -4], shinL: [40, 0, 0], shinR: [14, 0, 0], head: [-2, 6, 0], upperArmL: [6, 0, -28], upperArmR: [24, 0, 18], foreArmL: [0, 0, -40], foreArmR: [0, 0, 36] },
    ],
  )
}

function backFootPull() {
  return makeClip(
    'BackPull',
    [0, 0.12, 0.26, 0.4, 0.52, 0.72, 0.9],
    [
      { spine: [12, 8, 0], spine2: [8, -6, 0], thighL: [-22, 0, 4], thighR: [-20, 0, -4], shinL: [26, 0, 0], shinR: [24, 0, 0], head: [-5, 4, 0] },
      { spine: [14, 4, 0], spine2: [10, -2, 0], thighL: [-14, 0, 4], thighR: [-30, 0, -4], shinL: [20, 0, 0], shinR: [46, 0, 0], head: [-6, 2, 0], upperArmL: [20, 0, -40], upperArmR: [40, 0, 52], foreArmL: [0, 0, -60], foreArmR: [0, 0, 70] },
      { spine: [6, -12, 0], spine2: [6, 6, 0], thighL: [-8, 0, 4], thighR: [-34, 0, -4], shinL: [18, 0, 0], shinR: [52, 0, 0], head: [-2, -6, 0], upperArmL: [50, 0, -60], upperArmR: [70, 0, 60], foreArmL: [0, 0, -70], foreArmR: [0, 0, 84] },
      { spine: [2, -28, 0], spine2: [2, 12, 0], thighL: [-6, 0, 4], thighR: [-36, 0, -4], shinL: [16, 0, 0], shinR: [54, 0, 0], head: [0, -10, 0], upperArmL: [56, 0, -52], upperArmR: [82, 0, 40], foreArmL: [0, 0, -60], foreArmR: [0, 0, 64] },
      { spine: [2, -38, 0], spine2: [2, 16, 0], thighL: [-4, 0, 4], thighR: [-36, 0, -4], shinL: [14, 0, 0], shinR: [54, 0, 0], head: [0, -12, 0], upperArmL: [46, 0, -44], upperArmR: [72, 0, 20], foreArmL: [0, 0, -50], foreArmR: [0, 0, 46] },
      { spine: [4, -26, 0], spine2: [4, 10, 0], thighL: [-6, 0, 4], thighR: [-32, 0, -4], shinL: [16, 0, 0], shinR: [50, 0, 0], head: [-2, -8, 0], upperArmL: [24, 0, -36], upperArmR: [46, 0, 20], foreArmL: [0, 0, -44], foreArmR: [0, 0, 40] },
      { spine: [8, -8, 0], spine2: [6, 2, 0], thighL: [-14, 0, 4], thighR: [-24, 0, -4], shinL: [22, 0, 0], shinR: [34, 0, 0], head: [-4, 0, 0], upperArmL: [8, 0, -28], upperArmR: [22, 0, 18], foreArmL: [0, 0, -40], foreArmR: [0, 0, 36] },
    ],
  )
}

function block() {
  return makeClip(
    'Block',
    [0, 0.2, 0.4, 0.6, 0.8],
    [
      { spine: [14, 6, 0], spine2: [10, -4, 0], thighL: [-22, 0, 4], thighR: [-20, 0, -4], shinL: [26, 0, 0], shinR: [24, 0, 0], head: [-6, 4, 0], upperArmL: [14, 0, -30], upperArmR: [14, 0, 30], foreArmL: [0, 0, -50], foreArmR: [0, 0, 50] },
      { spine: [18, 10, 0], spine2: [12, -6, 0], thighL: [-38, 0, 4], thighR: [-10, 0, -4], shinL: [44, 0, 0], shinR: [22, 0, 0], head: [-4, 6, 0], upperArmL: [26, 0, -40], upperArmR: [30, 0, 44], foreArmL: [0, 0, -60], foreArmR: [0, 0, 64] },
      { spine: [20, 12, 0], spine2: [12, -8, 0], thighL: [-42, 0, 4], thighR: [-6, 0, -4], shinL: [48, 0, 0], shinR: [20, 0, 0], head: [-2, 6, 0], upperArmL: [30, 0, -34], upperArmR: [32, 0, 36], foreArmL: [0, 0, -52], foreArmR: [0, 0, 54] },
      { spine: [18, 10, 0], spine2: [12, -6, 0], thighL: [-38, 0, 4], thighR: [-8, 0, -4], shinL: [44, 0, 0], shinR: [22, 0, 0], head: [-4, 5, 0], upperArmL: [22, 0, -30], upperArmR: [24, 0, 34], foreArmL: [0, 0, -50], foreArmR: [0, 0, 52] },
      { spine: [14, 6, 0], spine2: [10, -4, 0], thighL: [-22, 0, 4], thighR: [-20, 0, -4], shinL: [26, 0, 0], shinR: [24, 0, 0], head: [-6, 4, 0], upperArmL: [14, 0, -30], upperArmR: [14, 0, 30], foreArmL: [0, 0, -50], foreArmR: [0, 0, 50] },
    ],
  )
}

// Keeper take: crouch, rise, gloves reach toward the ball
function keeperTake() {
  return makeClip(
    'KeeperTake',
    [0, 0.2, 0.38, 0.55, 0.7],
    [
      { spine: [34, 0, 0], spine2: [18, 0, 0], thighL: [-62, 0, 10], thighR: [-62, 0, -10], shinL: [86, 0, 0], shinR: [86, 0, 0], head: [-24, 0, 0], upperArmL: [30, 0, -46], upperArmR: [30, 0, 46], foreArmL: [0, 0, -80], foreArmR: [0, 0, 80] },
      { spine: [26, 0, 0], spine2: [12, 0, 0], thighL: [-48, 0, 8], thighR: [-48, 0, -8], shinL: [70, 0, 0], shinR: [70, 0, 0], head: [-16, 0, 0], upperArmL: [52, 0, -48], upperArmR: [52, 0, 48], foreArmL: [0, 0, -70], foreArmR: [0, 0, 70] },
      { spine: [16, 0, 0], spine2: [8, 0, 0], thighL: [-34, 0, 6], thighR: [-34, 0, -6], shinL: [52, 0, 0], shinR: [52, 0, 0], head: [-8, 0, 0], upperArmL: [78, 0, -44], upperArmR: [78, 0, 44], foreArmL: [0, 0, -40], foreArmR: [0, 0, 40] },
      { spine: [18, 0, 0], spine2: [9, 0, 0], thighL: [-36, 0, 6], thighR: [-36, 0, -6], shinL: [54, 0, 0], shinR: [54, 0, 0], head: [-8, 0, 0], upperArmL: [86, 0, -36], upperArmR: [86, 0, 36], foreArmL: [0, 0, -62], foreArmR: [0, 0, 62] },
      { spine: [30, 0, 0], spine2: [16, 0, 0], thighL: [-58, 0, 10], thighR: [-58, 0, -10], shinL: [80, 0, 0], shinR: [80, 0, 0], head: [-20, 0, 0], upperArmL: [48, 0, -44], upperArmR: [48, 0, 44], foreArmL: [0, 0, -76], foreArmR: [0, 0, 76] },
    ],
  )
}

const clips = [runUp(), gather(), deliveryStride(), followThrough(), stance(), frontFootDrive(), backFootPull(), block(), keeperTake()]
for (const c of clips) c.optimize()

// ---------------------------------------------------------------------------
// Export three LODs
// ---------------------------------------------------------------------------
const lods = [
  ['player-lod0', 1.0],
  ['player-lod1', 0.55],
  ['player-lod2', 0.3],
]
for (const [name, detail] of lods) {
  const { mesh } = buildMesh(detail, 'Cricketer')
  const scene = new T.Scene()
  scene.add(mesh)
  const bytes = await exportGLB(name, scene, detail > 0.4 ? clips : [])
  const tris = mesh.geometry.index.count / 3
  console.log(name, 'tris', tris, 'kb', Math.round(bytes / 1024), 'bones', boneDefs.length)
}
