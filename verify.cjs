const { chromium } = require('playwright-core'),
  assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader', '--disable-background-networking'],
  })
  try {
    const guard = setTimeout(() => {
      console.error('Browser timeout')
      b.close()
    }, 240000)
    guard.unref()
    const p = await b.newPage({ viewport: { width: 1366, height: 768 } })
    let errors = []
    p.on('pageerror', (e) => {
      errors.push(e)
      console.error(e)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        errors.push(m.text())
        console.log(m.text())
      }
    })
    await p.addInitScript(() => {
      // Advance the game loop in deterministic increments while leaving the UI responsive.
      let tick,
        now = 0,
        seed = 671
      Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
      window.requestAnimationFrame = (f) => {
        tick = f
      }
      window.drive = (n, ms = 50) => {
        for (let i = 0; i < n; i++) tick((now += ms))
      }
    })
    await p.goto(require('url').pathToFileURL(require('path').resolve('Powerplay-International.html')).href)
    const snap = async (name) => {
      await p.screenshot({ path: name + '.jpg', quality: 90 })
    }
    async function key(k) {
      await p.keyboard.press(k)
    }
    const step = async (n = 1, ms = 50) => p.evaluate(([n, ms]) => drive(n, ms), [n, ms])
    const click = (sel) => p.evaluate((sel) => document.querySelector(sel).click(), sel)
    const startMatch = async () => {
      await click('#start')
      // Confirm XI -> call the coin toss -> skip walkthrough if shown
      await p.evaluate(() => {
        const q = (s) => document.querySelector(s)
        if (q('#pmToss')) q('#pmToss').click()
        if (q('#tossHeads')) q('#tossHeads').click()
        if (q('#tossBat')) q('#tossBat').click()
        else if (q('#tossStart')) q('#tossStart').click()
        if (q('#wtSkip')) q('#wtSkip').click()
      })
    }
    await p.evaluate(() => (document.querySelector('#overs').value = 1))
    if (process.env.RUN_CHECK) {
      await click('#kit')
      await startMatch()
      await step()
      // Face balls until one is timed into a runnable shot (extras can beat the bat).
      for (let attempt = 0; attempt < 8; attempt++) {
        if (await p.locator('[data-action=play]').count()) await key('Enter')
        if (attempt === 0) {
          await key('ArrowRight')
          await step(32)
          await step(10)
          await snap('whites')
        }
        await p.evaluate(() => {
          for (let n = 0; n < 800; n++) {
            const m = document.querySelector('#meter')
            if (m && !m.hidden && parseFloat(m.style.getPropertyValue('--pos')) >= 48) return
            drive(1, 10)
          }
        })
        await key('s')
        const connected = await p.evaluate(() => {
          for (let n = 0; n < 80; n++) {
            if (document.querySelector('[data-action=go]')) return true
            drive(1, 10)
          }
          return false
        })
        if (connected) break
        await p.evaluate(() => {
          for (let n = 0; n < 800; n++) {
            const b = document.querySelector('[data-action=next]')
            if (b) {
              b.click()
              drive(1, 10)
              return
            }
            drive(1, 10)
          }
        })
        await step(1)
      }
      await key('d')
      await step(6)
      assert.match(await p.locator('#runners').innerText(), /RUNNING/)
      await snap('running')
      await key('a')
      await step()
      assert.match(await p.locator('#runners').innerText(), /TURN BACK/)
      await key('Escape')
      await click('#resume')
      await step(7)
      assert.match(await p.locator('#runners').innerText(), /CALL A RUN/)
      assert.equal(errors.length, 0)
      console.log('Whites, square stroke, run, cancel, pause and resume passed')
      return
    }
    await click('#light')
    await click('#light')
    await startMatch()
    await step()
    await snap('field')
    await key('Enter')
    await step(19)
    await snap('runup')
    await step(11)
    await step(11)
    await snap('flight')
    await p.evaluate(() => {
      while (
        parseFloat(document.querySelector('#meter').style.getPropertyValue('--pos')) < 49 &&
        !document.querySelector('#meter').hidden
      )
        drive(1, 5)
    })
    await key('Shift+s')
    await step(10)
    await snap('loft')
    if (process.env.SHORT) {
      await p.reload()
      await click('#start')
      await p.evaluate(() => {
        const q = (s) => document.querySelector(s)
        if (q('#pmToss')) q('#pmToss').click()
        if (q('#tossHeads')) q('#tossHeads').click()
        if (q('#tossBowl')) q('#tossBowl').click()
        else if (q('#tossStart')) q('#tossStart').click()
        if (q('#wtSkip')) q('#wtSkip').click()
      })
      await step()
      await snap('bowling')
      return
    }
    const until = async (sel, max = 180) =>
      p.evaluate(
        ([sel, max]) => {
          for (let i = 0; i < max; i++) {
            if (document.querySelector(sel)) return i
            drive(1, 80)
          }
          throw Error('Did not reach ' + sel + ' ' + document.body.innerText)
        },
        [sel, max],
      )
    await until('[data-action=next]')
    const score = await p.locator('#board').innerText()
    console.log('Shot result', await p.locator('#event').innerText())
    assert.match(score, /\d+\/\d+/)
    await key('r')
    await until('[data-action=next]')
    assert.equal(await p.locator('#board').innerText(), score)
    // Face deliveries until the innings ends (extras can extend the over).
    await p.evaluate(() => {
      const q = (s) => document.querySelector(s)
      for (let n = 0; n < 40000; n++) {
        if (!q('#overlay').hidden && q('#continue')) return
        if (q('#overlay').hidden) {
          if (q('[data-action=play]')) q('[data-action=play]').click()
          else if (q('[data-action=next]')) q('[data-action=next]').click()
        }
        drive(1, 60)
      }
    })
    await snap('break')
    await click('#continue')
    await step()
    await snap('bowling')
    // Bowl the chase out; extras and the target can extend the over, so play until the result card.
    await p.evaluate(() => {
      const q = (s) => document.querySelector(s)
      for (let n = 0; n < 80000; n++) {
        if (!q('#overlay').hidden && q('#quit')) return
        if (!q('#overlay').hidden && q('#continue')) {
          q('#continue').click()
          drive(1, 50)
          continue
        }
        if (q('#overlay').hidden) {
          if (q('#wtSkip')) q('#wtSkip').click()
          if (q('[data-action=play]')) q('[data-action=play]').click()
          else if (q('[data-action=release]')) q('[data-action=release]').click()
          else if (q('[data-action=next]')) q('[data-action=next]').click()
        }
        drive(1, 60)
      }
    })
    await snap('end')
    console.log(await p.locator('#panel').innerText())
    await click('#quit')
    await click('#statsTab')
    console.log(await p.locator('#panel').innerText())
    assert.equal(errors.length, 0)
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
