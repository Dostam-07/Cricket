// Phase 0 baseline harness: captures screenshots, renderer stats and frame timings
// for each graphics tier, from the same seed and camera.
//
//   node tools/baseline.cjs [--out docs/baseline]
//
// Headless Chrome here runs on SwiftShader (CPU WebGL), so the frame timings are
// relative software numbers, not a hardware frame-rate claim.
const { chromium } = require('playwright-core')
const fs = require('fs')
const path = require('path')

const outDir = path.resolve(process.argv.includes('--out') ? process.argv[process.argv.indexOf('--out') + 1] : 'docs/baseline')
fs.mkdirSync(outDir, { recursive: true })

const TIERS = ['Eco', 'Balanced', 'Cinematic']
const FILE = process.env.WEB ? 'dist/index.html' : 'Powerplay-International.html'

function sizes() {
  const kb = (f) => (fs.existsSync(f) ? Math.round(fs.statSync(f).size / 1024) : null)
  return {
    standaloneHtml: kb('Powerplay-International.html'),
    distIndex: kb('dist/index.html'),
    distCss: kb('dist/app.css'),
    distJs: kb('dist/app.js'),
    playerGlb: kb('src/assets/player.glb'),
    pavilionGlb: kb('src/assets/pavilion.glb'),
    standsPng: kb('src/assets/stands.png'),
  }
}

async function run(browser, tier) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.addInitScript((tier) => {
    let tick
    let now = 0
    let seed = 671
    Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    try {
      localStorage.setItem('pp-graphics', JSON.stringify(tier))
      localStorage.setItem('pp-tutBatDone', 'true')
      localStorage.setItem('pp-tutBowlDone', 'true')
    } catch {}
    window.requestAnimationFrame = (f) => {
      tick = f
    }
    window.drive = (n, ms = 50) => {
      for (let i = 0; i < n; i++) tick((now += ms))
    }
    window.callHeads = () => {
      const heads = document.querySelector('#tossHeads')
      if (!heads) return
      const original = crypto.getRandomValues
      try {
        crypto.getRandomValues = (a) => a.fill(0)
        heads.click()
      } finally {
        crypto.getRandomValues = original
      }
    }
    window.measure = (frames) => {
      const t0 = performance.now()
      for (let i = 0; i < frames; i++) tick((now += 1000 / 60))
      return (performance.now() - t0) / frames
    }
  }, tier)
  await page.goto(require('url').pathToFileURL(path.resolve(FILE)).href)
  // start a match through the normal menu, deterministic toss
  await page.evaluate(() => document.querySelector('#start').click())
  await page.evaluate(() => {
    const q = (s) => document.querySelector(s)
    if (q('#pmToss')) q('#pmToss').click()
    if (q('#woGo')) q('#woGo').click()
    window.callHeads()
    for (let i = 0; i < 90 && !q('#tossBat') && !q('#tossStart'); i++) drive(1, 30)
    if (q('#tossBat')) q('#tossBat').click()
    else if (q('#tossStart')) q('#tossStart').click()
    if (q('#wtSkip')) q('#wtSkip').click()
  })
  await page.evaluate(() => drive(13, 50)) // ready / bowler at the top of his mark
  const readyStats = await page.evaluate(() => window.__ppStats())
  await page.screenshot({ path: path.join(outDir, tier.toLowerCase() + '-ready.jpg'), quality: 88 })
  // idle frame cost on the ready view (software renderer)
  const frameMs = await page.evaluate(() => window.measure(90))
  // face one delivery and time a lofted shot to capture the contact view
  await page.keyboard.press('Enter')
  await page.evaluate(() => drive(30, 50))
  await page.evaluate(() => {
    for (let n = 0; n < 200; n++) {
      const m = document.querySelector('#meter')
      if (m && !m.hidden && parseFloat(m.style.getPropertyValue('--pos')) >= 49) return
      drive(1, 10)
    }
  })
  await page.keyboard.press('Shift+s')
  await page.evaluate(() => drive(9, 50))
  const flightStats = await page.evaluate(() => window.__ppStats())
  await page.screenshot({ path: path.join(outDir, tier.toLowerCase() + '-contact.jpg'), quality: 88 })
  await page.close()
  return { tier, frameMs: Number(frameMs.toFixed(2)), readyStats, flightStats, errors }
}

;(async () => {
  const browser = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader', '--disable-background-networking', '--ignore-gpu-blocklist'],
  })
  try {
    const tiers = []
    for (const tier of TIERS) tiers.push(await run(browser, tier))
    const report = { captured: new Date().toISOString(), renderer: 'SwiftShader (headless Chrome, CPU WebGL)', file: FILE, sizes: sizes(), tiers }
    fs.writeFileSync(path.join(outDir, 'metrics.json'), JSON.stringify(report, null, 2))
    console.log(JSON.stringify(report, null, 2))
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
