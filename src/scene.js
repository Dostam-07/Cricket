import { ballRadius, wicketZ, stumpSpacing, stumpRadius, keeperZ, gravity } from './core/physics.js'
import { reviewFrame } from './core/review.js'
import * as T from 'three'
import { profiles, renderRatio } from './graphics.js'
import { runnerAt } from './core/running.js'
import { television } from './television.js'
import { DeliveryTape, shotFor, reviewProgress, chaseMotion } from './director.js'
import { stridePhase, strokePhase } from './core/feel.js'
import { strokeFit, contactModel } from './core/cricket.js'
import { buildStadiumReplica } from './stadiums.js'
import { Player } from './actors.js'
import { decisionTime, gatherSeconds, lengthZone, field, clamp, strikerZ, venues, pitchTypes, weathers, wicketPatch, inWicketPatch } from './core/cricket.js'
import { getCamPreset } from './core/cameras.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

const v = (...a) => new T.Vector3(...a),
  pi = Math.PI

function texture(w, h, draw) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext('2d'), w, h)
  const t = new T.CanvasTexture(canvas)
  t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.anisotropy = 8
  return t
}

function speckle(c, w, h, n, amt) {
  for (let i = 0; i < n; i++) {
    c.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,201,' + amt + ')' : 'rgba(25,19,10,' + amt + ')'
    c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, Math.random() * 6)
  }
}

