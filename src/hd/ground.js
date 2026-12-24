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

  // Crowd texture: tiny coloured heads with skin caps
  const crowd = canvasTexture(1024, 256, (c, w, h) => {
    c.fillStyle = '#182437'
    c.fillRect(0, 0, w, h)
    const cols = ['#c95b3a', '#e7e2c9', '#8e97a3', '#e8b95f', '#2a7bd4', '#3f5ea6', '#243a5c', '#d9e2f5', '#a65b58']
    for (let row = 0; row < 22; row++) {
      c.fillStyle = '#8a93a5'
      c.fillRect(0, row * 12, w, 1)
      for (let x = 0; x < 150; x++) {
        const px = x * 7 + Math.random() * 4
        const py = row * 12 + Math.random() * 3
        c.fillStyle = cols[Math.floor(Math.random() * cols.length)]
        c.fillRect(px, py, 6, 6)
        c.fillStyle = Math.random() > 0.5 ? '#c39274' : '#6a4634'
        c.fillRect(px + 1, py - 3, 4, 4)
      }
    }
  }, [8, 1])
  const lower = new T.Mesh(
    new T.CylinderGeometry(70, 88, 11, 96, 1, true),
    new T.MeshStandardMaterial({ map: crowd, side: T.BackSide, roughness: 0.9 }),
  )
  lower.position.y = 6.5
  scene.add(lower)
  const upper = new T.Mesh(
    new T.CylinderGeometry(88, 104, 11, 96, 1, true),
    new T.MeshStandardMaterial({ map: crowd, side: T.BackSide, roughness: 0.9 }),
  )
  upper.position.y = 18.5
  scene.add(upper)
  const fascia = new T.Mesh(
    new T.CylinderGeometry(105, 105, 2.2, 96, 1, true),
    new T.MeshStandardMaterial({ color: 0x233a55, side: T.BackSide, roughness: 0.7 }),
  )
  fascia.position.y = 25
  scene.add(fascia)

  // Sky dome
  const skyTex = canvasTexture(64, 512, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h)
    g.addColorStop(0, '#0f3a78')
    g.addColorStop(0.45, '#3f7cc4')
    g.addColorStop(0.72, '#a8cdec')
    g.addColorStop(1, '#e9f0ee')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
  })
  const dome = new T.Mesh(
    new T.SphereGeometry(260, 32, 24),
    new T.MeshBasicMaterial({ map: skyTex, side: T.BackSide, fog: false }),
  )
  scene.add(dome)

  // Floodlight pylons (simple)
  const steel = new T.MeshStandardMaterial({ color: 0x9aa5b5, roughness: 0.5, metalness: 0.4 })
  const glow = new T.MeshBasicMaterial({ color: 0xfff6da })
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4
    const post = new T.Mesh(new T.CylinderGeometry(0.5, 0.9, 30, 8), steel)
    post.position.set(Math.sin(a) * 96, 15, Math.cos(a) * 96)
    scene.add(post)
    const panel = new T.Mesh(new T.BoxGeometry(9, 4.2, 0.6), glow)
    panel.position.set(Math.sin(a) * 96, 31, Math.cos(a) * 96)
    panel.lookAt(0, 1, 0)
    scene.add(panel)
  }
}
