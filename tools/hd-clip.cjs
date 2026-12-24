// Captures a before clip (standalone lite game) and an after clip (HD delivery stage).
// Frames go to docs/media/hd-frames-*/ and are encoded with ffmpeg to mp4 + gif.
//   node tools/hd-clip.cjs
const http = require('http')
const fs = require('fs')
const path = require('path')
const { execFileSync } = require('child_process')
const { chromium } = require('playwright-core')

const outDir = path.resolve('docs/media')
fs.mkdirSync(outDir, { recursive: true })

function serve(root, port) {
  const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.png': 'image/png' }
  const server = http.createServer((req, res) => {
    const clean = (req.url || '/').split('?')[0]
    const file = path.join(root, clean === '/' ? 'index.html' : clean)
    if (!file.startsWith(root) || !fs.existsSync(file)) {
      res.writeHead(404)
      res.end()
      return
    }
    res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' })
    fs.createReadStream(file).pipe(res)
  })
  return new Promise((r) => server.listen(port, () => r(server)))
}

function encode(framesDir, pattern, fps, mp4, gif, width) {
  execFileSync('ffmpeg', ['-y', '-framerate', String(fps), '-i', path.join(framesDir, pattern), '-vf', `scale=${width}:-2:flags=lanczos`, '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', mp4], { stdio: 'ignore' })
  execFileSync('ffmpeg', ['-y', '-framerate', String(fps), '-i', path.join(framesDir, pattern), '-vf', `fps=12,scale=560:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer`, gif], { stdio: 'ignore' })
  console.log('wrote', path.basename(mp4), Math.round(fs.statSync(mp4).size / 1024) + ' KB', 'and', path.basename(gif), Math.round(fs.statSync(gif).size / 1024) + ' KB')
}

;(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })

  // ---- AFTER: HD delivery stage (deterministic stage time) ----
  {
    const dir = path.resolve('docs/media/hd-frames-after')
    fs.rmSync(dir, { recursive: true, force: true })
    fs.mkdirSync(dir, { recursive: true })
    const server = await serve(path.resolve('dist-hd'), 4177)
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    page.on('pageerror', (e) => console.log('HD ERROR', e))
    await page.goto('http://localhost:4177/')
    await page.waitForFunction(() => window.__hd && window.__hd.ready, null, { timeout: 60000 })
    const tl = await page.evaluate(() => window.__hd.timeline)
    const fps = 30
    const start = 0.4, end = tl.T_CONTACT + 2.6
    let n = 0
    for (let t = start; t <= end; t += 1 / fps) {
      await page.evaluate((t) => window.__hd.setTime(t), t)
      await page.screenshot({ path: path.join(dir, 'f' + String(n++).padStart(4, '0') + '.png') })
    }
    await page.close()
    server.close()
    console.log('after frames', n)
    const meta = await (async () => {
      const p2 = await browser.newPage({ viewport: { width: 1280, height: 720 } })
      const s2 = await serve(path.resolve('dist-hd'), 4178)
      await p2.goto('http://localhost:4178/')
      await p2.waitForFunction(() => window.__hd && window.__hd.ready, null, { timeout: 60000 })
      const st = await p2.evaluate(() => window.__hd.stats())
      await p2.close()
      s2.close()
      return st
    })()
    console.log('HD stats', JSON.stringify(meta))
    encode(dir, 'f%04d.png', fps, path.join(outDir, 'hd-delivery-after.mp4'), path.join(outDir, 'hd-delivery-after.gif'), 960)
  }

  // ---- BEFORE: standalone lite game delivery ----
  {
    const dir = path.resolve('docs/media/hd-frames-before')
    fs.rmSync(dir, { recursive: true, force: true })
    fs.mkdirSync(dir, { recursive: true })
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    await page.addInitScript(() => {
      let tick, now = 0, seed = 671
      Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
      window.requestAnimationFrame = (f) => { tick = f }
      window.drive = (n, ms = 50) => { for (let i = 0; i < n; i++) tick((now += ms)) }
      window.callHeads = () => { const h = document.querySelector('#tossHeads'); if (!h) return; const o = crypto.getRandomValues; try { crypto.getRandomValues = (a) => a.fill(0); h.click() } finally { crypto.getRandomValues = o } }
      try { localStorage.setItem('pp-tutBatDone', 'true'); localStorage.setItem('pp-tutBowlDone', 'true') } catch {}
    })
    await page.goto(require('url').pathToFileURL(path.resolve('Powerplay-International.html')).href)
    await page.waitForSelector('#overs', { timeout: 20000 })
    await page.evaluate(() => {
      document.querySelector('#overs').value = 1
    })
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
    await page.evaluate(() => drive(10, 50))
    await page.keyboard.press('Enter')
    let n = 0
    for (let i = 0; i < 96; i++) {
      await page.evaluate(() => drive(1, 50))
      if (i % 2 === 0) await page.screenshot({ path: path.join(dir, 'f' + String(n++).padStart(4, '0') + '.png') })
    }
    await page.close()
    console.log('before frames', n)
    encode(dir, 'f%04d.png', 30, path.join(outDir, 'lite-delivery-before.mp4'), path.join(outDir, 'lite-delivery-before.gif'), 960)
  }

  await browser.close()
})().catch((e) => { console.error(e); process.exitCode = 1 })
