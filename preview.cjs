const { chromium } = require('playwright-core')
;(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader', '--no-first-run', '--disable-background-networking'],
  })
  try {
    const p = await b.newPage({ viewport: { width: 1440, height: 900 } })
    p.on('console', (m) => console.log(m.type(), m.text().slice(0, 240)))
    p.on('pageerror', (e) => console.log(e))
    await p.goto(require('url').pathToFileURL(require('path').resolve('Powerplay-International.html')).href)
    const snap = async (n) => await p.screenshot({ path: n + '.jpg', quality: 88, timeout: 10000 })
    await p.waitForTimeout(500)
    await snap('home')
    await p.click('#start')
    await p.waitForTimeout(1400)
    await snap('ready')
    console.log(await p.locator('body').innerText())
    await p.keyboard.press('Enter')
    await p.waitForTimeout(1850)
    await snap('ball')
    await p.keyboard.press('Space')
    await p.waitForTimeout(3000)
    await snap('result')
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.log(e)
  process.exitCode = 1
})
