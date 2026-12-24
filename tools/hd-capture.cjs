// Serves dist-hd/, loads the HD delivery stage in headless Chrome and captures frames.
//   node tools/hd-capture.cjs [outDir]
const http = require('http')
const fs = require('fs')
const path = require('path')
const { chromium } = require('playwright-core')

const root = path.resolve('dist-hd')
const out = path.resolve(process.argv[2] || 'docs/hd')
fs.mkdirSync(out, { recursive: true })
const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.png': 'image/png' }
const server = http.createServer((req, res) => {
  const clean = (req.url || '/').split('?')[0]
  const file = path.join(root, clean === '/' ? 'index.html' : clean)
  if (!file.startsWith(root) || !fs.existsSync(file)) {
    res.writeHead(404); res.end('nope'); return
  }
  res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' })
  fs.createReadStream(file).pipe(res)
})

;(async () => {
  await new Promise((r) => server.listen(4175, r))
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => { errors.push(String(e)); console.log('PAGEERROR', e) })
  page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text()) })
  await page.goto('http://localhost:4175/')
  await page.waitForFunction(() => window.__hd && window.__hd.ready, null, { timeout: 60000 })
  const tl = await page.evaluate(() => window.__hd.timeline)
  console.log('timeline', JSON.stringify(tl))
  const shots = {
    runup: 1.4,
    gather: tl.T_GATHER + 0.2,
    delivery: tl.T_DELIV + 0.28,
    flight: tl.T_CONTACT - 0.22,
    contact: tl.T_CONTACT,
    follow: tl.T_CONTACT + 0.35,
    boundary: tl.T_CONTACT + 1.4,
  }
  // close-up hero shot at contact from the side camera
  await page.evaluate((t) => { window.__hd.camera(4); window.__hd.setTime(t) }, tl.T_SHOT + 0.5)
  await page.waitForTimeout(120)
  await page.screenshot({ path: path.join(out, 'hd-closeup.jpg'), quality: 90 })
  await page.evaluate(() => window.__hd.camera(0))
  for (const [name, t] of Object.entries(shots)) {
    await page.evaluate((t) => window.__hd.setTime(t), t)
    await page.waitForTimeout(120)
    await page.screenshot({ path: path.join(out, 'hd-' + name + '.jpg'), quality: 90 })
  }
  console.log('stats', await page.evaluate(() => window.__hd.stats()))
  console.log('errors', errors.length)
  await browser.close()
  server.close()
})().catch((e) => { console.error(e); process.exitCode = 1; server.close() })