function stadium(scene) {
  const mesh = (geo, mat, x = 0, y = 0, z = 0) => {
    const m = new T.Mesh(geo, mat)
    m.position.set(x, y, z)
    scene.add(m)
    return m
  }
  const flat = (color, map) => new T.MeshBasicMaterial({ color, map: map || null, side: T.DoubleSide })

  // Natural Ashes-style desaturated olive/sage mowed checkerboard turf
  const grass = texture(2048, 2048, (c, w, h) => {
    c.fillStyle = '#537331'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 24; i++) {
      c.fillStyle = i % 2 ? '#49682a' : '#5e7f37'
      c.fillRect(0, (i * h) / 24, w, h / 24)
      c.fillStyle = i % 2 ? 'rgba(218, 232, 165, 0.08)' : 'rgba(22, 36, 12, 0.09)'
      c.fillRect((i * w) / 24, 0, w / 24, h)
    }
    // Concentric subtle broadcast ring sheen
    for (let r = 900; r > 180; r -= 110) {
      c.strokeStyle = r % 220 === 0 ? 'rgba(240,242,210,0.032)' : 'rgba(14,28,8,0.035)'
      c.lineWidth = 48
      c.beginPath()
      c.arc(1024, 1024, r, 0, 2 * pi)
      c.stroke()
    }
    speckle(c, w, h, 460000, 0.07)
    // 30-yard Powerplay circle
    c.strokeStyle = '#f8f9f0de'
    c.lineWidth = 2.6
    c.setLineDash([12, 10])
    c.beginPath()
    c.roundRect(668, 531, 712, 986, 356)
    c.stroke()
    c.setLineDash([])
    // Square area with subtle neighbouring practice strips
    c.translate(1024, 1024)
    c.fillStyle = 'rgba(154, 156, 104, 0.34)'
    c.fillRect(-86, -167, 172, 334)
    for (let i = -1; i <= 1; i += 2) {
      c.fillStyle = 'rgba(176, 168, 122, 0.38)'
      c.fillRect(43 * i - 18, -166, 36, 332)
      c.strokeStyle = '#6c773e'
      c.lineWidth = 2
      c.strokeRect(43 * i - 18, -166, 36, 332)
    }
    c.translate(-86, -167)
    speckle(c, 172, 334, 19000, 0.06)
    c.translate(86, 167)
    c.fillStyle = '#ffffff0a'
    c.beginPath()
    c.arc(0, 0, 911, 0, 2 * pi)
    c.fill()
  })

  // High-frequency turf micro-detail for telephoto zoom sharpness & subtle sunlight bump
  const grain = texture(384, 384, (c, w, h) => {
    c.fillStyle = '#eae8d2'
    c.fillRect(0, 0, w, h)
    speckle(c, w, h, 75000, 0.16)
  })
  grain.repeat.set(38, 38)
  const baseMat = new T.MeshStandardMaterial({
    map: grass,
    bumpMap: grain,
    bumpScale: 0.032,
    roughness: 0.94,
    metalness: 0.01,
  })
  const base = mesh(new T.PlaneGeometry(156, 156), baseMat)
  base.rotation.x = -pi / 2
  base.receiveShadow = true
  base.material.onBeforeCompile = (shader) => {
    shader.uniforms.grain = { value: grain }
    shader.fragmentShader =
      'uniform sampler2D grain;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        '#include <map_fragment>\ndiffuseColor.rgb *= 0.78 + 0.30 * texture2D(grain,vMapUv*52.0).rgb;',
      )
  }

  // Dusty cracked Ashes-style pitch with jagged corridor cracks, scuffed footmarks & crisp creases
  const pitch = texture(512, 2048, (c, w, h) => {
    c.fillStyle = '#cbb38a'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 6400; i++) {
      c.fillStyle = Math.random() > 0.48 ? 'rgba(116, 82, 46, 0.085)' : 'rgba(232, 214, 174, 0.09)'
      c.fillRect(Math.random() * w, Math.random() * h, Math.random() * 11, Math.random() * 170)
    }
    // Fine jagged cracks along the middle batting corridor
    for (let i = 0; i < 140; i++) {
      let cx = 74 + Math.random() * 364, cy = 180 + Math.random() * 1680
      c.strokeStyle = i % 3 === 0 ? 'rgba(58, 36, 16, 0.24)' : 'rgba(72, 48, 22, 0.14)'
      c.lineWidth = i % 4 === 0 ? 1.5 : 0.9
      c.beginPath()
      c.moveTo(cx, cy)
      for (let seg = 0; seg < 3; seg++) {
        cx += (Math.random() - 0.5) * 18
        cy += 10 + Math.random() * 24
        c.lineTo(cx, cy)
      }
      c.stroke()
    }
    // Heavier scuffed dark-brown footmarks around both popping creases
    for (let y of [210, h - 210]) {
      for (let i = 0; i < 620; i++) {
        c.fillStyle = i % 5 === 0 ? 'rgba(66, 40, 16, 0.18)' : 'rgba(92, 56, 20, 0.095)'
        c.beginPath()
        c.ellipse(
          256 + Math.random() * 210 - 105,
          y + Math.random() * 220 - 110,
          Math.random() * 12,
          Math.random() * 28,
          Math.random(),
          0,
          2 * pi,
        )
        c.fill()
      }
    }
    speckle(c, w, h, 165000, 0.13)
    for (let i = 0; i < 2; i++) {
      c.fillStyle = '#fffef7'
      c.fillRect(0, 230, 512, 8)
      c.fillRect(93, 119, 326, 7)
      for (let x of [93, 412]) c.fillRect(x, 0, 8, 232)
      c.translate(w, h)
      c.rotate(pi)
    }
  })
  const stripMat = new T.MeshStandardMaterial({
    map: pitch,
    bumpMap: pitch,
    bumpScale: 0.04,
    roughness: 0.95,
    metalness: 0.0,
  })
  const strip = mesh(new T.PlaneGeometry(3.42, 22.86), stripMat, 0, 0.009)
  strip.rotation.x = -pi / 2
  strip.receiveShadow = true

  // Dynamic wear patch decals near good length spots (darkens as match progresses)
  const wearTex = texture(256, 256, (c) => {
    const g = c.createRadialGradient(128, 128, 8, 128, 128, 120)
    g.addColorStop(0, 'rgba(65,42,18,0.65)')
    g.addColorStop(0.55, 'rgba(85,58,28,0.28)')
    g.addColorStop(1, 'rgba(85,58,28,0)')
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256)
    // Deterministic scuffs and stud prints keep the simulation RNG independent.
    for (let i=0;i<1700;i++) {
      const a=i*2.39996, r=105*Math.sqrt(i/1700)
      c.fillStyle=i%3 ? '#55361d66' : '#fff1bb6b'
      c.fillRect(128+Math.cos(a)*r,128+Math.sin(a)*r,1+i%4,1+i%6)
    }
    for (let i=0;i<9;i++) {
      c.save()
      c.translate(72+i*47%108,42+i*79%164)
      c.rotate(Math.sin(i*4)*0.72)
      c.fillStyle='#51341a88'
      for(let j=0;j<12;j++) c.fillRect((j%3)*5,Math.floor(j/3)*6,3,4)
      c.fillRect(0,27,14,8)
      c.restore()
    }
  })
  const wearMat = new T.MeshBasicMaterial({ map: wearTex, transparent: true, opacity: 0.08, depthWrite: false })
  const wearMatOver = new T.MeshBasicMaterial({ map: wearTex, transparent: true, opacity: 0.08, depthWrite: false })
  const wearMatAround = new T.MeshBasicMaterial({ map: wearTex, transparent: true, opacity: 0.08, depthWrite: false })
  const wearDecals = []
  const wearOverDecals = []
  const wearAroundDecals = []
  for (const [wx, wz, sx, sz, sideTag] of [
    [-0.45, 4.8, 1.15, 2.8, 'around'],
    [0.45, 5.4, 1.1, 2.6, 'over'],
    [0, -6.5, 1.3, 2.1, 'both'],
    [0, 8.2, 1.25, 1.8, 'both'],
    [-0.68, -8.7, 0.82, 1.9, 'around'], [0.69,-8.8,0.82,1.85, 'over'],
    [-0.63, 9.02, 0.7, 1.23, 'around'], [0.69,9.02,0.72,1.3, 'over'],
  ]) {
    const mat = sideTag === 'over' ? wearMatOver : sideTag === 'around' ? wearMatAround : wearMat
    const wd = mesh(new T.PlaneGeometry(sx, sz), mat, wx, 0.0115, wz)
    wd.rotation.x = -pi / 2
    if (sideTag === 'over') wearOverDecals.push(wd)
    else if (sideTag === 'around') wearAroundDecals.push(wd)
    else wearDecals.push(wd)
  }

  // Painted outfield branding logos
  const marking = texture(768, 210, (c, w, h) => {
    c.fillStyle = '#1739639c'
    c.fillRect(0, 0, w, h)
    c.textAlign = 'center'
    c.fillStyle = '#fbfbece0'
    c.font = 'italic 112px Impact, sans-serif'
    c.fillText('POWERPLAY', 384, 118, 645)
    c.font = 'bold 36px Arial'
    c.fillText('C R I C K E T   0 7   E D I T I O N', 384, 176)
  })
  for (const side of [1, -1]) {
    const sign = mesh(
      new T.PlaneGeometry(11, 3.9),
      new T.MeshBasicMaterial({ map: marking, transparent: true, opacity: 0.62, depthWrite: false }),
      0,
      0.012,
      side * 22,
    )
    sign.rotation.order = 'YXZ'
    sign.rotation.x = -pi / 2
    sign.rotation.y = side === 1 ? pi : 0
  }

  const ring = (r1, r2, y, h, material) =>
    mesh(new T.CylinderGeometry(r2, r1, h, 128, 1, true), material, 0, y + h / 2)
  // Crisp white boundary rope + Ashes-style instanced triangular sponsor cushions (1 draw call!)
  const rope = ring(65.85, 66.15, 0, 0.24, flat(0xf6f3e6))
  const cushionGeo = new T.CylinderGeometry(0.32, 0.32, 3.1, 3)
  cushionGeo.rotateZ(pi / 2)
  const cushionMat = new T.MeshStandardMaterial({ roughness: 0.62, metalness: 0.04 })
  const cushionCount = 96
  const cushions = new T.InstancedMesh(cushionGeo, cushionMat, cushionCount)
  const cm = new T.Matrix4()
  const cq = new T.Quaternion()
  const cPos = new T.Vector3()
  const cScale = new T.Vector3(1, 1, 1)
  const cA = new T.Color(0xe5c137), cB = new T.Color(0x16396b)
  for (let i = 0; i < cushionCount; i++) {
    const a = (i / cushionCount) * pi * 2
    cPos.set(Math.sin(a) * 66.28, 0.16, Math.cos(a) * 66.28)
    cq.setFromAxisAngle(v(0, 1, 0), a)
    cm.compose(cPos, cq, cScale)
    cushions.setMatrixAt(i, cm)
    cushions.setColorAt(i, i % 2 === 0 ? cA : cB)
  }
  cushions.instanceMatrix.needsUpdate = true
  if (cushions.instanceColor) cushions.instanceColor.needsUpdate = true
  scene.add(cushions)

  // 4 animated boundary wind flags reacting to live wind angle & speed
  const flagPoles = []
  const flagPoleMat = flat(0xe8eef5)
  const flagClothMat = new T.MeshStandardMaterial({ color: 0xf5a623, roughness: 0.7, side: T.DoubleSide })
  for (let i = 0; i < 4; i++) {
    const a = (i * pi) / 2 + pi / 4
    const holder = new T.Group()
    holder.position.set(Math.sin(a) * 67.6, 0, Math.cos(a) * 67.6)
    const pole = new T.Mesh(new T.CylinderGeometry(0.08, 0.1, 4.4, 6), flagPoleMat)
    pole.position.y = 2.2
    holder.add(pole)
    const cloth = new T.Mesh(new T.PlaneGeometry(1.4, 0.72, 4, 1), flagClothMat)
    cloth.position.set(0.7, 3.9, 0)
    holder.add(cloth)
    scene.add(holder)
    flagPoles.push({ holder, cloth, baseAngle: a })
  }

  const advert = (name, bg, fg, count) => {
    const t = texture(1024, 80, (c) => {
      c.fillStyle = bg
      c.fillRect(0, 0, 1024, 80)
      c.fillStyle = fg
      c.font = 'italic bold 54px Arial'
      c.textAlign = 'center'
      c.fillText(name, 512, 60, 980)
    })
    t.repeat.x = -count
    return flat(0xffffff, t)
  }
  const lowBoard = ring(69, 69.3, 0, 1.32, advert('POWERPLAY  ///  CRICKET 07', '#112442', '#beff43', 24))
  const midBoard = ring(85, 85, 9.7, 1.85, advert('///   WORLD SERIES CRICKET   ///', '#244caa', '#effaff', 22))

  // Sight-screens behind both ends (slatted louvered TV detail with subtle Powerplay navy header!)
  const sightTex = texture(512, 192, (c, w, h) => {
    c.fillStyle = '#f3f3eb'
    c.fillRect(0, 0, w, h)
    // Subtle horizontal louver slats for realistic broadcast depth while keeping high ball contrast
    for (let y = 26; y < h; y += 10) {
      c.fillStyle = y % 20 === 0 ? 'rgba(20,34,53,0.08)' : 'rgba(255,255,255,0.45)'
      c.fillRect(0, y, w, 3)
    }
    // Clean vertical support panel seams
    c.fillStyle = 'rgba(20,34,53,0.12)'
    for (let x = 64; x < w; x += 64) c.fillRect(x, 24, 2, h - 24)
    // Navy header banner trim
    c.fillStyle = '#142642'
    c.fillRect(0, 0, w, 24)
    c.fillStyle = '#beff43'
    c.fillRect(0, 22, w, 3)
    c.font = 'bold 12px Arial'
    c.textAlign = 'center'
    c.fillStyle = '#eef4ff'
    c.fillText('POWERPLAY CRICKET 07', w / 2, 16)
  })
  const sightMat = new T.MeshStandardMaterial({ map: sightTex, roughness: 0.62 })
  const sightFrame = new T.MeshStandardMaterial({ color: 0x162235, roughness: 0.5 })
  const screens = []
  for (const sz of [-66.8, 66.8]) {
    screens.push(mesh(new T.BoxGeometry(15.5, 5.2, 0.45), sightMat, 0, 2.6, sz))
    screens.push(mesh(new T.BoxGeometry(16.1, 0.45, 0.6), sightFrame, 0, 5.3, sz))
    screens.push(mesh(new T.BoxGeometry(16.1, 0.4, 0.6), sightFrame, 0, 0.2, sz))
  }

  // Big stadium Jumbotron scoreboard screen
  const jumboCanvas = document.createElement('canvas')
  jumboCanvas.width = 512
  jumboCanvas.height = 192
  const jumboCtx = jumboCanvas.getContext('2d')
  const jumboTex = new T.CanvasTexture(jumboCanvas)
  jumboTex.colorSpace = T.SRGBColorSpace
  const updateJumbo = (textTop, textMid, textBot) => {
    jumboCtx.fillStyle = '#071226'
    jumboCtx.fillRect(0, 0, 512, 192)
    jumboCtx.strokeStyle = '#beff43'
    jumboCtx.lineWidth = 6
    jumboCtx.strokeRect(4, 4, 504, 184)
    jumboCtx.textAlign = 'center'
    jumboCtx.fillStyle = '#9ac0e8'
    jumboCtx.font = 'bold 28px Arial'
    jumboCtx.fillText(textTop, 256, 46, 470)
    jumboCtx.fillStyle = '#ffffff'
    jumboCtx.font = '900 66px Impact, Arial'
    jumboCtx.fillText(textMid, 256, 118, 470)
    jumboCtx.fillStyle = '#beff43'
    jumboCtx.font = 'bold 28px Arial'
    jumboCtx.fillText(textBot, 256, 166, 470)
    jumboTex.needsUpdate = true
  }
  updateJumbo('HARBOUR OVAL', 'POWERPLAY 07', 'LIVE BROADCAST')
  const jumbo = mesh(new T.PlaneGeometry(24, 9), new T.MeshBasicMaterial({ map: jumboTex, fog: false }), 22, 18.5, 81)
  jumbo.rotation.y = pi + 0.26
  const jumboBack = mesh(new T.BoxGeometry(25.2, 10, 0.9), sightFrame, 22.15, 18.5, 81.6)
  jumboBack.rotation.y = pi + 0.26

  // Dense multi-colored animated stadium crowd tiers
  const crowd = texture(2048, 384, (c, w, h) => {
    c.fillStyle = '#142034'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 32; i++) {
      c.fillStyle = '#7e889b'
      c.fillRect(0, i * 12, w, 1)
      for (let j = 0; j < 172; j++) {
        const x = j * 11.9 + Math.random() * 5,
          y = i * 12 + Math.random() * 4
        if (j % 29 < 2) {
          c.fillStyle = '#626d7a'
          c.fillRect(x, y, 12, 11)
          continue
        }
        c.fillStyle = [
          '#c95c36',
          '#e8e2ca',
          '#89919b',
          '#f0be59',
          '#1582dc',
          '#3e66ab',
          '#17284a',
          '#e4ecf9',
          '#b55555',
          '#299e63',
        ][Math.floor(Math.random() * 10)]
        c.beginPath()
        c.ellipse(x + 4, y + 4, 4.9, 5.7, (j % 3 - 1) * 0.24, 0, 2 * pi)
        c.fill()
        c.fillStyle = '#10182e55'
        c.fillRect(x, y + 5, 9, 5)
        c.fillStyle = Math.random() > 0.5 ? '#c49270' : '#5e392c'
        c.fillRect(x + 2, y - 4, 4, 5)
        c.fillStyle = '#121a28'
        c.fillRect(x + 2, y - 5, 4, 2)
      }
    }
  })
  // A second texture on the same geometry gives cheering sections raised
  // hands and banners. Only swap it at a confirmed boundary or wicket.
  const cheering = texture(2048, 384, (c, w, h) => {
    c.drawImage(crowd.image, 0, 0)
    for (let row = 1; row < 32; row++) {
      for (let j = 2; j < 172; j++) {
        if (j % 29 < 2 || (row * 53 + j * 7) % 13 < 6) continue
        const x = j * 11.9 + 6, y = row * 12 + 2
        c.strokeStyle = (j + row) % 2 ? '#d6b099' : '#aa7e65'
        c.lineWidth = 1.9
        c.beginPath()
        c.moveTo(x - 6, y - 9)
        c.lineTo(x - 3, y + 1)
        c.moveTo(x + 6, y - 9)
        c.lineTo(x + 3, y + 1)
        c.stroke()
        if ((row + j) % 6 === 0) {
          c.fillStyle = j % 2 ? '#ffcb52' : '#ffffff'
          c.fillRect(x - 8, y - 12, 16, 5)
        }
      }
    }
  })
  cheering.repeat.x = 6
  crowd.repeat.x = 6
  const smallCrowd = texture(512, 96, (c, w, h) => c.drawImage(crowd.image, 0, 0, w, h))
  smallCrowd.repeat.x = 6
  // One instanced draw for the near rows on Eco. The distant seats stay
  // on the low-resolution atlas to avoid hundreds of individual spectators.
  const card = texture(64,64,(ctx)=>{
    ctx.fillStyle='#fff'
    ctx.beginPath()
    ctx.arc(32,14,10,0,2*pi)
    ctx.fill()
    ctx.beginPath()
    ctx.ellipse(32,45,20,23,0,0,2*pi)
    ctx.fill()
    ctx.fillStyle='#161927'
    ctx.fillRect(22,4,21,5)
  })
  const frontRow = new T.InstancedMesh(new T.PlaneGeometry(0.88,1.06),
    new T.MeshBasicMaterial({map:card,alphaTest:0.45,side:T.DoubleSide}), 1024)
  const person = new T.Object3D()
  for(let i=0;i<1024;i++) {
    const a=2*pi*(i%512)/512, row=i>>9, radius=73.6+row*1.6
    person.position.set(radius*Math.sin(a),2.06+row+0.10*Math.sin(i*9),radius*Math.cos(a))
    person.rotation.y=a+pi
    person.updateMatrix()
    frontRow.setMatrixAt(i,person.matrix)
    frontRow.setColorAt(i,new T.Color([0x7395bc,0xf1bc53,0x5585c4,0xe5ddd6,0x814644,0x34374a,0xafbbcf][i*37%7]))
  }
  scene.add(frontRow)
  const lowerBowl = ring(71, 87, 0, 10, flat(0xbac6d8, crowd))
  const fascia = ring(86, 86, 11.4, 2.6, flat(0x162438))
  const midRim = ring(85, 90, 13.9, 0.65, flat(0xc6c9c2))
  const upperBowl = ring(85, 102, 14.5, 10, flat(0xbac3df, crowd))
  const upperRim = ring(101, 101, 24, 1, flat(0x1f3046))
  const roof = ring(87, 102, 24, 1.1, flat(0x43546b))
  const edge = ring(87, 87, 23.8, 0.68, flat(0xf0e7dc))
  // Bespoke 3D architectural replicas for all 8 world cricket stadiums (Lord's, MCG, Ahmedabad, Eden, Wankhede, SCG, Newlands, Chinnaswamy)
  const landmarkGroup = new T.Group()
  scene.add(landmarkGroup)
  const genericLightSprites = []
  const replicaLightSprites = []

  // Steel roof trusses & soaring stadium floodlight towers
  const metal = [],
    lights = []
  const bar = (g, x, y, z, w, h, d, a, tilt = 0) =>
    g.push(new T.BoxGeometry(w, h, d).rotateX(tilt).translate(x, y, z).rotateY(a))
  for (let i = 0; i < 100; i++) {
    const a = (2 * pi * i) / 100
    bar(metal, 0, 21, 99, 0.48, 17, 0.58, a)
    bar(metal, 0, 24, 94, 0.3, 0.48, 15, a, -0.044)
    bar(metal, 0, 12.6, 85.7, 0.36, 3, 0.52, a)
    if (i % 2 === 0) bar(lights, 0, 23.6, 87, 5, 0.25, 0.2, a)
  }
  const glow = texture(128, 128, (c) => {
    const grad = c.createRadialGradient(64, 64, 1, 64, 64, 64)
    grad.addColorStop(0, '#fff8e2fe')
    grad.addColorStop(0.27, '#ffefbe4f')
    grad.addColorStop(1, '#ffe69000')
    c.fillStyle = grad
    c.fillRect(0, 0, 128, 128)
  })
  const lightSprites = []
  const lightBeams = []
  const beamMat = new T.MeshBasicMaterial({
    color: 0xeaf4ff,
    transparent: true,
    opacity: 0.0,
    blending: T.AdditiveBlending,
    depthWrite: false,
    side: T.DoubleSide,
  })
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * pi) / 4 + 0.06
    bar(metal, 0, 28, 95, 2.0, 16.5, 1.5, a)
    bar(metal, 0, 35, 95, 14.5, 7.2, 0.72, a, -0.21)
    for (let j = -6; j <= 6; j++)
      for (let k = -2; k <= 2; k++)
        bar(lights, j, 35 + k * 1.25, 94 - k * 0.22, 0.85, 0.94, 0.48, a, -0.21)
    const s = new T.Sprite(
      new T.SpriteMaterial({ map: glow, blending: T.AdditiveBlending, depthWrite: false }),
    )
    scene.add(s)
    s.position.set(92 * Math.sin(a), 35, 92 * Math.cos(a))
    s.scale.set(34, 24, 1)
    lightSprites.push(s)
    // Soft volumetric light cone visible at night
    const beam = mesh(new T.ConeGeometry(16, 48, 18, 1, true), beamMat)
    beam.position.set(70 * Math.sin(a), 18, 70 * Math.cos(a))
    beam.lookAt(0, 0, 0)
    beam.rotateX(pi / 2)
    lightBeams.push(beam)
  }
  const genericTruss = mesh(mergeGeometries(metal), flat(0x8893a6))
  const genericLamps = mesh(mergeGeometries(lights), flat(0xfffeed))
  genericTruss.visible = false
  genericLamps.visible = false
  lightSprites.forEach((s) => { s.visible = false; genericLightSprites.push(s) })
  lightBeams.forEach((b) => { b.visible = false })
  roof.visible = false
  edge.visible = false
  upperRim.visible = false

  // Three atmospheric sky domes (Sunset, Day, Night with stars!)
  const skyMap = (palette, stars = false) =>
    texture(2048, 1024, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, 540)
      ;[0, 0.48, 0.64, 0.77, 1].forEach((k, i) => g.addColorStop(k, palette[i]))
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
      if (stars) {
        for (let i = 0; i < 650; i++) {
          const sx = Math.random() * w, sy = Math.random() * 380
          c.fillStyle = `rgba(255,255,240,${0.25 + Math.random() * 0.7})`
          c.fillRect(sx, sy, 1.5 + Math.random() * 1.5, 1.5 + Math.random() * 1.5)
        }
      }
      for (let i = 0; i < 360; i++) {
        const x = Math.random() * w,
          y = 220 + Math.random() * 255
        c.fillStyle = palette[5]
        for (let j = 0; j < 8; j++) {
          c.beginPath()
          c.ellipse(
            x + Math.random() * 75,
            y + Math.random() * 10,
            Math.random() * 35,
            Math.random() * 7,
            0,
            0,
            pi * 2,
          )
          c.fill()
        }
      }
    })
  const skies = [
    skyMap(['#164488', '#4682c8', '#89afe0', '#f9c99a', '#ffb079', '#fffffc18']),
    skyMap(['#0b3975', '#2962b1', '#4e9ae5', '#88c6f7', '#f4f9ff', '#fffefa22']),
    skyMap(['#010314', '#020822', '#061431', '#14264d', '#1e3c62', '#4a6b9412'], true),
  ]
  const dome = mesh(
    new T.SphereGeometry(235, 48, 40),
    new T.MeshBasicMaterial({ map: skies[0], side: T.BackSide, fog: false }),
  )

  // Stumps (named so bowled dismissal tilts/scatters them!) + bails
  const wood = new T.MeshStandardMaterial({ color: 0xffe6b2, roughness: 0.45 })
  const stumpsBat = []
  for (const z of [-wicketZ, wicketZ]) {
    for (const x of [-stumpSpacing, 0, stumpSpacing]) {
      const stump = mesh(new T.CylinderGeometry(stumpRadius, stumpRadius, 0.714, 12), wood, x, 0.367, z)
      stump.castShadow = true
      if (z > 0) stumpsBat.push({ mesh: stump, baseX: x })
      for (let k = 0; k < 3; k++)
        stump.add(mesh(new T.CylinderGeometry(0.0185, 0.0195, 0.087, 10), flat(0xb8242e), 0, 0.2 + 0.18*k - 0.367, 0))
    }
    for (const x of [-0.05, 0.05])
      mesh(new T.BoxGeometry(0.112, 0.025, 0.022), wood, x, 0.738, z).name = 'bail' + Math.sign(z)
  }

  return {
    cheer: (active) => {
      lowerBowl.material.map = active ? cheering : crowd
    },
    detail: (eco) => {
      frontRow.visible = eco
      upperBowl.material.map = lowerBowl.material.map = eco ? smallCrowd : crowd
      lightSprites.forEach((light) => (light.visible = !eco))
    },
    setSky: (i) => {
      dome.material.map = skies[i]
      beamMat.opacity = i === 2 ? 0.075 : 0.0
      lightSprites.forEach((s) => s.scale.set(i === 2 ? 48 : 30, i === 2 ? 34 : 21, 1))
      replicaLightSprites.forEach((s) => {
        s.visible = i === 2 || i === 0
        s.scale.set(i === 2 ? 48 : 28, i === 2 ? 34 : 20, 1)
      })
    },
    setVenue: (venueId, pitchId = 'normal') => {
      const vn = venues.find((x) => x.id === venueId) || venues[0]
      const pt = pitchTypes[pitchId] || pitchTypes.normal
      for (const obj of [rope, cushions]) obj.scale.set(vn.radius / 66, 1, vn.radius / 66)
      flagPoles.forEach((f) => {
        f.holder.position.set(Math.sin(f.baseAngle) * (vn.radius + 1.6), 0, Math.cos(f.baseAngle) * (vn.radius + 1.6))
      })
      for (const obj of screens) obj.position.z = Math.sign(obj.position.z)*(vn.radius+0.8)
      lowerBowl.material.color.setHex(vn.crowdTint)
      upperBowl.material.color.setHex(vn.crowdTint)
      // Open heritage grounds (Lord's, Newlands) keep low sightlines so the Media Centre pod & Table Mountain shine!
      const lowBowl = vn.id === 'lords' || vn.id === 'newlands'
      upperBowl.visible = !lowBowl
      fascia.visible = !lowBowl
      midRim.visible = !lowBowl
      midBoard.visible = !lowBowl
      replicaLightSprites.length = 0
      buildStadiumReplica(vn.id, landmarkGroup, {
        glowTex: glow,
        crowdTex: crowd,
        lightSpritesOut: replicaLightSprites,
      })
      lowBoard.material.map = advert(`POWERPLAY  ///  ${vn.name.toUpperCase()}`, vn.ringColor, vn.accentColor, 22).map
      midBoard.material.map = advert(`///  ${vn.city.toUpperCase()}  ·  CRICKET 07  ///`, vn.ringColor, '#effaff', 20).map
      updateJumbo(vn.name.toUpperCase(), vn.city.toUpperCase() + ' · ' + vn.capacity, vn.radius + 'M BOUNDARY')
      stripMat.color.setHex(pt.color)
      // Blend pitch tint subtly against base neutral so canvas texture retains grain
      stripMat.color.lerp(new T.Color(0xffffff), 0.35)
    },
    setWear: (w, wOver = w, wAround = w) => {
      wearMat.opacity = 0.025 + Math.sqrt(clamp(w)) * 0.62
      wearMatOver.opacity = 0.03 + Math.sqrt(clamp(wOver)) * 0.72
      wearMatAround.opacity = 0.03 + Math.sqrt(clamp(wAround)) * 0.72
    },
    scrollLed: (dt) => {
      if (lowBoard.material.map) lowBoard.material.map.offset.x += dt * 0.045
      if (midBoard.material.map) midBoard.material.map.offset.x -= dt * 0.028
    },
    flagPoles,
    updateJumbo,
    stumpsBat,
  }
}

