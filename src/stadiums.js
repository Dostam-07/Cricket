import * as T from 'three'

const pi = Math.PI
const mat = (color, opts = {}) => new T.MeshStandardMaterial({ color, roughness: 0.72, metalness: 0.08, ...opts })

// Compact SVG silhouette icons used in the home-screen Stadium Picker cards.
export function venueSilhouette(id) {
  const shapes = {
    lords: '<path d="M6 34h52M10 34V22h16v12M12 22l6-8 6 8M38 20h14v14H38z"/><ellipse cx="45" cy="14" rx="11" ry="5"/><path d="M40 19v15M50 19v15"/>',
    mcg: '<path d="M4 34h56M8 34V18h48v16M8 24h48M12 18L8 6M22 18l-2-12M32 18V5M42 18l2-12M52 18l4-12"/><path d="M5 6h6M17 6h6M29 5h6M41 6h6M53 6h6"/>',
    ahmedabad: '<path d="M4 34h56M6 34l4-14h44l4 14M6 20c8-8 44-8 52 0"/><circle cx="14" cy="17" r="1.4"/><circle cx="23" cy="15" r="1.4"/><circle cx="32" cy="14.5" r="1.4"/><circle cx="41" cy="15" r="1.4"/><circle cx="50" cy="17" r="1.4"/>',
    eden: '<path d="M4 34h56M8 34V21h48v13M24 21v-7h16v7M10 21L6 6M54 21l4-15M2 6h8M54 6h8M6 12h6M52 12h6"/>',
    wankhede: '<path d="M4 34h56M8 34V20h48v14M6 20q6-9 13 0q6-9 13 0q6-9 13 0q6-9 13 0"/><path d="M12 20V8M52 20V8"/>',
    scg: '<path d="M4 34h56M8 34V21h22v13M8 21l11-9 11 9M34 34V22h22v12M32 22q12-12 26 0"/><path d="M19 12V6"/>',
    newlands: '<path d="M4 34h56M4 26l14-14h24l8 8 10 6"/><path d="M8 34q12-7 24-3q12-6 24 3"/>',
    chinnaswamy: '<path d="M4 34h56M8 34V22h48v12M4 22q28-14 56 0"/><path d="M14 22V10M50 22V10"/>',
  }
  return '<svg viewBox="0 0 64 38" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (shapes[id] || shapes.mcg) + '</svg>'
}

function disposeGroup(group) {
  group.traverse((obj) => {
    if (obj.geometry) obj.geometry.dispose()
    if (obj.material) {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material]
      for (const m of mats) {
        if (m.map) m.map.dispose()
        m.dispose()
      }
    }
  })
  group.clear()
}

// Helper to place a mesh cleanly inside a stadium landmark group.
const add = (g, geo, material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const m = new T.Mesh(geo, material)
  m.position.set(x, y, z)
  m.rotation.set(rx, ry, rz)
  g.add(m)
  return m
}

