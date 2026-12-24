// Powerplay HD — compact original ground: mown grass, pitch, boundary and a two-tier stand.
import * as T from 'three'

function canvasTexture(w, h, draw, repeat) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 8
  if (repeat) {
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.repeat.set(repeat[0], repeat[1])
  }
  return t
}

export function buildGround(scene) {
  const grass = canvasTexture(1024, 1024, (c, w, h) => {
    c.fillStyle = '#4f8a34'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 24; i++) {
      c.fillStyle = i % 2 ? '#4a8431' : '#559138'
      c.fillRect(0, (i * h) / 24, w, h / 24)
    }
    for (let i = 0; i < 260000; i++) {
      c.fillStyle = Math.random() > 0.5 ? 'rgba(210,240,160,0.06)' : 'rgba(20,40,10,0.06)'
      c.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 4)
    }
  }, [4, 4])
  const outfield = new T.Mesh(
    new T.CircleGeometry(120, 96),
    new T.MeshStandardMaterial({ map: grass, roughness: 0.95, metalness: 0 }),
  )
  outfield.rotation.x = -Math.PI / 2
  outfield.receiveShadow = true
  scene.add(outfield)

  const pitchTex = canvasTexture(512, 2048, (c, w, h) => {
    c.fillStyle = '#cdb58f'
    c.fillRect(0, 0, w, h)
    for (let i = 0; i < 6000; i++) {
      c.fillStyle = Math.random() > 0.5 ? 'rgba(140,100,60,0.12)' : 'rgba(250,230,190,0.10)'
      c.fillRect(Math.random() * w, Math.random() * h, Math.random() * 10, Math.random() * 90)
    }
    for (const y of [230, h - 230]) {
      c.fillStyle = '#fffdf2'
      c.fillRect(0, y, w, 7)
      c.fillRect(96, y - 110, 320, 6)
      c.fillRect(96, y - 110, 8, 116)
      c.fillRect(408, y - 110, 8, 116)
    }
  })
  const pitch = new T.Mesh(
    new T.PlaneGeometry(3.39, 22.86),
    new T.MeshStandardMaterial({ map: pitchTex, roughness: 0.9 }),
  )
  pitch.rotation.x = -Math.PI / 2
  pitch.position.y = 0.008
  pitch.receiveShadow = true
  scene.add(pitch)

  // Stumps and bails at both ends (z = ±10.06)
  const wood = new T.MeshStandardMaterial({ color: 0xf3e3c0, roughness: 0.55 })
  const band = new T.MeshStandardMaterial({ color: 0x1a5fc4, roughness: 0.5 })
  for (const z of [-10.06, 10.06]) {
    for (const x of [-0.1, 0, 0.1]) {
      const stump = new T.Mesh(new T.CylinderGeometry(0.017, 0.018, 0.714, 10), wood)
      stump.position.set(x, 0.357, z)
      stump.castShadow = true
      scene.add(stump)
      for (let k = 0; k < 3; k++) {
        const stripe = new T.Mesh(new T.CylinderGeometry(0.0185, 0.0195, 0.07, 10), band)
        stripe.position.set(x, 0.2 + 0.18 * k, z)
        scene.add(stripe)
      }
    }
    for (const x of [-0.05, 0.05]) {
      const bail = new T.Mesh(new T.BoxGeometry(0.105, 0.022, 0.02), wood)
      bail.position.set(x, 0.738, z)
      bail.castShadow = true
      scene.add(bail)
    }
  }

  // Pitch wear patches + subtle footmarks
  const wear = canvasTexture(256, 256, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2)
    g.addColorStop(0, 'rgba(92,62,34,0.48)')
    g.addColorStop(0.6, 'rgba(110,78,44,0.22)')
    g.addColorStop(1, 'rgba(110,78,44,0)')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
  })
  const wearMat = new T.MeshBasicMaterial({ map: wear, transparent: true, opacity: 0.72, depthWrite: false })
  for (const [wx, wz, sx, sz] of [[0.42, 5.2, 1.1, 2.4], [-0.42, 4.9, 0.9, 2.0], [0, -8.5, 1.3, 1.8], [0, 8.6, 1.2, 1.6]]) {
    const wd = new T.Mesh(new T.PlaneGeometry(sx, sz), wearMat)
    wd.rotation.x = -Math.PI / 2
    wd.position.set(wx, 0.011, wz)
    scene.add(wd)
  }

  // Slatted sightscreens behind both ends for high ball contrast
  const sightTex = canvasTexture(512, 192, (c, w, h) => {
    c.fillStyle = '#f2f2ea'
    c.fillRect(0, 0, w, h)
    for (let y = 26; y < h; y += 10) {
      c.fillStyle = y % 20 === 0 ? 'rgba(20,34,53,0.08)' : 'rgba(255,255,255,0.45)'
      c.fillRect(0, y, w, 3)
    }
    c.fillStyle = '#142642'
    c.fillRect(0, 0, w, 24)
    c.fillStyle = '#c0fb43'
    c.fillRect(0, 22, w, 3)
    c.font = 'bold 13px Arial'
    c.textAlign = 'center'
    c.fillStyle = '#eef4ff'
    c.fillText('POWERPLAY HD', w / 2, 16)
  })
  const sightMat = new T.MeshStandardMaterial({ map: sightTex, roughness: 0.65 })
  const sightFrame = new T.MeshStandardMaterial({ color: 0x162235, roughness: 0.5 })
  for (const sz of [-66.8, 66.8]) {
    const s = new T.Mesh(new T.BoxGeometry(15.5, 5.2, 0.45), sightMat)
    s.position.set(0, 2.6, sz)
    scene.add(s)
    const top = new T.Mesh(new T.BoxGeometry(16.1, 0.4, 0.58), sightFrame)
    top.position.set(0, 5.25, sz)
    scene.add(top)
  }

  // Boundary rope + advertising boards
  const rope = new T.Mesh(
    new T.TorusGeometry(66, 0.12, 8, 128),
    new T.MeshStandardMaterial({ color: 0xf5f0dc, roughness: 0.6 }),
  )
  rope.rotation.x = Math.PI / 2
  rope.position.y = 0.12
  scene.add(rope)

  const ad = canvasTexture(1024, 96, (c, w, h) => {
    c.fillStyle = '#0f2440'
    c.fillRect(0, 0, w, h)
    c.fillStyle = '#c0fb43'
    c.font = 'italic 900 54px Arial'
    c.textAlign = 'center'
    c.fillText('POWERPLAY  ///  HD', w / 2, 66)
  })
  ad.repeat.x = -14
  const boards = new T.Mesh(
    new T.CylinderGeometry(68.5, 68.5, 1.4, 96, 1, true),
    new T.MeshStandardMaterial({ map: ad, side: T.BackSide, roughness: 0.8 }),
  )
  boards.position.y = 0.75
  scene.add(boards)

  // Improved crowd texture: stepped seat tiers, dark concrete aisles & natural colour variation
  const crowd = canvasTexture(1024, 256, (c, w, h) => {
    c.fillStyle = '#142033'
    c.fillRect(0, 0, w, h)
    const cols = ['#c95b3a', '#d7d5c6', '#6b7788', '#d9b25f', '#286dc0', '#39558e', '#1e3454', '#b9c8dc', '#8f4f4c', '#2b5e46']
    for (let row = 0; row < 20; row++) {
      const y = row * 12.8
      // Concrete step shadow
      c.fillStyle = 'rgba(8,14,24,0.58)'
      c.fillRect(0, y + 8, w, 4.8)
      for (let x = 0; x < 128; x++) {
        const px = x * 8
        // Vertical concrete aisle every 16 seats
        if (x % 16 === 0) {
          c.fillStyle = '#253349'
          c.fillRect(px, y, 6, 12.8)
          continue
        }
        // ~18% empty muted seats for realism
        if ((x * 31 + row * 17) % 11 < 2) {
          c.fillStyle = '#233650'
          c.fillRect(px + 1, y + 2, 5.5, 6)
          continue
        }
        c.fillStyle = cols[(x * 13 + row * 7) % cols.length]
        c.fillRect(px + 1, y + 3, 5.5, 5.5)
        c.fillStyle = (x + row) % 2 ? '#b78566' : '#6c4734'
        c.beginPath()
        c.arc(px + 3.8, y + 1.8, 1.9, 0, Math.PI * 2)
        c.fill()
      }
    }
  }, [10, 1])
  const crowdMat = new T.MeshStandardMaterial({ map: crowd, side: T.BackSide, roughness: 0.92 })
  const lower = new T.Mesh(new T.CylinderGeometry(70, 88, 11, 96, 1, true), crowdMat)
  lower.position.y = 6.5
  scene.add(lower)
  const midRing = new T.Mesh(
    new T.CylinderGeometry(87.2, 87.2, 1.8, 96, 1, true),
    new T.MeshStandardMaterial({ color: 0x10233d, side: T.BackSide, roughness: 0.65 }),
  )
  midRing.position.y = 12.4
  scene.add(midRing)
  const upper = new T.Mesh(new T.CylinderGeometry(88, 104, 11, 96, 1, true), crowdMat)
  upper.position.y = 18.5
  scene.add(upper)
  const roof = new T.Mesh(
    new T.CylinderGeometry(106, 94, 1.6, 96, 1, true),
    new T.MeshStandardMaterial({ color: 0x182b44, side: T.DoubleSide, roughness: 0.55, metalness: 0.2 }),
  )
  roof.position.y = 25.2
  scene.add(roof)

  // Dynamic Sky dome textures for Day / Dusk / Floodlit
  const makeSky = (stops) =>
    canvasTexture(64, 512, (c, w, h) => {
      const g = c.createLinearGradient(0, 0, 0, h)
      stops.forEach(([pos, col]) => g.addColorStop(pos, col))
      c.fillStyle = g
      c.fillRect(0, 0, w, h)
    })
  const skyTextures = [
    makeSky([[0, '#0f3a78'], [0.45, '#3f7cc4'], [0.72, '#a8cdec'], [1, '#e9f0ee']]), // Day
    makeSky([[0, '#1c2954'], [0.35, '#6a4b75'], [0.62, '#d47f56'], [0.82, '#f4bc7d'], [1, '#fae3ba']]), // Dusk
    makeSky([[0, '#030814'], [0.45, '#0b1830'], [0.78, '#172b4b'], [1, '#263d5e']]), // Floodlit
  ]
  const domeMat = new T.MeshBasicMaterial({ map: skyTextures[0], side: T.BackSide, fog: false })
  const dome = new T.Mesh(new T.SphereGeometry(260, 32, 24), domeMat)
  scene.add(dome)

  // Floodlight pylons with mood-reactive glow
  const steel = new T.MeshStandardMaterial({ color: 0x8d9aae, roughness: 0.5, metalness: 0.4 })
  const glowMat = new T.MeshBasicMaterial({ color: 0xe6edf5 })
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4
    const post = new T.Mesh(new T.CylinderGeometry(0.5, 0.9, 30, 8), steel)
    post.position.set(Math.sin(a) * 96, 15, Math.cos(a) * 96)
    scene.add(post)
    const panel = new T.Mesh(new T.BoxGeometry(9.6, 4.4, 0.6), glowMat)
    panel.position.set(Math.sin(a) * 96, 31, Math.cos(a) * 96)
    panel.lookAt(0, 1, 0)
    scene.add(panel)
  }

  return {
    setLighting(modeIdx) {
      const idx = ((modeIdx % 3) + 3) % 3
      domeMat.map = skyTextures[idx]
      domeMat.needsUpdate = true
      glowMat.color.setHex(idx === 2 ? 0xffffff : idx === 1 ? 0xfff0c8 : 0xdbe6f2)
      crowdMat.emissive.setHex(idx === 2 ? 0x0b1628 : 0x000000)
      crowdMat.emissiveIntensity = idx === 2 ? 0.55 : 0
    },
  }
}