export function makeScene(container, initial = 'Balanced') {
  const renderer = new T.WebGLRenderer({ antialias: initial !== 'Eco' })
  container.prepend(renderer.domElement)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.06

  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(42, 1, 0.045, 520)
  scene.background = new T.Color(0xadc9ef)
  scene.fog = new T.FogExp2(0xfbe6d7, 0.0039)
  const ambient = new T.HemisphereLight(0xfffafa, 0xd9cbb8, 1.55)
  scene.add(ambient)
  const key = new T.DirectionalLight(0xfff1d0, 2.35)
  key.position.set(-15, 24, -14)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 62 })
  key.shadow.normalBias = 0.009
  key.shadow.bias = -0.00025
  scene.add(key)
  // Soft rim light to give players broadcast separation from turf
  const rim = new T.DirectionalLight(0xc9e2ff, 0.55)
  rim.position.set(16, 12, 22)
  scene.add(rim)

  const env = stadium(scene)
  const lighting = (i) => {
    env.setSky(i)
    key.color.setHex([0xfff0cc, 0xfffaf2, 0xdff2ff][i])
    key.position.set(
      ...[
        [-15, 24, -14],
        [-7, 29, -5],
        [-13, 26, 9],
      ][i],
    )
    key.intensity = [2.35, 2.45, 2.0][i]
    ambient.intensity = [1.55, 1.72, 1.15][i]
    rim.intensity = [0.65, 0.45, 0.95][i]
    renderer.toneMappingExposure = [1.05, 1.02, 1.16][i]
    scene.fog.color.setHex([0xfbe6d7, 0xc3e4ff, 0x0b1c3a][i])
    scene.fog.density = i === 2 ? 0.0058 : 0.0038
  }
  const setVenue = (venueId, pitchId) => env.setVenue(venueId, pitchId)
  let weatherCfg = weathers.clear
  let windState = { angle: 0.78, speed: 10 }
  const setWeather = (weatherId = 'clear', wind = null) => {
    weatherCfg = weathers[weatherId] || weathers.clear
    if (wind) windState = wind
    scene.fog.density = weatherCfg.fog
    ambient.intensity *= weatherCfg.ambient
    rainLines.visible = weatherId === 'humid' || weatherId === 'overcast'
  }

  // Lightweight atmospheric rain/drizzle streaks (shown only on overcast/humid matches)
  const rainCount = 140
  const rainPos = new Float32Array(rainCount * 6)
  for (let i = 0; i < rainCount; i++) {
    const rx = (Math.random() - 0.5) * 62
    const ry = Math.random() * 26
    const rz = (Math.random() - 0.5) * 62
    rainPos[i * 6] = rx; rainPos[i * 6 + 1] = ry; rainPos[i * 6 + 2] = rz
    rainPos[i * 6 + 3] = rx + 0.14; rainPos[i * 6 + 4] = ry - 1.15; rainPos[i * 6 + 5] = rz + 0.06
  }
  const rainGeo = new T.BufferGeometry()
  rainGeo.setAttribute('position', new T.BufferAttribute(rainPos, 3))
  const rainLines = new T.LineSegments(
    rainGeo,
    new T.LineBasicMaterial({ color: 0xd6e6ff, transparent: true, opacity: 0.36, depthWrite: false }),
  )
  rainLines.visible = false
  scene.add(rainLines)

  // Soft pitch dust puffs on bounce for dusty/dry surfaces
  const dustGroup = new T.Group()
  const dustPuffs = Array.from({ length: 10 }, () => {
    const m = new T.Mesh(
      new T.CircleGeometry(0.18, 10),
      new T.MeshBasicMaterial({ color: 0xd9bf96, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide }),
    )
    m.rotation.x = -pi / 2
    dustGroup.add(m)
    return { mesh: m, age: 99, vx: 0, vz: 0 }
  })
  scene.add(dustGroup)
  let dustFired = false
  const spawnDust = (x, z) => {
    dustPuffs.forEach((p, i) => {
      const a = (i / dustPuffs.length) * pi * 2 + Math.random() * 0.4
      const spd = 0.8 + Math.random() * 1.1
      p.mesh.position.set(x, 0.04, z)
      p.age = 0
      p.vx = Math.cos(a) * spd
      p.vz = Math.sin(a) * spd
    })
  }

  let profile, postFX, effectFailed = false
  const resize = () => {
    cam.aspect = innerWidth / innerHeight
    cam.updateProjectionMatrix()
    renderer.setPixelRatio(renderRatio(profile, innerWidth, innerHeight, devicePixelRatio))
    renderer.setSize(innerWidth, innerHeight)
  }
  function graphics(name) {
    if (profile === profiles[name]) return
    profile = profiles[name]
    if (postFX && profile !== profiles.Cinematic) {
      postFX.dispose()
      postFX = null
    }
    renderer.shadowMap.enabled = key.castShadow = !!profile.shadows
    if (key.shadow.map) {
      key.shadow.map.dispose()
      key.shadow.map = null
    }
    key.shadow.mapSize.setScalar(profile.shadows || 1)
    env.detail(name === 'Eco')
    resize()
  }
  graphics(initial)
  window.addEventListener('resize', resize)

  // Contact shadows keep the feet grounded even without shadow maps.
  const shade = texture(64, 64, (ctx) => {
    const falloff = ctx.createRadialGradient(32, 32, 1, 32, 32, 32)
    falloff.addColorStop(0, 'rgba(16,21,13,0.48)')
    falloff.addColorStop(1, 'rgba(16,21,13,0)')
    ctx.fillStyle = falloff
    ctx.fillRect(0, 0, 64, 64)
  })
  const contactShadows = new T.InstancedMesh(new T.PlaneGeometry(1, 1.44).rotateX(-pi / 2),
    new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false }), 14)
  contactShadows.frustumCulled = false
  const groundMatrix = new T.Matrix4()
  scene.add(contactShadows)
  const actors = new T.Group()
  scene.add(actors)
  const bails = scene.children.filter((o) => o.name === 'bail1' || o.name === 'bail-1')

  // Realistic high-contrast leather cricket ball (no bloated neon glow)
  const ball = new T.Mesh(
    new T.SphereGeometry(ballRadius, 24, 16),
    new T.MeshStandardMaterial({ color: 0xf7f5ef, emissive: 0x2c2c28, roughness: 0.24, metalness: 0.1 }),
  )
  const seam = new T.Mesh(
    new T.TorusGeometry(ballRadius, 0.0025, 8, 28),
    new T.MeshStandardMaterial({ color: 0x9b1f24, roughness: 0.52 }),
  )
  const outline = new T.Mesh(ball.geometry, new T.MeshBasicMaterial({ color: 0x182437, side: T.BackSide }))
  outline.scale.setScalar(1.15)
  ball.add(seam, outline)
  scene.add(ball)
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.105, 18),
    new T.MeshBasicMaterial({ color: 0x101206, transparent: true, opacity: 0.48 }),
  )
  shadow.rotation.x = -pi / 2
  scene.add(shadow)

  // Impact VFX: pitch bounce dust puff + sweet-spot bat spark ring
  const dust = new T.Mesh(
    new T.RingGeometry(0.06, 0.22, 20),
    new T.MeshBasicMaterial({ color: 0xe6d3b1, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false }),
  )
  dust.rotation.x = -pi / 2
  scene.add(dust)

  const spark = new T.Mesh(
    new T.RingGeometry(0.26, 0.29, 24),
    new T.MeshBasicMaterial({ color: 0xd8ff66, transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false }),
  )
  scene.add(spark)

  // Build one set of review tubes per delivery. Separate splines retain
  // the exact bounce, pad and stump positions, even on a very full ball.
  let reviewed
  const paths = [0x36d9ff, 0xffc445, 0xff4256].map(color => {
    const path = new T.Mesh(new T.BufferGeometry(),
      new T.MeshBasicMaterial({color, transparent:true, opacity:0.86, toneMapped:false}))
    path.visible = false
    scene.add(path)
    return path
  })
  function reviewPath(d, z, hit, post) {
    const limits = [-8.95, d.bounce, d.at[2], d.stumps[2]]
    for (const [i, path] of paths.entries()) {
      const start = limits[i], span = limits[i+1] - start
      if (reviewed !== d) {
        if (i === 2) path.material.color.setHex(d.onTarget ? 0xff4256 : 0xbfff40)
        const points = Array.from({length:33}, (_, j) => v(...d.point(start + span*j/32)))
        path.geometry.dispose()
        path.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(points), 96, i === 2 ? 0.027 : 0.018, 8, false)
      }
      const progress = i === 2 ? hit ? reviewProgress(post) : 0 : hit ? 1 : clamp((z - start) / span)
      path.visible = progress > 0
      path.geometry.setDrawRange(0, Math.ceil(96 * progress) * 8 * 6)
    }
    reviewed = d
  }
  const reviewDots = [0x36d9ff,0xffc445,0xff4256].map(color => {
    const dot = new T.Mesh(new T.SphereGeometry(0.067,14,10),
      new T.MeshBasicMaterial({ color, depthTest:false, transparent:true, toneMapped:false }))
    dot.renderOrder = 8
    dot.visible = false
    scene.add(dot)
    return dot
  })

  // 3D stadium fireworks particle pool for SIX / 50 / 100 / WICKET / VICTORY!
  const fwCount = 96
  const fwPos = new Float32Array(fwCount * 3)
  const fwCol = new Float32Array(fwCount * 3)
  const fwVel = Array.from({ length: fwCount }, () => ({ x: 0, y: 0, z: 0, life: 0 }))
  const fwGeo = new T.BufferGeometry()
  fwGeo.setAttribute('position', new T.BufferAttribute(fwPos, 3))
  fwGeo.setAttribute('color', new T.BufferAttribute(fwCol, 3))
  const fwPoints = new T.Points(
    fwGeo,
    new T.PointsMaterial({ size: 0.95, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false, blending: T.AdditiveBlending }),
  )
  fwPoints.frustumCulled = false
  scene.add(fwPoints)
  let fwSeed = ''
  function launchFireworks(palette, origin = [0, 14, -48], spread = 16) {
    for (let i = 0; i < fwCount; i++) {
      const c = new T.Color(palette[i % palette.length])
      const burst = Math.floor(i / 24)
      const ox = origin[0] + (burst - 1.5) * spread * 0.95
      const oy = origin[1] + (burst % 2) * 5.5
      const oz = origin[2] + ((burst % 2) - 0.5) * 14
      const a = Math.random() * pi * 2
      const el = (Math.random() - 0.2) * pi * 0.85
      const spd = 6 + Math.random() * 14
      fwPos[i * 3] = ox
      fwPos[i * 3 + 1] = oy
      fwPos[i * 3 + 2] = oz
      fwCol[i * 3] = c.r
      fwCol[i * 3 + 1] = c.g
      fwCol[i * 3 + 2] = c.b
      fwVel[i] = { x: Math.cos(a) * Math.cos(el) * spd, y: Math.sin(el) * spd + 4, z: Math.sin(a) * Math.cos(el) * spd, life: 1.4 + Math.random() * 1.1 }
    }
    fwGeo.attributes.position.needsUpdate = true
    fwGeo.attributes.color.needsUpdate = true
  }
  function stepFireworks(dt) {
    let any = false
    for (let i = 0; i < fwCount; i++) {
      const p = fwVel[i]
      if (p.life <= 0) {
        fwPos[i * 3 + 1] = -99
        continue
      }
      any = true
      p.life -= dt
      p.y -= 9.5 * dt
      fwPos[i * 3] += p.x * dt
      fwPos[i * 3 + 1] += p.y * dt
      fwPos[i * 3 + 2] += p.z * dt
    }
    if (any) fwGeo.attributes.position.needsUpdate = true
    fwPoints.visible = any
  }
  let tape, deliveryRef
  let lastDrawTime = 0

  const monitor = document.getElementById('monitor')
  const closeup = new T.PerspectiveCamera(28, 1, 0.1, 320)

  // Bowling pitch cursor (color-coded by length: green yorker/full, amber good, red short/bouncer)
  const target = new T.Mesh(
    new T.RingGeometry(0.22, 0.37, 38),
    new T.MeshBasicMaterial({ color: 0xbcff33, side: T.DoubleSide }),
  )
  target.rotation.x = -pi / 2
  scene.add(target)

  const targetCore = new T.Mesh(
    new T.CircleGeometry(0.11, 24),
    new T.MeshBasicMaterial({ color: 0xbcff33, side: T.DoubleSide, transparent: true, opacity: 0.72 }),
  )
  targetCore.rotation.x = -pi / 2
  scene.add(targetCore)

  // Bowler-only wicket-threat patch ("sweet spot") showing where hitting creates high dismissal chances
  const dangerPatchFill = new T.Mesh(
    new T.CircleGeometry(1, 32),
    new T.MeshBasicMaterial({ color: 0xff8c1a, side: T.DoubleSide, transparent: true, opacity: 0.42, depthWrite: false }),
  )
  dangerPatchFill.rotation.x = -pi / 2
  dangerPatchFill.visible = false
  scene.add(dangerPatchFill)
  const dangerPatchRing = new T.Mesh(
    new T.RingGeometry(0.76, 1.0, 32),
    new T.MeshBasicMaterial({ color: 0xffd166, side: T.DoubleSide, transparent: true, opacity: 0.96, depthWrite: false }),
  )
  dangerPatchRing.rotation.x = -pi / 2
  dangerPatchRing.visible = false
  scene.add(dangerPatchRing)

  // Ashes-style 3D spin turn-direction wedge pointing which way the ball will turn after bounce
  const wedgeShape = new T.Shape()
  wedgeShape.moveTo(0, 0.34)
  wedgeShape.lineTo(-0.22, 1.38)
  wedgeShape.lineTo(0.22, 1.38)
  wedgeShape.closePath()
  const turnWedgeGeo = new T.ShapeGeometry(wedgeShape)
  turnWedgeGeo.rotateX(pi / 2)
  const turnWedge = new T.Mesh(
    turnWedgeGeo,
    new T.MeshBasicMaterial({ color: 0xbcff33, side: T.DoubleSide, transparent: true, opacity: 0.56, depthWrite: false }),
  )
  turnWedge.visible = false
  scene.add(turnWedge)

  // Ashes-style glowing 3D grass timing ring under descending aerial catches
  const catchRing = new T.Mesh(
    new T.RingGeometry(0.55, 0.85, 36),
    new T.MeshBasicMaterial({ color: 0xff5a6a, side: T.DoubleSide, transparent: true, opacity: 0.88, depthWrite: false }),
  )
  catchRing.rotation.x = -pi / 2
  catchRing.visible = false
  scene.add(catchRing)
  const catchCore = new T.Mesh(
    new T.RingGeometry(0.16, 0.32, 24),
    new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide, transparent: true, opacity: 0.7, depthWrite: false }),
  )
  catchCore.rotation.x = -pi / 2
  catchCore.visible = false
  scene.add(catchCore)

  // EA Cricket 07 style 3D hitting arc group — exact 0.26 rad half-angle matching radar() 1:1!
  const hitArc = new T.Group()
  const wedgeGeo = new T.CircleGeometry(14, 24, pi / 2 - 0.26, 0.52)
  wedgeGeo.rotateX(-pi / 2)
  const wedgeMat = new T.MeshBasicMaterial({
    color: 0xbfff40,
    transparent: true,
    opacity: 0.2,
    side: T.DoubleSide,
    depthWrite: false,
  })
  const wedge = new T.Mesh(wedgeGeo, wedgeMat)
  hitArc.add(wedge)

  const rimGeo = new T.RingGeometry(13.65, 14.08, 28, 1, pi / 2 - 0.26, 0.52)
  rimGeo.rotateX(-pi / 2)
  const rimMat = new T.MeshBasicMaterial({
    color: 0xbfff40,
    transparent: true,
    opacity: 0.78,
    side: T.DoubleSide,
    depthWrite: false,
  })
  const arcRim = new T.Mesh(rimGeo, rimMat)
  hitArc.add(arcRim)

  const innerGeo = new T.RingGeometry(7.2, 7.45, 24, 1, pi / 2 - 0.28, 0.56)
  innerGeo.rotateX(-pi / 2)
  const innerRim = new T.Mesh(innerGeo, rimMat)
  hitArc.add(innerRim)

  const assist = new T.Mesh(
    new T.PlaneGeometry(0.09, 13.8),
    new T.MeshBasicMaterial({ color: 0xc0ff3f, transparent: true, opacity: 0.9, depthWrite: false }),
  )
  assist.rotation.order = 'YXZ'
  assist.rotation.x = -pi / 2
  assist.position.set(0, 0.008, -6.9)
  hitArc.add(assist)

  const loftArcGeo = new T.BufferGeometry()
  const loftArcMat = new T.LineBasicMaterial({ color: 0xffc83d, transparent: true, opacity: 0.92 })
  const loftArc = new T.Line(loftArcGeo, loftArcMat)
  loftArc.visible = false
  hitArc.add(loftArc)

  // Subtle crease floor guide showing lateral shuffle track
  const creaseGuide = new T.Mesh(
    new T.PlaneGeometry(1.5, 0.055),
    new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.38, depthWrite: false }),
  )
  creaseGuide.rotation.x = -pi / 2
  creaseGuide.position.set(0, 0.025, strikerZ + 0.55)
  scene.add(creaseGuide)

  scene.add(hitArc)

  const trail = new T.Line(
    new T.BufferGeometry(),
    new T.LineBasicMaterial({ color: 0xffffdc, transparent: true, opacity: 0.75 }),
  )
  scene.add(trail)

  const marker = new T.Mesh(
    new T.RingGeometry(0.36, 0.44, 38),
    new T.MeshBasicMaterial({ color: 0x1a3418, side: T.DoubleSide, transparent: true, opacity: 0.92 }),
  )
  marker.rotation.x = -pi / 2
  scene.add(marker)

  let bat,
    non,
    def,
    ump,
    prevKey = '',
    lastJumbo = ''

  // Live 3D Captains Coin Toss group (two captains + match referee + stamped gold coin)
  const tossGroup = new T.Group()
  tossGroup.visible = false
  scene.add(tossGroup)
  const makeCoinFace = (letter, ring) => {
    const c = document.createElement('canvas')
    c.width = 256
    c.height = 256
    const ctx = c.getContext('2d')
    const grad = ctx.createRadialGradient(108, 96, 18, 128, 128, 126)
    grad.addColorStop(0, '#fff2ad')
    grad.addColorStop(0.55, '#f4c542')
    grad.addColorStop(1, '#b88214')
    ctx.fillStyle = grad
    ctx.beginPath()
    ctx.arc(128, 128, 124, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = ring
    ctx.lineWidth = 10
    ctx.beginPath()
    ctx.arc(128, 128, 102, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#5c3c00'
    ctx.font = '900 112px Georgia, serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(letter, 128, 134)
    const tex = new T.CanvasTexture(c)
    tex.colorSpace = T.SRGBColorSpace
    return new T.MeshStandardMaterial({ map: tex, metalness: 0.78, roughness: 0.24 })
  }
  const coinRim = new T.MeshStandardMaterial({ color: 0xe3b130, metalness: 0.9, roughness: 0.22 })
  const coinGeo = new T.CylinderGeometry(0.078, 0.078, 0.018, 32)
  const tossCoin = new T.Mesh(coinGeo, [coinRim, makeCoinFace('H', '#8d6209'), makeCoinFace('T', '#8d6209')])
  tossCoin.castShadow = true
  tossGroup.add(tossCoin)
  let tossState = null
  let tossKey = ''
  let capA = null, capB = null, tossRef = null

  // Live 3D Golden Trophy Lift & Presentation Podium ceremony
  const ceremonyGroup = new T.Group()
  ceremonyGroup.visible = false
  scene.add(ceremonyGroup)
  const goldMat = new T.MeshStandardMaterial({ color: 0xf4c542, metalness: 0.92, roughness: 0.16 })
  const darkGold = new T.MeshStandardMaterial({ color: 0xc28f1b, metalness: 0.85, roughness: 0.25 })
  const podiumNavy = new T.MeshStandardMaterial({ color: 0x0e213c, roughness: 0.45, metalness: 0.15 })
  // Presentation podium
  const podBase = new T.Mesh(new T.BoxGeometry(3.8, 0.36, 1.9), podiumNavy)
  podBase.position.set(0, 0.18, 0)
  podBase.castShadow = true
  ceremonyGroup.add(podBase)
  const podTrim = new T.Mesh(new T.BoxGeometry(3.88, 0.06, 1.98), goldMat)
  podTrim.position.set(0, 0.37, 0)
  ceremonyGroup.add(podTrim)
  // Sculpted golden Championship Trophy Cup on a sleek stand
  const trophyObj = new T.Group()
  const stand = new T.Mesh(new T.CylinderGeometry(0.42, 0.48, 0.72, 24), podiumNavy)
  stand.position.set(0, 0.74, 0.46)
  trophyObj.add(stand)
  const standRim = new T.Mesh(new T.CylinderGeometry(0.45, 0.45, 0.06, 24), goldMat)
  standRim.position.set(0, 1.11, 0.46)
  trophyObj.add(standRim)
  const cupBase = new T.Mesh(new T.CylinderGeometry(0.24, 0.3, 0.14, 24), darkGold)
  cupBase.position.set(0, 1.21, 0.46)
  trophyObj.add(cupBase)
  const stem = new T.Mesh(new T.CylinderGeometry(0.08, 0.14, 0.36, 18), goldMat)
  stem.position.set(0, 1.46, 0.46)
  trophyObj.add(stem)
  const bowl = new T.Mesh(new T.CylinderGeometry(0.32, 0.12, 0.48, 28), goldMat)
  bowl.position.set(0, 1.84, 0.46)
  bowl.castShadow = true
  trophyObj.add(bowl)
  const bowlRim = new T.Mesh(new T.TorusGeometry(0.32, 0.032, 12, 28), goldMat)
  bowlRim.rotation.x = pi / 2
  bowlRim.position.set(0, 2.08, 0.46)
  trophyObj.add(bowlRim)
  for (const sx of [-1, 1]) {
    const handle = new T.Mesh(new T.TorusGeometry(0.15, 0.025, 10, 18, pi), goldMat)
    handle.position.set(sx * 0.28, 1.85, 0.46)
    handle.rotation.z = sx > 0 ? -pi / 2 : pi / 2
    trophyObj.add(handle)
  }
  ceremonyGroup.add(trophyObj)

  let ceremonyState = null
  let ceremonyKey = ''
  let ceremonyPlayers = []

  function setCeremony(state) {
    ceremonyState = state
    if (!state) {
      ceremonyGroup.visible = false
      actors.visible = !tossState
      return
    }
    const { winnerTeam, trophyName = 'CHAMPIONS' } = state
    const k = [winnerTeam.id, !!winnerTeam.whites, winnerTeam.code].join(':')
    if (k !== ceremonyKey) {
      ceremonyKey = k
      for (const p of ceremonyPlayers) {
        p.disposed = true
        p.rig?.kit.skeleton.dispose()
        ceremonyGroup.remove(p.root)
      }
      ceremonyPlayers = []
      const spots = [
        [0, 0.4, -0.35],
        [-1.08, 0.4, -0.42],
        [1.08, 0.4, -0.42],
        [-1.95, 0, -0.82],
        [1.95, 0, -0.82],
      ]
      spots.forEach(([x, y, z], i) => {
        const p = new Player(winnerTeam, i, 'field', false, i === 0)
        p.root.position.set(x, y, z)
        p.root.rotation.y = pi - x * 0.14
        p.root.traverse((o) => { o.castShadow = true })
        ceremonyGroup.add(p.root)
        ceremonyPlayers.push(p)
      })
    }
    env.updateJumbo(winnerTeam.name.toUpperCase(), trophyName.toUpperCase(), 'CHAMPIONS!')
    ceremonyGroup.visible = true
    tossGroup.visible = false
    actors.visible = false
    monitor.hidden = true
    marker.visible = false
    hitArc.visible = false
    loftArc.visible = false
    ball.visible = false
    outline.visible = false
  }

  function drawCeremony(st) {
    const time = st.clock || 0
    // Subtle celebratory lift motion on the golden trophy cup
    trophyObj.position.y = Math.sin(time * 2.1) * 0.04
    trophyObj.rotation.y = Math.sin(time * 0.65) * 0.18
    const modes = ['coinwin', 'roar', 'jump', 'highfive', 'clap']
    ceremonyPlayers.forEach((p, i) => {
      p.pose({ time, celeb: modes[i % modes.length], celebPhase: time + i * 0.65 })
    })
    const sway = Math.sin(time * 0.32) * 1.15
    cam.position.set(sway, 1.82 + Math.sin(time * 0.4) * 0.12, 5.25)
    cam.lookAt(0, 1.38, -0.1)
    cam.fov = 38
    cam.updateProjectionMatrix()
    monitor.hidden = true
    if (profile === profiles.Cinematic && !effectFailed) {
      try {
        postFX ??= television(renderer)
        postFX.draw(scene, cam)
      } catch {
        effectFailed = true
        postFX?.dispose()
        postFX = null
      }
    }
    if (!postFX) renderer.render(scene, cam)
  }

  function setToss(state) {
    tossState = state
    if (!state) {
      tossGroup.visible = false
      actors.visible = true
      return
    }
    const { me, them } = state
    const k = [me.id, them.id, !!me.whites].join(':')
    if (k !== tossKey) {
      tossKey = k
      for (const p of [capA, capB, tossRef]) {
        if (!p) continue
        p.disposed = true
        p.rig?.kit.skeleton.dispose()
        tossGroup.remove(p.root)
      }
      capA = new Player(me, 0, 'field', false, false)
      capB = new Player(them, 0, 'field', false, false)
      tossRef = new Player(me, 0, 'ump', false, false)
      for (const p of [capA, capB, tossRef]) {
        p.root.traverse((o) => { o.castShadow = true })
        tossGroup.add(p.root)
      }
    }
    capA.root.position.set(-0.88, 0, 0)
    capA.root.rotation.y = -pi / 2 + 0.18
    capB.root.position.set(0.88, 0, 0)
    capB.root.rotation.y = pi / 2 - 0.18
    tossRef.root.position.set(0, 0, -0.82)
    tossRef.root.rotation.y = pi
    tossGroup.visible = true
    actors.visible = false
    monitor.hidden = true
    marker.visible = false
    hitArc.visible = false
    loftArc.visible = false
    ball.visible = false
    outline.visible = false
  }

  function drawToss(st) {
    const t = st.t || 0
    const time = st.clock || 0
    const stage = st.stage || 'idle'
    env.updateJumbo(st.me.code + ' VS ' + st.them.code, 'AT THE TOSS', (st.venueName || 'POWERPLAY').toUpperCase())
    const flipDur = 1.75
    const u = stage === 'flip' ? clamp(t / flipDur) : stage === 'result' ? 1 : 0
    const isHeads = st.face !== 'TAILS'
    const homeWon = st.winner === 0

    if (stage === 'idle') {
      capA.pose({ time, celeb: 'coinready', celebPhase: time })
      capB.pose({ time, celeb: 'coinwatch', celebPhase: time })
      tossRef.pose({ time, signal: '' })
      tossRef.root.rotation.y = pi
      tossCoin.position.set(-0.41, 1.32 + Math.sin(time * 3.2) * 0.015, 0.10)
      tossCoin.rotation.set(0.2, time * 1.4, 0)
    } else if (stage === 'flip') {
      const flick = u < 0.18
      capA.pose({ time, celeb: flick ? 'coinflick' : 'coinwatch', celebPhase: time })
      capB.pose({ time, celeb: 'coinwatch', celebPhase: time })
      tossRef.pose({ time, signal: '' })
      tossRef.root.rotation.y = pi
      const arcY = 1.34 + 1.95 * (4 * u * (1 - u)) - 0.12 * u
      const driftX = -0.36 * (1 - u) + 0.04 * Math.sin(u * pi)
      tossCoin.position.set(driftX, Math.max(0.06, arcY), 0.10 * (1 - u))
      const spinTurns = 7 * pi * 2
      const finalRx = isHeads ? 0 : pi
      tossCoin.rotation.set(u < 0.98 ? u * spinTurns + finalRx : finalRx, u * pi * 2, Math.sin(u * pi) * 0.22)
    } else {
      capA.pose({ time, celeb: homeWon ? 'coinwin' : 'coinwatch', celebPhase: time })
      capB.pose({ time, celeb: !homeWon ? 'coinwin' : 'coinwatch', celebPhase: time })
      tossRef.pose({ time, celeb: 'coinpoint', celebPhase: time })
      tossRef.root.rotation.y = homeWon ? pi + 0.62 : pi - 0.62
      tossCoin.position.set(0, 0.032, 0.05)
      tossCoin.rotation.set(isHeads ? 0 : pi, 0.4, 0)
    }

    // Broadcast pitchside orbit camera framing captains, referee, and coin arc!
    const sway = Math.sin(time * 0.35) * 0.28
    const coinLift = stage === 'flip' ? 4 * u * (1 - u) : 0
    const camPos = stage === 'result'
      ? v(0.22 + sway * 0.45, 1.56, 4.45)
      : v(sway, 1.52 + coinLift * 0.28, 5.15 - coinLift * 0.15)
    const look = stage === 'flip'
      ? v(tossCoin.position.x * 0.25, 1.35 + coinLift * 0.85, 0)
      : v(0, 1.02, -0.1)
    cam.position.copy(camPos)
    cam.lookAt(look)
    cam.fov = 39
    cam.updateProjectionMatrix()
    monitor.hidden = true
    if (profile === profiles.Cinematic && !effectFailed) {
      try {
        postFX ??= television(renderer)
        postFX.draw(scene, cam)
      } catch {
        effectFailed = true
        postFX?.dispose()
        postFX = null
      }
    }
    if (!postFX) renderer.render(scene, cam)
  }

  function roster(batting, bowling, s) {
    const id = [
      batting.id,
      bowling.id,
      batting.order.join('-'),
      bowling.order.join('-'),
      s.bowler,
      batting.whites,
      batting.kit,
      batting.code,
      bowling.code,
      batting.players[s.striker],
      bowling.players[s.bowler],
      s.striker,
      s.partner,
      Math.floor(s.balls / 6) % 5,
    ].join()
    if (id === prevKey) return
    prevKey = id
    ball.material.color.setHex(batting.whites ? 0xb51226 : 0xf7f5ef)
    ball.material.emissive.setHex(batting.whites ? 0x240207 : 0x30302b)
    seam.material.color.setHex(batting.whites ? 0xf2d194 : 0x9b1f24)
    for (const player of [bat,non,...(def || [])]) {
      if (!player) continue
      player.disposed = true
      player.rig?.kit.skeleton.dispose()
    }
    for (const p of actors.children)
      p.traverse((o) => {
        if (o.material?.map) {
          o.material.map.dispose()
          o.material.dispose()
          o.geometry.dispose()
        }
      })
    actors.clear()
    const make = (team, n, role, shadowCast = true) => {
      const isBowler = role === 'field' && n === s.bowler
      const mirror =
        role === 'bat'
          ? team.xi[n].hand === 'L'
          : isBowler && ['pl', 'sla', 'lws'].includes(team.xi[n].style)
      let p = new Player(team, n, role, mirror, isBowler)
      actors.add(p.root)
      p.root.traverse((o) => (o.castShadow = shadowCast))
      p.pose()
      return p
    }
    bat = make(batting, s.striker, 'bat')
    non = make(batting, s.partner, 'bat')
    const ids = bowling.xi.map((_, i) => i).filter((i) => i !== s.bowler && i !== bowling.keeper)
    def = [bowling.keeper, ...ids, s.bowler].map((n, i) =>
      make(bowling, n, i === 0 ? 'keep' : 'field', i <= 2 || i === 10),
    )
    ump = make(bowling, 0, 'ump')
    ump.root.position.set(-0.16, 0, -11.8)
    ump.root.rotation.y = pi
  }

  const easeWeight = (p) => clamp((p - 0.24) * 1.68)

  function draw(liveGame) {
    if (ceremonyState) return drawCeremony(ceremonyState)
    if (tossState) return drawToss(tossState)
    const g = reviewFrame(liveGame)
    const { phase, clock, shot, res, delivery: d, time, batting, progress: p, post, replay } = g
    const run = phase === 'run',
      flight = phase === 'flight',
      hit = phase === 'hit' || phase === 'result',
      live = flight || hit,
      following = hit && (!res.miss || res.byes)

    // Update stadium wear (side-aware footmarks), ball aging/scuff visual, fluttering wind flags & Jumbotron
    env.setWear(g.wear || 0, g.wearOver ?? g.wear ?? 0, g.wearAround ?? g.wear ?? 0)
    const bAge = clamp(g.ballAge || 0, 0, 1)
    ball.material.roughness = 0.22 + bAge * 0.42
    if (batting?.whites) {
      ball.material.color.setHex(0xb51226).lerp(new T.Color(0x521218), bAge * 0.55)
    } else {
      ball.material.color.setHex(0xf7f5ef).lerp(new T.Color(0xc2b89f), bAge * 0.45)
    }
    const wSpd = Math.max(4, windState.speed || 8)
    for (const f of env.flagPoles) {
      f.holder.rotation.y = (windState.angle || 0) + Math.sin(time * (1.8 + wSpd * 0.14)) * (0.1 + wSpd * 0.008)
      f.cloth.scale.x = 0.78 + Math.min(0.45, wSpd * 0.02)
      f.cloth.rotation.y = Math.sin(time * (4.5 + wSpd * 0.22)) * 0.22
    }
    // Scrolling LED boundary ribbon (subtle TV broadcast motion)
    if (env.scrollLed) env.scrollLed(0.016)
    // Animate rain/drizzle streaks on humid/overcast days (hidden in Eco profile)
    if (rainLines.visible && profile !== profiles.Eco) {
      const rp = rainGeo.attributes.position.array
      for (let i = 0; i < rainCount; i++) {
        rp[i * 6 + 1] -= 0.72
        rp[i * 6 + 4] -= 0.72
        if (rp[i * 6 + 1] < 0.2) {
          const ry = 22 + Math.random() * 5
          rp[i * 6 + 1] = ry
          rp[i * 6 + 4] = ry - 1.15
        }
      }
      rainGeo.attributes.position.needsUpdate = true
    }
    // Dust puff burst on bounce for dusty/dry pitches
    if (flight && g.bounced && !dustFired && ['dusty', 'dry'].includes(g.pitchType)) {
      dustFired = true
      spawnDust(d.x, d.bounce)
    }
    if (phase === 'ready') dustFired = false
    for (const pf of dustPuffs) {
      if (pf.age < 0.9) {
        pf.age += 0.02
        pf.mesh.position.x += pf.vx * 0.02
        pf.mesh.position.z += pf.vz * 0.02
        pf.mesh.position.y = 0.04 + pf.age * 0.22
        pf.mesh.scale.setScalar(1 + pf.age * 2.2)
        pf.mesh.material.opacity = Math.max(0, 0.42 * (1 - pf.age / 0.9))
      } else {
        pf.mesh.material.opacity = 0
      }
    }
    const jKey = g.jumboText || ''
    if (jKey && jKey !== lastJumbo) {
      lastJumbo = jKey
      const [a, b, c] = jKey.split('|')
      env.updateJumbo(a || '', b || '', c || '')
    }

    const runP = run ? clamp(clock / 1.6) : live ? 1 : 0
    const fp = flight ? Math.min(1, p) : hit ? 1 : 0
    const creaseX = g.creaseX || 0

    // EA Cricket 07 3D Hitting Arc anchored at live batter creaseX
    const showArc = batting && !g.purist && !replay && (phase === 'ready' || run || (flight && fp < 0.5 && !shot))
    hitArc.visible = creaseGuide.visible = showArc
    if (showArc) {
      const fade = flight ? clamp(1 - fp * 2) : 1
      wedgeMat.opacity = 0.16 * fade
      rimMat.opacity = 0.74 * fade
      assist.material.opacity = 0.9 * fade
      loftArcMat.opacity = 0.92 * fade
      const arcColor = g.blockPreview ? 0x4be1ff : g.loftPreview ? 0xffc83d : 0xbfff40
      wedgeMat.color.setHex(arcColor)
      rimMat.color.setHex(arcColor)
      assist.material.color.setHex(arcColor)
      hitArc.position.set(creaseX, 0.032, strikerZ)
      hitArc.rotation.y = -strokeFit(g.selection, null, g.angle, g.hand).angle
      hitArc.scale.setScalar(g.blockPreview ? 0.36 : (g.loftPreview ? 1.25 : 1) * (1 + ((g.power ?? 100)-100)*0.007))
      loftArc.visible = !!g.loftPreview && !g.blockPreview
      if (loftArc.visible) {
        const pts = []
        // End right at the outer arc rim (14m * 1.25 scale = 17.5m ground reach) so loft arc aligns strictly with ground wedge!
        for (let i = 0; i <= 20; i++) {
          const f = i / 20
          const dist = f * 14
          const elev = Math.sin(f * pi) * 4.4
          pts.push(v(0, 0.42 + elev, -dist))
        }
        loftArcGeo.setFromPoints(pts)
        loftArc.frustumCulled = false
      }
    }

    const chosenFoot = shot?.foot || (batting ? g.foot : 'auto')
    const foot = chosenFoot && chosenFoot !== 'auto' ? chosenFoot :
      lengthZone(d?.bounce) === 'short' ? 'back' : 'front'
    const preview = !shot && !replay && batting && g.selection !== 'ground' ? g.selection : ''
    const clip = preview || shot?.style || (shot?.advance ? 'advance' : shot?.type === 2 ? 'block' :
      shot?.type === 1 ? 'loft' : Math.abs(shot?.angle ?? g.angle) > 1.07 ? 'pull' : 'drive')
    const { clock: clipTime, swing: shotP } = strokePhase(fp, post, shot, hit)
    const manual = batting && g.runner && following
    const runs = manual
      ? runnerAt(g.runner, post)
      : following && res.runs > 0 && res.runs < 4
        ? clamp((post - 0.3) / Math.max(0.8, res.duration - 0.3)) * res.runs
        : 0
    const moving = following && phase === 'hit' && post < res.duration && runs % 1 > 0.001
    const u = runs % 2 > 1 ? 2 - (runs % 2) : runs % 2
    const plant = shot?.advance && hit && (res.out === 'Stumped' || res.stumpMissed)
      ? 1 - clamp((post - 1.1) / 0.5) * (res.stumpMissed ? 1 : 0)
      : clamp((fp - 0.62) * 3.1) * (1 - clamp((post - 0.26) / 0.38))
    const footPush = shot?.advance ? 0.62 : foot === 'back' ? -0.11 : 0.13

    bat.root.rotation.y = runs % 2 > 1 !== !!(manual && g.runner.returning && !replay) ? pi : 0
    bat.root.position.set(
      creaseX - 0.285 * g.hand + Math.min(1, runs * 6) * (0.75 + 0.285 * g.hand - creaseX),
      0,
      9.46 - u * 18.8 - (moving ? 0 : footPush * plant),
    )
    const nonSide = -g.arm * (g.around ? -1 : 1)
    non.root.position.set(1.74 * nonSide + u * (-1.74 * nonSide - 0.85), 0, -9.35 + u * 18.66)
    non.root.rotation.y = pi + bat.root.rotation.y

    const dt = clamp((time - lastDrawTime) || 0.016, 0, 0.08)
    lastDrawTime = time
    // No distracting sky fireworks on routine balls: let the 3D player celebrations own the moment.
    if (profile.shadows) stepFireworks(dt)

    const actionTime = phase === 'result' ? Math.max(res.duration, g.actionTime || 0) + clock : Math.max(post, g.actionTime || 0)
    const isResult = phase === 'result' && !replay && !!res
    const decided = hit && !g.appeal && !g.review && (phase === 'result' || (post >= decisionTime(res) &&
      (res.out !== 'Caught' || g.sounded || replay)))
    const isWicketCeleb = decided && !replay && !!res.out
    if (profile.shadows && !reducedMotion) {
      env.cheer(decided && !replay && (res.out || res.runs >= 4) && (!isResult || clock < 1.8))
    }
    const isMilestoneCeleb = isResult && !!g.milestone
    const isSixCeleb = isResult && !res.out && !res.overthrow && res.runs === 6
    const isFourCeleb = isResult && !res.out && !res.overthrow && !res.byes && res.runs === 4
    const batCeleb = isMilestoneCeleb
      ? (g.milestone >= 100 ? 'batraise100' : 'batraise')
      : isWicketCeleb
        ? 'walkoff'
        : isSixCeleb || isFourCeleb
          ? 'fistpump'
          : ''
    if (isWicketCeleb && phase === 'result') {
      // Dismissed batter trudges slowly off toward the pavilion
      const off = clamp(clock * 0.85, 0, 2.8)
      bat.root.position.x += off
      bat.root.rotation.y = -pi / 2
    }
    if (isMilestoneCeleb) {
      // Non-striker jogs down the pitch to meet and congratulate the batter!
      const greet = clamp(clock * 0.72, 0, 1)
      non.root.position.z += (strikerZ - 2.35 - non.root.position.z) * greet
      non.root.position.x += (creaseX + 0.55 - non.root.position.x) * greet
      non.root.rotation.y = Math.atan2(non.root.position.x - bat.root.position.x, non.root.position.z - bat.root.position.z)
    }
    const nonCeleb = isMilestoneCeleb
      ? (clock > 1.3 ? 'highfive' : 'clap')
      : isSixCeleb || isFourCeleb
        ? 'clap'
        : ''

    const padBlock = hit ? res.contact === 'pad' :
      flight && shot && (batting ? g.padBlock : contactModel(d, shot, 1).padBlock)
    const runDive = manual && g.runner.diving ? clamp((g.runner.diveTimer || 0) / 0.48, 0.25, 1) : 0
    bat.pose({
      time,
      run: moving ? 1 : isWicketCeleb && phase === 'result' && clock * 0.85 < 2.8 ? 0.55 : 0,
      dive: runDive,
      swing: shotP,
      clip: live ? clip : 'stance',
      clipTime,
      angle: (shot?.angle || 0) * g.hand,
      type: shot?.type,
      style: shot?.style || '',
      foot,
      plant,
      padBlock: padBlock ? clamp((fp - 0.64) / 0.32) * (1 - clamp((post - 0.32) / 0.36)) : 0,
      strikeZ: strikerZ - bat.root.position.z + 0.11,
      reach: clamp(((d?.at[0] || 0) - creaseX) * g.hand + 0.285, -0.69, 1.08),
      load: easeWeight(fp),
      height: d?.at[1],
      celeb: batCeleb,
    })
    non.pose({
      time,
      run: moving ? 1 : isMilestoneCeleb && clock < 1.25 ? 0.65 : 0,
      dive: runDive,
      celeb: nonCeleb,
      celebPhase: 0.4,
    })

    // Ball & luminous trail. Boundaries and misses keep rolling/flying through the result phase.
    const points = []
    const ext = hit && res?.extended
    const ballT = post
    if (hit) {
      for (let i = 7; i >= 0; i--) points.push(v(...res.position(Math.max(0, ballT - i * 0.017))))
    } else if (flight) {
      for (let i = 7; i >= 0; i--) points.push(v(...d.pos(Math.max(0, fp - i * 0.014))))
    }
    const ballOn = live && !(ext && ballT >= (res.endTime ?? res.duration)) &&
      !(hit && post >= res.keeperTime) && !(decided && res.out === 'Caught') && !(hit && phase === 'result' && !ext)
    ball.visible = shadow.visible = trail.visible = ballOn
    if (g.purist && !replay) trail.visible = false
    if (live) {
      ball.position.copy(points[points.length - 1])
      const spinScale = d.rpm * 2*pi/60
      const rotation = flight ? fp*d.flight*spinScale : d.flight*spinScale + post*spinScale*0.6
      const tilt = (d.spin ? 0.65 : 0.12)*(d.seamAxis || 1)
      ball.quaternion.setFromAxisAngle(v(1,0,tilt).normalize(), rotation)
      shadow.position.set(ball.position.x, 0.019, ball.position.z)
      shadow.material.opacity = clamp(0.5 - ball.position.y * 0.04, 0.08, 0.48)
      trail.geometry.setFromPoints(points)
      trail.material.opacity = flight ? 0.34 : 0.26
      trail.material.color.setHex(decided && res.runs >= 4 && !res.out ? 0xe7ff9e : 0xf7f3e4)
      trail.frustumCulled = false
    }

    // Bounce dust puff VFX
    if (flight && d && Math.abs(d.pos(fp)[2] - d.bounce) < 1.25 && d.pos(fp)[1] < 0.35) {
      const f = clamp(1 - Math.abs(d.pos(fp)[2] - d.bounce) / 1.25)
      dust.position.set(d.x, 0.024, d.bounce)
      dust.scale.setScalar(0.8 + (1 - f) * 2.4)
      dust.material.opacity = f * 0.55
    } else {
      dust.material.opacity = 0
    }

    // Bat sweet-spot spark ring
    if (profile.shadows && !reducedMotion && following && post < 0.32 && (res?.quality || 0) > 0.6) {
      const f = post / 0.32
      spark.position.set(d.at[0], d.at[1], strikerZ - 0.1)
      spark.lookAt(cam.position)
      spark.scale.setScalar(0.6 + f * 3.1)
      spark.material.opacity = (1 - f) * 0.52
      spark.material.color.setHex(res.quality > 0.84 ? 0xbeff43 : 0xffe07a)
    } else {
      spark.material.opacity = 0
    }

    // The ball clock stops at a run-out. The bails still have to land.
    const wicketAge = hit && (res.closeReturn || ['Run out','Bowled','Stumped'].includes(res.out))
      ? Math.max(0, actionTime - decisionTime(res)) : 0
    const broken = clamp(wicketAge * 2.5)
    bails.forEach((b, index) => {
      const sign = b.name === 'bail1' ? 1 : -1
      const i = index % 2
      const launch = 2.4 + 0.5*i
      const land = (launch + Math.sqrt(launch*launch + 2 * gravity * 0.708)) / gravity
      const u = sign === Math.sign(res?.targetZ ?? wicketZ) ? Math.min(land, wicketAge) : 0
      b.position.set(
        (i ? 1 : -1)*(0.05 + u*(0.92 + i*0.18)),
        0.738 + u*(launch - gravity*u/2),
        sign * (wicketZ + u*(1.45 + i*0.46)),
      )
      b.rotation.set(u*9.2, u*13, u*5.8)
    })
    env.stumpsBat.forEach(({ mesh: st, baseX }, i) => {
      const tilt = hit && res.out === 'Bowled'
        ? broken * (Math.abs(baseX - d.stumps[0]) < 0.055 ? 1.18 : 0.18)
        : hit && res.out === 'Stumped'
          ? broken * (i === 1 ? 0.28 : 0.12)
          : 0
      st.rotation.set(tilt, 0, (1 - i) * tilt * 0.3)
      st.position.set(0, 0.357, 0).applyQuaternion(st.quaternion).add(v(baseX, 0.01, wicketZ))
    })

    // Umpire broadcast signals on results
    let umpSignal = ''
    if (decided) {
      if (res.out) umpSignal = 'out'
      else if (res.wide) umpSignal = 'wide'
      else if (res.noBall) umpSignal = 'noball'
      else if (res.overthrow) umpSignal = res.overthrowBoundary ? 'four' : ''
      else if (res.runs === 6) umpSignal = 'six'
      else if (res.runs === 4) umpSignal = 'four'
    }
    ump.pose({ time, signal: umpSignal })

    const ballPos = ball.position
    const isCatch = res?.out === 'Caught' && res?.fielder >= 0
    const celebCenter = isCatch
      ? v(...res.position(res.pickup))
      : res?.out === 'Run out' || res?.out === 'Stumped'
        ? v(0, 0, 7.6)
        : v(g.arm * (g.around ? -1 : 1) * 0.85, 0, -5.2)
    const pickupPoint = following ? v(...res.position(res.pickup)) : null
    const huddleModes = ['highfive', 'roar', 'jump', 'highfive', 'airplane', 'jump', 'clap', 'roar', 'highfive']
    for (let i = 0; i < def.length; i++) {
      const player = def[i],
        root = player.root,
        [x, z] = field[i]
      root.position.set(i === 0 ? 0.66 * g.hand : x, 0, z)
      root.rotation.y = Math.atan2(x, z - 9)
      const cPhase = i * 0.73
      if (i === 10) {
        root.rotation.y = pi
        const bowlSide = g.arm * (g.around ? -1 : 1)
        root.position.set(bowlSide * (1.04 + fp * 0.63), 0, -9 - (1 - runP) * (g.pace ? 11.2 : 5.8) + fp * 2.1)
        if (isWicketCeleb && !following) {
          // Bowler turns inward toward the huddle / stumps and roars or runs airplane!
          const rush = phase === 'result' ? clamp(clock * 0.9, 0, 1) : clamp((post - 0.25) * 0.8, 0, 0.75)
          root.position.lerp(celebCenter.clone().add(v(0, 0, isCatch ? -1.4 : 0.0)), rush * (isCatch ? 0.92 : 0.65))
          root.rotation.y = Math.atan2(root.position.x - celebCenter.x, root.position.z - celebCenter.z) + (isCatch ? 0 : Math.sin(time * 2.1) * 0.35)
        } else if (isMilestoneCeleb) {
          root.rotation.y = Math.atan2(root.position.x - bat.root.position.x, root.position.z - bat.root.position.z)
        }
        const bowlCeleb = isWicketCeleb
          ? (isCatch ? (phase === 'result' && clock > 1.0 ? 'highfive' : 'airplane') : (phase === 'result' && clock > 1.1 ? 'roar' : 'airplane'))
          : isMilestoneCeleb
            ? 'clap'
            : isSixCeleb
              ? 'disappointed'
              : ''
        const bInfo = g.bowler || {}
        const bName = String(bInfo.name || '').toLowerCase()
        const bSt = bInfo.style || 'pf'
        const bHash = bName.split('').reduce((h, ch) => h + ch.charCodeAt(0), 0)
        const bowlStyle =
          /malinga|malingah|bumrah|boomrah|pathirana/.test(bName) ? 'sling'
          : /lea|lee|starc|stark|akhtar|aktar|johnson|jonsen|archer|archar|nortje/.test(bName) ? 'express'
          : /anderson|andersan|khan|khann|steyn|styne|cummins|kummins|hazlewood|hazelwood|vaas|pollock/.test(bName) ? 'roundarm'
          : /kuldeep|shamsi|hogg|adams/.test(bName) ? 'chinaman'
          : bSt === 'lws' ? 'chinaman'
          : bSt === 'leg' ? 'legspin'
          : bSt === 'sla' ? (bHash % 2 === 0 ? 'dart' : 'offspin')
          : bSt === 'off' || bSt === 'ob' ? 'offspin'
          : (['higharm', 'skiddy', 'express', 'windmill', 'roundarm', 'sling'][bHash % 6])
        player.pose({
          time,
          run: run ? (g.pace ? 1 : 0.7) : flight ? 0.56 : isWicketCeleb && phase !== 'result' ? 0.8 : 0,
          stride: run ? stridePhase(clock) : null,
          bowl: run && runP > 0.68 ? (runP - 0.68) * 1.9 : flight ? 0.57 + Math.min(0.64, fp * 1.2) : -1,
          pace: g.pace ? 1 : 0,
          bowlStyle,
          celeb: bowlCeleb,
          celebPhase: cPhase,
        })
      } else if (!following) {
        let gloveHeight = 0.64
        if (i === 0 && d && (flight || hit)) {
          const grab = clamp((fp - 0.66) * 2.05)
          const take = hit && res.keeperTime ? clamp(post / res.keeperTime) : 0
          const glove = take ? d.point(keeperZ) : d.at
          const stumping = hit && res.out === 'Stumped' ? clamp((post-res.keeperTime)/(res.wicketTime-res.keeperTime)) : 0
          root.position.z += (wicketZ+0.36-root.position.z)*stumping
          const x = (d.at[0] + (glove[0] - d.at[0])*take)*(1-stumping)
          root.position.x += (clamp(x, -1.92, 1.92) - root.position.x) * (grab + (1 - grab) * take)
          gloveHeight += (clamp(glove[1], 0.18, 2.02) - gloveHeight) * take
          gloveHeight += (0.71-gloveHeight)*stumping
        }
        if (isWicketCeleb) {
          // Teammates sprint inward to mob the bowler around a lively circle
          const rushBase = phase === 'result' ? clamp(clock * (0.72 + (i % 3) * 0.14), 0, 0.94) : clamp((post - 0.25) * 0.55, 0, 0.55)
          const ringA = (i / 10) * pi * 2 + 0.3
          const rad = i < 5 ? 1.55 : 2.85
          const huddleSpot = celebCenter.clone().add(v(Math.cos(ringA) * rad, 0, Math.sin(ringA) * rad))
          root.position.lerp(huddleSpot, rushBase)
          root.rotation.y = Math.atan2(root.position.x - celebCenter.x, root.position.z - celebCenter.z)
        } else if (isMilestoneCeleb) {
          root.rotation.y = Math.atan2(root.position.x - bat.root.position.x, root.position.z - bat.root.position.z)
        }
        const fCeleb = isWicketCeleb
          ? (phase === 'result' ? huddleModes[i % huddleModes.length] : 'airplane')
          : isMilestoneCeleb
            ? 'clap'
            : ''
        player.pose({
          time,
          run: isWicketCeleb && phase !== 'result' ? 0.85 : 0,
          catchY: !isWicketCeleb && !isMilestoneCeleb && i === 1
            ? (flight && fp > 0.78 ? 0.52 : hit && res?.edged ? 0.92 : 0.67)
            : !isWicketCeleb && !isMilestoneCeleb && i === 0 && hit && res.keeperTime ? gloveHeight : -1,
          celeb: fCeleb,
          celebPhase: cPhase,
        })
      }
      if (following) {
        const end = pickupPoint.clone(),
          from = root.position.clone()
        const dist = from.distanceTo(end)
        const chase = chaseMotion(post, res.pickup, dist, i === res.fielder)
        const step = isWicketCeleb && i !== res.fielder
          ? clamp((actionTime - decisionTime(res)) * (0.68 + (i % 3) * 0.14), 0, 0.92)
          : chase.step
        const receiver = res.throwEnd === 'bowler' ? 10 : 0
        if (i === receiver && res.throwing && res.fielder !== receiver && !isWicketCeleb) {
          const approach = clamp(post / Math.min(1.2, res.overthrowStart))
          const facing = Math.atan2(-pickupPoint.x, res.targetZ - pickupPoint.z)
          end.set(Math.sin(facing)*0.36, 0, res.targetZ + Math.cos(facing)*0.36)
          root.position.lerp(end, approach)
          root.rotation.y = facing
          player.pose({ time, catchY: 0.8 })
          continue
        }
        const ringA = (i / 10) * pi * 2 + 0.25
        const rad = i < 5 ? 1.55 : 2.75
        const targetPos = isWicketCeleb && i !== res.fielder
          ? celebCenter.clone().add(v(Math.cos(ringA) * rad, 0, Math.sin(ringA) * rad))
          : end
        root.position.lerp(targetPos, step)
        root.position.y = 0
        if (i === res.fielder && !isWicketCeleb)
          root.position.addScaledVector(from.clone().sub(end).setY(0).normalize(), 0.31 * step)
        root.rotation.y = isWicketCeleb && i !== res.fielder
          ? Math.atan2(root.position.x - celebCenter.x, root.position.z - celebCenter.z)
          : isWicketCeleb && i === res.fielder
            ? Math.atan2(root.position.x, root.position.z) + Math.sin(time * 2.2) * 0.4
            : isMilestoneCeleb
              ? Math.atan2(root.position.x - bat.root.position.x, root.position.z - bat.root.position.z)
              : Math.atan2(from.x - targetPos.x, from.z - targetPos.z)
        const throwing = i === res.fielder && res.throwing && actionTime >= res.pickup && !isWicketCeleb
        if (throwing) {
          const turn = Math.atan2(root.position.x, root.position.z - res.targetZ)
          const delta = turn - root.rotation.y
          root.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * clamp((post - res.pickup) / 0.27)
        }
        const age = actionTime - res.pickup
        const isDiving = i === res.fielder && res.diving && age > -0.34 && age < 0.34
        const followCeleb = isWicketCeleb
          ? (i === res.fielder
              ? (phase !== 'result' && post < res.pickup + 0.75 ? 'kneeslide' : 'roar')
              : (phase === 'result' ? huddleModes[i % huddleModes.length] : 'airplane'))
          : isMilestoneCeleb
            ? 'clap'
            : ''
        player.pose({
          time,
          run: !isWicketCeleb && chase.running ? 1 : (isWicketCeleb && i !== res.fielder && step < 0.78 ? 0.85 : 0),
          dive: isDiving ? clamp(1 - Math.abs(age) / (throwing ? 0.16 : 0.34)) : 0,
          throwAge: throwing ? age * 0.32 / gatherSeconds(res.byes) : -1,
          celeb: followCeleb,
          celebPhase: cPhase,
          catchY:
            !isWicketCeleb && !isMilestoneCeleb && i === res.fielder && age > -0.31 && age < 0.45
              ? age > 0.1
                ? 1.32
                : end.y
              : -1,
        })
      }
    }

    // Color-coded bowling cursor (Cricket 07 yorker/full=green, good=amber, short/bouncer=red)
    if (run && !replay && deliveryRef !== g) {
      deliveryRef = g
      const nodes = [ball, ...bails]
      for (const player of [bat, non, ...def, ump]) {
        nodes.push(player.root, ...player.root.children.filter(child => !child.isSkinnedMesh))
        if (player.rig) nodes.push(player.rig.kit.skeleton.bones[1])
      }
      tape = new DeliveryTape(nodes, profile.shadows ? 720 : 300)
    }
    if (tape && deliveryRef === liveGame && phase !== 'result' && g.review?.stage !== 'offer') {
      const cursor = run ? clock : flight ? fp : actionTime
      if (!replay) tape.capture(phase, cursor)
      else if (tape.play(phase, cursor)) {
        for (const player of [bat,non,...def]) player.rig?.sync()
        shadow.position.set(ball.position.x, 0.019, ball.position.z)
      }
    }
    const curZ = d ? d.bounce : g.length
    const curColor = lengthZone(curZ) === 'full' ? 0xbcff33 : lengthZone(curZ) === 'short' ? 0xff5a6a : 0xffd166
    target.material.color.setHex(curColor)
    targetCore.material.color.setHex(curColor)
    target.visible = targetCore.visible = marker.visible = !hit && (!g.purist || (!batting && phase === 'ready')) &&
      (!batting || run || flight) && fp < 0.94 && (!flight || d.pos(fp)[2] < d.bounce - 0.75)
    target.position.set(d ? d.x : g.line, 0.027, curZ)
    targetCore.position.set(target.position.x, 0.026, target.position.z)
    marker.position.copy(target.position)
    marker.scale.setScalar(1.12 + Math.sin(time * 5) * 0.09)

    // Bowler-only wicket-threat patch on the pitch (hidden from batter & in purist mode!)
    const showPatch = !batting && !replay && !hit && !g.purist && (phase === 'ready' || phase === 'run')
    dangerPatchFill.visible = dangerPatchRing.visible = showPatch
    if (showPatch) {
      const wp = wicketPatch({
        pace: g.pace,
        mode: g.mode,
        hand: g.hand,
        pitchType: g.pitchType || 'normal',
        around: !!g.around,
      })
      const onSpot = inWicketPatch(g.line, g.length, wp)
      const pulse = onSpot ? 1 + Math.sin(time * 8) * 0.08 : 1
      dangerPatchFill.position.set(wp.x, 0.031, wp.z)
      dangerPatchRing.position.set(wp.x, 0.032, wp.z)
      dangerPatchFill.scale.set(wp.rx * 1.45 * pulse, wp.rz * 1.25 * pulse, 1)
      dangerPatchRing.scale.set(wp.rx * 1.45 * pulse, wp.rz * 1.25 * pulse, 1)
      dangerPatchFill.material.color.setHex(onSpot ? 0xbfff3d : 0xff6b1a)
      dangerPatchFill.material.opacity = onSpot ? 0.48 : 0.38
      dangerPatchRing.material.color.setHex(onSpot ? 0xd9ff66 : 0xffe066)
      dangerPatchRing.material.opacity = onSpot ? 1.0 : 0.94
    }

    // Spin turn-direction wedge aligned with real turn math in cricket.js
    const showTurn = target.visible && !g.pace && !batting
    turnWedge.visible = showTurn
    if (showTurn) {
      const mIdx = d ? d.mode : g.mode
      const st = g.bowler?.style || 'off'
      const baseT = ['leg', 'sla'].includes(st) ? 1 : -1
      const tDir = baseT * (mIdx === 2 || mIdx === 7 ? -1 : mIdx === 1 ? 0.25 : mIdx === 4 ? -0.7 : mIdx === 6 ? 0.45 : 1)
      turnWedge.position.set(target.position.x, 0.028, curZ)
      turnWedge.rotation.y = tDir * 0.55
      turnWedge.scale.setScalar(0.8 + Math.min(0.65, Math.abs(tDir) * 0.55))
      turnWedge.material.color.setHex(curColor)
    }

    // Glowing grass ring shrinking under an open diving catch cue
    const showCatchRing = !batting && !replay && phase === 'hit' && res?.out === 'Caught' && g.catchQte === 'open'
    catchRing.visible = catchCore.visible = showCatchRing
    if (showCatchRing) {
      const start = Math.max(0.05, res.pickup - 1.15)
      const prog = clamp(((g.catchElapsed ?? post) - start) / Math.max(0.25, res.pickup - start), 0, 1)
      const sweet = prog >= 0.56
      catchRing.position.set(pickupPoint.x, 0.036, pickupPoint.z)
      catchCore.position.set(pickupPoint.x, 0.035, pickupPoint.z)
      catchRing.scale.setScalar(2.4 - prog * 1.45)
      catchRing.material.color.setHex(sweet ? 0xbcff33 : 0xff5a6a)
    }

    // Dynamic EA Cricket 07 cameras — separate saved preset for batting & bowling + height/zoom/follow!
    const preset = getCamPreset(batting, g.camera)
    const camId = preset.id
    const hOff = Number(g.camHeight) || 0
    const zOff = Number(g.camZoom) || 0
    const followBall = g.camFollow !== false
    const ease = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t))
    const zoom = ease((runP - 0.32) * 0.94 + fp * 0.94)

    let e, l, fov
    const view = shotFor(g, ballPos)
    if (renderer.domElement.dataset.view !== view) renderer.domElement.dataset.view = view
    const tracking = view === 'tracking'
    if (tracking) {
      reviewPath(d, ballPos.z, hit, post)
      if (hit && post >= 0.16) ball.visible = shadow.visible = trail.visible = false
    } else {
      for (const path of paths) path.visible = false
    }
    // Clear the projected leg-before line once the pad impact is visible.
    for (const player of def) player.root.visible = !tracking
    non.root.visible = !tracking
    contactShadows.visible = !tracking
    bat.root.visible = !(tracking && hit && post > 0.16)
    reviewDots.forEach((dot, i) => {
      if (tracking && i === 2) dot.material.color.setHex(d.onTarget ? 0xff4256 : 0xbfff40)
      dot.visible = tracking && (i === 0 ? hit || g.bounced : hit && (i === 1 || reviewProgress(post) === 1))
      if (dot.visible) dot.position.set(...(i === 0 ? d.point(d.bounce) : i === 1 ? d.at : d.stumps))
    })
    if (g.flyover > 0 && !replay) {
      // Broadcast pre-match stadium flyover sweeping past the bespoke 3D landmarks & pitch!
      const u = clamp(1 - g.flyover / 2.6, 0, 1)
      const ang = -0.62 + u * 1.24
      e = v(Math.sin(ang) * 46, 15.5 - u * 4.5, Math.cos(ang) * 46)
      l = v(0, 1.8, -10 + u * 6)
      fov = 44
    } else if (view === 'crease') {
      const z = res.targetZ ?? wicketZ
      e = v(8.5, 0.93, Math.sign(z)*strikerZ)
      l = v(0, 0.61, z - Math.sign(z)*0.6)
      fov = 22
    } else if (view === 'edge') {
      e = v(4.5*g.hand, 1.65, 6.9)
      l = v(d.at[0], Math.max(0.72,d.at[1]), strikerZ)
      fov = 29
    } else if (tracking) {
      const push = ease((fp - 0.58) / 0.42)
      e = v(0.02, 2.95 - push * 1.35, -17 + push * 10)
      l = v(0, 0.49, 8.6)
      fov = 16 - push * 7
    } else if (view === 'catch') {
      // Dramatic low behind-the-fielder camera looking toward the descending catch & grass ring!
      const fPos = def[res.fielder >= 0 ? res.fielder : 1].root.position
      const outDir = v(fPos.x, 0, fPos.z).normalize()
      if (outDir.lengthSq() < 0.01) outDir.set(0, 0, -1)
      e = fPos.clone().addScaledVector(outDir, 5.8).add(v(0, 2.15, 0))
      l = ballPos.clone().lerp(pickupPoint, 0.45)
      l.y = Math.max(0.85, l.y * 0.85)
      fov = 44
    } else if (view === 'slow') {
      e = v(11.8, 2.5, 2.2)
      l = v(0, 0.82, 8.2)
      fov = 25
    } else if (batting) {
      if (camId === 'close') {
        e = v(1.32 + creaseX * 0.55, 1.88, 13.7)
        l = v(creaseX * 0.3, 1.06, -3.2)
        fov = 44
      } else if (camId === 'pro') {
        e = v(0.28 + creaseX * 0.45, 2.65, 16.4)
        l = v(creaseX * 0.25, 0.95, -4.5)
        fov = 50
      } else if (camId === 'high') {
        e = v(0.0 + creaseX * 0.35, 8.6, 25.5)
        l = v(0, 0.75, -5.5)
        fov = 38
      } else if (camId === 'side') {
        e = v(29.5, 5.2, 0.0)
        l = v(0, 0.9, 0.0)
        fov = 44
      } else if (camId === 'bowler') {
        e = v(-1.25, 2.95, -19.8)
        l = v(0, 0.92, 6.2)
        fov = 40
      } else {
        // broadcast
        e = v(-0.3, 10.45, -51)
        l = v(0, 0.72, -6.65 + zoom * 13.72)
        fov = 15.6 - zoom * 9.4
      }
    } else {
      if (camId === 'close') {
        const bowlSide = g.arm * (g.around ? -1 : 1)
        e = v(bowlSide * 0.9, 3.05, -20.5 + runP * 3.8)
        l = v(g.line * 0.5, 0.86, 5.8)
        fov = 44
      } else if (camId === 'low') {
        e = v(-1.35, 2.1, -17.4)
        l = v(g.line * 0.45, 0.95, 6.5)
        fov = 42
      } else if (camId === 'tactical') {
        e = v(0, 12.2, -31)
        l = v(0, 0.65, 4.2)
        fov = 32
      } else if (camId === 'batter') {
        e = v(0.45, 2.25, 14.8)
        l = v(0, 1.0, -5.0)
        fov = 46
      } else if (camId === 'side') {
        e = v(29.5, 5.2, 0.0)
        l = v(0, 0.9, 0.0)
        fov = 44
      } else {
        // broadcast
        e = v(-0.3, 10.45, -51)
        l = v(0, 0.72, -6.65 + zoom * 13.72)
        fov = 15.6 - zoom * 9.4
      }
    }

    if (!replay && (!following || !followBall)) {
      e.y = Math.max(1.1, e.y + hOff)
      fov = clamp(fov + zOff, 6, 72)
    }

    if (['follow','chase','rope'].includes(view) || (view === 'result' && followBall && following)) {
      // Keep one camera through the chase, gather and release. Lead the ball
      // towards the intercept, then frame both ends of a close return.
      const angle = res.angle + (res.angle > 0 ? -1 : 1) * (replay ? 0.82 : 1.03)
      e = v(68 * Math.sin(angle), replay ? 8.5 : 13.5, -68 * Math.cos(angle))
      l = ballPos.clone()
      const lead = Math.min(0.32, 3.4 / Math.max(1, pickupPoint.distanceTo(l)))
      if (post < res.pickup) l.lerp(pickupPoint, lead)
      let span = (replay ? 4.2 : 6.4) + Math.min(2.5, l.length() * 0.06) + ballPos.y * 0.36
      if (res.throwing) {
        const release = res.pickup + gatherSeconds(res.byes)
        const arrival = res.overthrowStart ?? res.duration
        const returning = ease((post - release) / Math.max(0.01, arrival - release))
        const toCrease = ease((12 - Math.hypot(ballPos.x, ballPos.z - res.targetZ)) / 9) * returning
        l.lerp(v(0, 0.84, res.targetZ), toCrease * 0.8)
        span += Math.sin(returning * pi) * 2.5 - 2.3 * toCrease
      }
      if (view === 'chase') {
        const close = ease((post - res.pickup + 0.85) / 0.65) * (1 - ease((post - res.pickup) / 0.32))
        l.lerp(def[res.fielder].root.position, close * 0.18)
        span *= 1 - close * 0.32
      }
      if (view === 'rope') {
        const close = ease((Math.hypot(ballPos.x, ballPos.z) - 56) / 9)
        span *= 1 - 0.45 * close
        e.y -= 6.2 * close
      }
      l.y = Math.max(0.95, l.y * 0.9)
      fov = (2 * Math.atan(span / e.distanceTo(l)) * 180) / pi
    }

    if (phase === 'result' && followBall && !replay && res) {
      if (g.milestone) {
        const orbit = clock * 0.42 - 0.35
        e = bat.root.position.clone().add(v(Math.sin(orbit) * 5.8, 1.95, -Math.cos(orbit) * 5.8))
        l = bat.root.position.clone().add(v(0, 1.45, -0.2))
        fov = 42
      } else if (res.out) {
        const orbit = clock * 0.34 + 0.45
        e = celebCenter.clone().add(v(Math.sin(orbit) * 7.2, 2.35, Math.cos(orbit) * 7.2))
        l = celebCenter.clone().add(v(0, 1.2, 0))
        fov = 43
      } else if (isSixCeleb) {
        const orbit = clock * 0.28 + 0.2
        e = bat.root.position.clone().add(v(Math.sin(orbit) * 5.8, 1.9, -Math.cos(orbit) * 5.8))
        l = bat.root.position.clone().add(v(0, 1.45, 0))
        fov = 42
      }
    }

    const back = preset.hideKeeper && !replay

    // Subtle broadcast camera shake on big moments (bowled / six / direct hit)
    let shake = 0
    if (hit && !replay && !reducedMotion && res.out === 'Bowled')
      shake = Math.max(0, 1 - Math.abs(post - 0.1) / 0.1) * 0.045
    if (hit && !replay && !reducedMotion && g.impactDuration && post < 0.105) {
      const age = g.impactDuration - g.hold + post
      const amplitude = 0.002 * e.distanceTo(l) * Math.tan(fov * pi / 360)
      l.y += amplitude * Math.cos(age * 102) * (1 - post / 0.105) * 3
      l.x += amplitude * Math.sin(age * 96) * (1 - post / 0.105)
    }
    fov *= Math.max(1, 1.05 / cam.aspect)
    cam.position.copy(e)
    if (shake > 0) {
      cam.position.x += Math.sin(time * 95) * shake
      cam.position.y += Math.cos(time * 83) * shake
    }
    cam.lookAt(l)
    cam.fov = fov
    cam.updateProjectionMatrix()

    if (ballOn) {
      const worldPerPixel = 2 * e.distanceTo(ball.position) * Math.tan(fov * pi / 360) / innerHeight
      ball.scale.setScalar(clamp(worldPerPixel * (flight ? 4.3 : 3.4) / ballRadius, 1, 9))
      outline.visible = worldPerPixel > 0.009
    }
    def[0].root.visible = !tracking && (!back || following)
    ump.root.visible = !replay || following
    actors.children.forEach(({ position }, i) =>
      contactShadows.setMatrixAt(i, groundMatrix.makeTranslation(position.x, 0.018, position.z)))
    contactShadows.instanceMatrix.needsUpdate = true
    if (profile === profiles.Cinematic && !effectFailed) {
      try {
        postFX ??= television(renderer)
        postFX.draw(scene, cam)
      } catch (error) {
        console.warn('Cinematic effects unavailable, rendering directly',error)
        effectFailed = true
        postFX?.dispose()
        postFX = null
      }
    }
    if (!postFX) renderer.render(scene, cam)

    // Broadcast picture-in-picture inset
    const inset = profile.inset && innerWidth > 710 && innerHeight > 520 && !replay && phase !== 'result'
    monitor.hidden = !inset
    if (inset) {
      const label = following ? 'BETWEEN WICKETS' : flight ? g.batter.name : g.bowlerLabel
      if (monitor.dataset.label !== label) {
        monitor.dataset.label = label
        monitor.textContent = ''
        const caption = document.createElement('div')
        caption.textContent = label
        monitor.appendChild(caption)
      }
      const w = Math.round(Math.min(innerWidth * 0.148, innerHeight * 0.255)),
        h = Math.round(w * 0.76)
      const x = Math.round(innerWidth * 0.03),
        y = innerHeight - h - Math.round(innerHeight * 0.036)
      monitor.style.width = w + 'px'
      monitor.style.height = h + 'px'
      const focal = following ? bat.root : flight ? bat.root : def[10].root
      closeup.aspect = w / h
      // Offset run-up PiP higher & wider so it never clips behind the umpire's wide-brimmed hat!
      closeup.position.copy(focal.position).add(following ? v(12, 6, 6) : flight ? v(3.1, 1.57, -4.1) : v(2.65, 2.35, 3.65))
      closeup.lookAt(focal.position.clone().add(v(0, following ? 0.5 : flight ? 0.69 : 0.98, 0)))
      closeup.fov = following ? 23 : 30
      closeup.updateProjectionMatrix()
      renderer.setScissorTest(true)
      renderer.setViewport(x, y, w, h)
      renderer.setScissor(x, y, w, h)
      renderer.shadowMap.autoUpdate = false
      renderer.render(scene, closeup)
      renderer.shadowMap.autoUpdate = true
      renderer.setScissorTest(false)
      renderer.setViewport(0, 0, innerWidth, innerHeight)
    }
  }

  function pick(x, y) {
    const ray = new T.Raycaster()
    ray.setFromCamera({ x: (x / innerWidth) * 2 - 1, y: 1 - (y / innerHeight) * 2 }, cam)
    return ray.ray.intersectPlane(new T.Plane(v(0, 1, 0), 0), v())
  }

  // Renderer statistics for the baseline/benchmark harness (renderer.info resets per frame).
  function stats() {
    const r = renderer.info.render
    const name = Object.keys(profiles).find((k) => profiles[k] === profile) || 'Custom'
    // Cinematic renders the scene into a post-processing target, then draws a full-screen quad;
    // renderer.info only reports the last pass, so use the captured scene pass for the counts.
    const post = name === 'Cinematic' && postFX && postFX.stats ? postFX.stats() : null
    return {
      calls: post ? post.calls + 1 : r.calls,
      triangles: post ? post.triangles : r.triangles,
      lines: r.lines,
      points: r.points,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      programs: renderer.info.programs ? renderer.info.programs.length : 0,
      profile: name,
      pixelRatio: Number(renderer.getPixelRatio().toFixed(3)),
      buffer: [renderer.domElement.width, renderer.domElement.height],
    }
  }

  return { draw, roster, pick, lighting, setVenue, setWeather, graphics, setToss, setCeremony, stats }
}