function buildTower(g, a, radius, height, headW, headH, style, lightColor = 0xfff8dc, spritesOut = null, glowTex = null) {
  const metal = mat(0xd8e1ec, { roughness: 0.4, metalness: 0.5 })
  const darkMetal = mat(0x526174, { roughness: 0.5, metalness: 0.6 })
  const lamp = new T.MeshBasicMaterial({ color: lightColor })
  const sin = Math.sin(a), cos = Math.cos(a)
  const px = sin * radius, pz = cos * radius

  if (style === 'gullwing') {
    // Iconic MCG soaring curved white gull-wing towers!
    const mast = add(g, new T.CylinderGeometry(0.65, 1.35, height, 10), metal, px, height / 2, pz)
    mast.rotation.z = -sin * 0.16
    mast.rotation.x = cos * 0.16
    const head = new T.Group()
    head.position.set(sin * (radius - 4.2), height, cos * (radius - 4.2))
    head.rotation.y = a
    add(head, new T.BoxGeometry(headW, headH, 1.2), metal, 0, 0, 0, -0.25)
    add(head, new T.BoxGeometry(headW * 0.88, headH * 0.72, 0.4), lamp, 0, 0, -0.65, -0.25)
    g.add(head)
  } else if (style === 'lattice') {
    // Eden Gardens classic heritage steel lattice pylons
    const mast = add(g, new T.BoxGeometry(2.6, height, 2.6), darkMetal, px, height / 2, pz, 0, a)
    for (let y = 10; y < height; y += 7) {
      add(g, new T.BoxGeometry(3.2, 0.45, 3.2), metal, px, y, pz, 0, a)
    }
    const head = new T.Group()
    head.position.set(px, height + 2.5, pz)
    head.rotation.y = a
    add(head, new T.BoxGeometry(headW, headH, 0.9), darkMetal, 0, 0, 0, -0.22)
    add(head, new T.BoxGeometry(headW * 0.9, headH * 0.75, 0.4), lamp, 0, 0, -0.5, -0.22)
    g.add(head)
    void mast
  } else {
    // Modern angled steel mast (Wankhede, Chinnaswamy, SCG, Newlands)
    add(g, new T.CylinderGeometry(0.55, 1.05, height, 8), metal, px, height / 2, pz)
    const head = new T.Group()
    head.position.set(px, height + 1.5, pz)
    head.rotation.y = a
    add(head, new T.BoxGeometry(headW, headH, 0.8), darkMetal, 0, 0, 0, -0.22)
    add(head, new T.BoxGeometry(headW * 0.88, headH * 0.72, 0.4), lamp, 0, 0, -0.45, -0.22)
    g.add(head)
  }

  if (spritesOut && glowTex) {
    const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, blending: T.AdditiveBlending, depthWrite: false }))
    s.position.set(sin * (radius - 2.5), height + 1, cos * (radius - 2.5))
    s.scale.set(36, 26, 1)
    g.add(s)
    spritesOut.push(s)
  }
}

export function buildStadiumReplica(venueId, group, { glowTex, crowdTex, lightSpritesOut }) {
  disposeGroup(group)
  const white = mat(0xf1f4f8, { roughness: 0.48, metalness: 0.08 })
  const slate = mat(0x283546, { roughness: 0.65, metalness: 0.2 })
  const glass = mat(0x18324e, { roughness: 0.14, metalness: 0.78 })
  const brick = mat(0x8e3b2e, { roughness: 0.88, metalness: 0.02 })
  const cream = mat(0xede2cb, { roughness: 0.8, metalness: 0.04 })
  const heritageGreen = mat(0x174730, { roughness: 0.75, metalness: 0.08 })
  const gold = mat(0xdcb44e, { roughness: 0.35, metalness: 0.65 })
  const saffron = mat(0xf07f24, { roughness: 0.6 })
  const royalBlue = mat(0x164a9a, { roughness: 0.6 })
  const crimson = mat(0x8c1922, { roughness: 0.6 })
  const foliage = mat(0x2f5e2e, { roughness: 0.92 })

  if (venueId === 'lords') {
    // 1. ICONIC J.P. MORGAN MEDIA CENTRE POD (Nursery End, z = -82)
    const pod = new T.Group()
    pod.position.set(0, 19.5, -83)
    const shell = new T.Mesh(new T.CylinderGeometry(7.2, 7.2, 34, 24), white)
    shell.rotation.z = pi / 2
    shell.scale.set(0.68, 1, 1.05)
    pod.add(shell)
    // End caps
    for (const sx of [-17, 17]) {
      const cap = new T.Mesh(new T.SphereGeometry(7.2, 20, 14), white)
      cap.position.set(sx, 0, 0)
      cap.scale.set(0.55, 0.68, 1.05)
      pod.add(cap)
    }
    // Sweeping dark panoramic glass window facing pitch (+Z)
    add(pod, new T.BoxGeometry(27, 4.6, 1.2), glass, 0, 0.6, 6.8, -0.18)
    // Raised twin angled white concrete pillars anchored solidly to ground level
    for (const sx of [-10.5, 10.5]) {
      add(pod, new T.CylinderGeometry(1.4, 2.2, 26, 10), white, sx, -13.0, -0.4, 0, 0, sx > 0 ? 0.06 : -0.06)
    }
    group.add(pod)

    // 2. CLASSIC VICTORIAN RED-BRICK PAVILION (z = +80)
    const pav = new T.Group()
    pav.position.set(0, 0, 81)
    add(pav, new T.BoxGeometry(44, 15.5, 12), brick, 0, 7.75, 0)
    // Cream stone arched colonnade verandas (two stories)
    for (const y of [4.2, 9.8]) {
      add(pav, new T.BoxGeometry(44.8, 1.1, 13.0), cream, 0, y, -0.4)
    }
    for (let x = -18; x <= 18; x += 6) {
      add(pav, new T.BoxGeometry(1.1, 12, 1.2), cream, x, 6.8, -6.2)
    }
    // Pitched slate roof + twin corner turrets + white flagpole
    add(pav, new T.BoxGeometry(46, 3.6, 14), slate, 0, 17.2, 0)
    for (const tx of [-20, 20]) {
      add(pav, new T.BoxGeometry(6.8, 21, 11), brick, tx, 10.5, 0)
      add(pav, new T.ConeGeometry(5.5, 5.2, 4), slate, tx, 23.6, 0, 0, pi / 4)
    }
    add(pav, new T.CylinderGeometry(0.18, 0.24, 11, 8), white, 0, 24.5, 0)
    add(pav, new T.BoxGeometry(4.2, 2.2, 0.15), gold, 2.1, 28.5, 0)
    group.add(pav)
    return
  }

  if (venueId === 'mcg') {
    // 1. Massive 3-tier colossal upper crown ring
    const crown = new T.Mesh(
      new T.CylinderGeometry(106, 102, 13, 64, 1, true),
      new T.MeshStandardMaterial({ map: crowdTex, color: 0xc2ccd8, side: T.BackSide, roughness: 0.9 }),
    )
    crown.position.y = 29
    group.add(crown)
    add(group, new T.CylinderGeometry(108, 108, 1.8, 64, 1, true), mat(0x2d3f58, { side: T.DoubleSide }), 0, 35.8, 0)
    // Crisp white colossal outer roof lip
    const roofRim = new T.Mesh(new T.TorusGeometry(97, 2.2, 10, 72), white)
    roofRim.rotation.x = pi / 2
    roofRim.position.y = 35.2
    group.add(roofRim)
    // 6 Iconic MCG soaring curved white gull-wing floodlight towers!
    for (let i = 0; i < 6; i++) {
      const a = (i * 2 * pi) / 6 + 0.3
      buildTower(group, a, 103, 52, 16, 8.5, 'gullwing', 0xfffef0, lightSpritesOut, glowTex)
    }
    return
  }

  if (venueId === 'ahmedabad') {
    // World's largest cricket stadium: bold saffron/blue steep tier + white petal roof + LED Ring-of-Fire!
    const saffronBand = new T.Mesh(
      new T.CylinderGeometry(101, 95, 5.5, 64, 1, true),
      mat(0xf07f24, { side: T.DoubleSide, roughness: 0.72 }),
    )
    saffronBand.position.y = 14.2
    group.add(saffronBand)
    const blueBand = new T.Mesh(
      new T.CylinderGeometry(105, 101, 5.5, 64, 1, true),
      mat(0x164a9a, { side: T.DoubleSide, roughness: 0.72 }),
    )
    blueBand.position.y = 24.8
    group.add(blueBand)
    // White cantilevered petal canopy ribs encircling the entire stadium!
    for (let i = 0; i < 36; i++) {
      const a = (2 * pi * i) / 36
      const rib = add(group, new T.BoxGeometry(8.2, 1.1, 18), white, Math.sin(a) * 95, 29.8, Math.cos(a) * 95, 0.14, a)
      void rib
    }
    // Signature continuous LED Ring-of-Fire floodlight halo (no tall pylons!)
    const ringGlow = new T.Mesh(
      new T.TorusGeometry(86.5, 0.95, 12, 72),
      new T.MeshBasicMaterial({ color: 0xfffbe8 }),
    )
    ringGlow.rotation.x = pi / 2
    ringGlow.position.y = 29.2
    group.add(ringGlow)
    // Subtle outer saffron fin columns
    for (let i = 0; i < 24; i++) {
      const a = (2 * pi * i) / 24
      add(group, new T.BoxGeometry(1.1, 30, 3.2), i % 2 ? saffron : royalBlue, Math.sin(a) * 104, 15, Math.cos(a) * 104, 0, a)
    }
    return
  }

  if (venueId === 'eden') {
    // Sweeping concrete canopies + iconic B.C. Roy Clubhouse + 4 massive heritage lattice pylons!
    const clubhouse = new T.Group()
    clubhouse.position.set(0, 0, 84)
    add(clubhouse, new T.BoxGeometry(42, 22, 12), white, 0, 11, 0)
    add(clubhouse, new T.BoxGeometry(44, 2.2, 14), mat(0x241848), 0, 23, 0)
    add(clubhouse, new T.BoxGeometry(36, 7, 1.2), glass, 0, 15, -6.2)
    add(clubhouse, new T.BoxGeometry(36, 3.6, 1.2), gold, 0, 9.8, -6.3)
    group.add(clubhouse)
    // Classic Eden Gardens deep navy/white upper tier roof & 4 iconic lattice pylons
    const overhang = new T.Mesh(new T.TorusGeometry(92, 1.5, 10, 64), white)
    overhang.rotation.x = pi / 2
    overhang.position.y = 26.2
    group.add(overhang)
    // 4 massive Eden Gardens heritage steel lattice pylons
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) * (pi / 2)
      buildTower(group, a, 98, 46, 17, 9.5, 'lattice', 0xfff8e2, lightSpritesOut, glowTex)
    }
    return
  }

  if (venueId === 'wankhede') {
    // Iconic white scalloped membrane-sail roof + Garware Pavilion + coastal floodlights!
    for (let i = 0; i < 20; i++) {
      const a = (2 * pi * i) / 20
      const sail = new T.Mesh(new T.ConeGeometry(13.5, 6.2, 4), white)
      sail.position.set(Math.sin(a) * 90, 28.2, Math.cos(a) * 90)
      sail.rotation.y = a + pi / 4
      sail.scale.set(1.15, 0.72, 1.5)
      group.add(sail)
      add(group, new T.CylinderGeometry(0.45, 0.65, 28, 6), slate, Math.sin(a) * 98, 14, Math.cos(a) * 98)
    }
    // Historic Garware Pavilion glass VIP box block
    const garware = new T.Group()
    garware.position.set(0, 0, 80)
    add(garware, new T.BoxGeometry(36, 18, 11), royalBlue, 0, 9, 0)
    add(garware, new T.BoxGeometry(32, 6.5, 1.2), glass, 0, 12.2, -5.8)
    add(garware, new T.BoxGeometry(37, 1.5, 12), gold, 0, 18.6, 0)
    group.add(garware)
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) * (pi / 2) + 0.14
      buildTower(group, a, 96, 40, 14, 7.2, 'modern', 0xfffef2, lightSpritesOut, glowTex)
    }
    return
  }

  if (venueId === 'scg') {
    // Twin dark-green Victorian Members & Ladies Pavilions (z = +79) + modern Victor Trumper curved canopy (z = -84)
    for (const sx of [-19, 19]) {
      const p = new T.Group()
      p.position.set(sx, 0, 80)
      add(p, new T.BoxGeometry(32, 14, 11), cream, 0, 7, 0)
      add(p, new T.BoxGeometry(33, 2.2, 12.2), heritageGreen, 0, 14.8, 0)
      add(p, new T.BoxGeometry(33, 0.9, 12.4), white, 0, 8.6, -0.2)
      add(p, new T.ConeGeometry(9.5, 7, 4), heritageGreen, 0, 19.2, 0, 0, pi / 4)
      add(p, new T.CylinderGeometry(0.18, 0.25, 6.5, 8), white, 0, 25, 0)
      add(p, new T.SphereGeometry(0.65, 10, 8), gold, 0, 28.4, 0)
      group.add(p)
    }
    // Sweeping white modern Victor Trumper Stand canopy opposite
    const arc = new T.Mesh(new T.TorusGeometry(88, 3.2, 12, 40, pi * 0.48), white)
    arc.rotation.set(pi / 2, 0, pi * 0.76)
    arc.position.set(0, 28, -2)
    group.add(arc)
    for (let i = 0; i < 6; i++) {
      const a = (i * 2 * pi) / 6 + 0.5
      buildTower(group, a, 96, 42, 13.5, 6.8, 'modern', 0xfff8dc, lightSpritesOut, glowTex)
    }
    return
  }

  if (venueId === 'newlands') {
    // BREATHTAKING FLAT-TOPPED TABLE MOUNTAIN & DEVIL'S PEAK rising behind the bowler's arm (z = -180)!
    const granite = mat(0x636c7a, { roughness: 0.96, metalness: 0.02 })
    const sunlit = mat(0x88817d, { roughness: 0.95, metalness: 0.02 })
    const forest = mat(0x314e34, { roughness: 0.96 })
    const mtn = new T.Group()
    mtn.position.set(0, 0, -238)
    // Iconic flat-topped Table Mountain central plateau framed right in the sky above the oaks!
    add(mtn, new T.BoxGeometry(162, 34, 46), granite, 0, 17, 0)
    add(mtn, new T.BoxGeometry(154, 12, 42), sunlit, 0, 29, 3)
    // Dramatic sculpted cliff buttresses
    for (let x = -66; x <= 66; x += 22) {
      add(mtn, new T.ConeGeometry(16, 36, 6), granite, x, 17, 14, 0, x * 0.1)
    }
    // Devil's Peak soaring on the left flank
    add(mtn, new T.ConeGeometry(44, 58, 7), granite, -98, 28, 8)
    // Lion's Head flank on the right
    add(mtn, new T.ConeGeometry(34, 44, 7), sunlit, 98, 21, 10)
    // Lush forested lower slopes
    add(mtn, new T.BoxGeometry(290, 16, 38), forest, 0, 6, 28)
    // Subtle tabletop cloud veil hugging the summit edge
    const mist = new T.Mesh(
      new T.BoxGeometry(138, 2.6, 24),
      new T.MeshBasicMaterial({ color: 0xf4f7fb, transparent: true, opacity: 0.62 }),
    )
    mist.position.set(0, 36, 8)
    mtn.add(mist)
    group.add(mtn)
    // Varied Cape oak trees flanking the embankment
    for (let i = 0; i < 14; i++) {
      const a = pi * 0.62 + (i / 13) * pi * 0.76
      const tx = Math.sin(a) * 88, tz = Math.cos(a) * 88
      const h = 4.2 + (i % 3) * 1.4
      const rad = 3.9 + ((i * 7) % 3) * 0.9
      add(group, new T.CylinderGeometry(0.55, 0.85, h, 6), mat(0x523927), tx, h / 2, tz)
      add(group, new T.SphereGeometry(rad, 10, 8), i % 2 ? foliage : mat(0x3f6e34, { roughness: 0.92 }), tx, h + rad * 0.65, tz)
    }
    // Classic compact Cape Town floodlights
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) * (pi / 2)
      buildTower(group, a, 94, 34, 12, 6.0, 'modern', 0xfff8dc, lightSpritesOut, glowTex)
    }
    return
  }

  if (venueId === 'chinnaswamy') {
    // Iconic Chinnaswamy arched crimson/white solar truss ring hovering above the short 61m ground!
    for (let i = 0; i < 24; i++) {
      const a = (2 * pi * i) / 24
      add(group, new T.BoxGeometry(0.95, 29, 2.2), crimson, Math.sin(a) * 97, 14.5, Math.cos(a) * 97, 0, a)
      add(group, new T.BoxGeometry(10.8, 0.9, 14), i % 2 === 0 ? white : mat(0x1f2d42), Math.sin(a) * 90, 29.2, Math.cos(a) * 90, 0.12, a)
    }
    const solarRing = new T.Mesh(new T.TorusGeometry(85, 0.85, 10, 64), gold)
    solarRing.rotation.x = pi / 2
    solarRing.position.y = 29.1
    group.add(solarRing)
    // Bright Bengaluru LED floodlight towers
    for (let i = 0; i < 4; i++) {
      const a = (i + 0.5) * (pi / 2) + 0.08
      buildTower(group, a, 95, 41, 14.5, 7.2, 'modern', 0xfffef8, lightSpritesOut, glowTex)
    }
  }
}
