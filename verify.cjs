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
      if (m.type() === 'error' || (m.type() === 'warning' && /unavailable|unbaked|THREE\.PropertyBinding|WebGLProgram/.test(m.text()))) {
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
      window.seedDelivery = (value) => { seed = value }
      window.callHeads = () => {
        const heads = document.querySelector('#tossHeads')
        if (!heads) return
        // Force only the toss choice screen, keeping the production toss unchanged.
        const original = crypto.getRandomValues
        try {
          crypto.getRandomValues = (a) => a.fill(0)
          heads.click()
        } finally {
          crypto.getRandomValues = original
        }
      }
      window.requestAnimationFrame = (f) => {
        tick = f
      }
      window.drive = (n, ms = 50) => {
        for (let i = 0; i < n; i++) tick((now += ms))
      }
    })
    await p.goto(require('url').pathToFileURL(require('path').resolve(process.env.WEB ? 'dist/index.html' : 'Powerplay-International.html')).href)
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
        window.callHeads()
        if (q('#tossBat')) q('#tossBat').click()
        else if (q('#tossStart')) q('#tossStart').click()
        if (q('#wtSkip')) q('#wtSkip').click()
      })
    }
    await p.evaluate(() => (document.querySelector('#overs').value = 1))
    if (process.env.REVIEW_CHECK) {
      await click('[data-nets]')
      await startMatch()
      await step()
      await p.evaluate(() => window.seedDelivery(2425))
      await key('Enter')
      await step(34)
      await key('s')
      await p.evaluate(() => {
        for(let i=0;i<200 && !document.querySelector('[data-action=next]');i++) drive(1,70)
      })
      assert.match(await p.locator('#event').innerText(), /lbw|leg before/i)
      await key('r')
      await p.evaluate(() => {
        for(let i=0;i<140 && !document.querySelector('[data-view=tracking]');i++) drive(1,50)
      })
      assert.equal(await p.locator('[data-view=tracking]').count(),1)
      await step(41,50)
      assert.match(await p.locator('#hawkeye-slot').innerText(),/HITTING/)
      await snap('review')
      assert.equal(errors.length,0)
      console.log('LBW trajectory and wicket verdict passed')
      return
    }
    if (process.env.RHYTHM_CHECK) {
      await click('[data-nets]')
      await click('#netsRoleBowl')
      await startMatch()
      await step()
      await key('Enter')
      await step(5)
      await step(1,20)
      for (let beat=0;beat<3;beat++) {
        await key('j')
        await step(6)
        await step(1,20)
      }
      await step(1,40)
      assert.match(await p.locator('#meter b').innerText(), /●.*●.*●/)
      await snap('rhythm')
      await key('s')
      assert.match(await p.locator('#dock').innerText(), /Perfect release/i)
      await p.evaluate(() => {
        for(let i=0;i<300 && !document.querySelector('[data-action=next]');i++) drive(1, 70)
      })
      assert.match(await p.locator('#event').innerText(), /Rhythm 100%/)
      assert.equal(errors.length,0)
      console.log('Three stride taps and release on target passed')
      return
    }
    if (process.env.CATCH_CHECK) {
      for (const take of [false, true]) {
        await p.reload()
        if (await p.locator('[data-nets][aria-selected=false]').count()) await click('[data-nets]')
        await click('#netsRoleBowl')
        await startMatch()
        await step()
        await key('Enter')
        await step(25)
        await step(1, 20)
        // Reproduce a loft to the deep off the opening seam delivery.
        await p.evaluate(() => window.seedDelivery(11))
        await key('s')
        const cue = await p.evaluate(() => {
          for (let i = 0; i < 260; i++) {
            const el = document.querySelector('#catch-qte')
            if (!el.hidden && el.classList.contains('sweet')) return true
            if (document.querySelector('[data-action=next]')) break
            drive(1, 50)
          }
          return document.body.innerText
        })
        assert.equal(cue, true)
        await snap('catch')
        if (take) await key('s')
        await step(55)
        const outcome = await p.locator('#event').innerText()
        console.log(outcome)
        assert.match(outcome, take ? /CATCH|CAUGHT/ : /DROPPED/)
      }
      assert.equal(errors.length, 0)
      return
    }
    if (process.env.RUN_CHECK) {
      await click('#kit')
      await startMatch()
      await step()
      // Face balls until one is timed into a runnable shot (extras can beat the bat).
      for (let attempt = 0; attempt < 8; attempt++) {
        if (attempt === 0) await p.evaluate(() => window.seedDelivery(40000))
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
    await key('Escape')
    const profile = p.locator('#graphics')
    assert.equal(await profile.inputValue(), 'Auto')
    for (const mode of ['Eco', 'Cinematic', 'Balanced', 'Auto']) {
      await profile.selectOption({label: mode})
      assert.equal(await p.evaluate(() => JSON.parse(localStorage.getItem('pp-graphics'))), mode)
      if (mode === 'Auto') continue
      if (mode === 'Cinematic') {
        await click('#resume')
        await step(1,1)
        await snap('cinematic')
        await key('Escape')
      }
      const size = await p.evaluate(() => document.querySelector('#game canvas').width)
      assert.ok(mode === 'Eco' ? size < 1100 : size >= 1365)
      assert.equal(await p.locator('#monitor').isHidden(), mode === 'Eco')
    }
    await click('#resume')
    await step(1, 1)
    console.log('Saved graphics, resolution, inset and resume passed')
    await snap('field')
    // A reachable slower ball, independent of renderer and UI random draws.
    await p.evaluate(() => window.seedDelivery(40000))
    await key('q')
    await key('Enter')
    await step(19)
    await snap('runup')
    await step(11)
    await step(11)
    await snap('flight')
    const windowSize = () => p.locator('#meter').evaluate(m => parseFloat(m.style.getPropertyValue('--window')))
    const groundWindow = await windowSize()
    await p.keyboard.down('Shift')
    await step(1, 5)
    assert.ok(groundWindow > await windowSize())
    await p.keyboard.up('Shift')
    await p.evaluate(() => {
      while (
        parseFloat(document.querySelector('#meter').style.getPropertyValue('--pos')) < 49 &&
        !document.querySelector('#meter').hidden
      )
        drive(1, 5)
    })
    await key('2')
    assert.match(await p.locator('[data-action=timed]').innerText(), /loft/i)
    await key('Space')
    await step(3)
    await snap('contact')
    await step(7)
    assert.equal(await p.locator('#live-ball').count(), 1)
    await snap('loft')
    if (process.env.SHORT) {
      await p.reload()
      await click('#start')
      await p.evaluate(() => {
        const q = (s) => document.querySelector(s)
        if (q('#pmToss')) q('#pmToss').click()
        window.callHeads()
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
    assert.match(await p.locator('#event').innerText(), /ms (early|late)|on time/)
    assert.match(score, /\d+\/\d+/)
    assert.match(score, /PART.*PROJ/)
    await key('r')
    const replayViews = await p.evaluate(() => {
      const views = new Set()
      for (let n=0;n<290 && !document.querySelector('[data-action=next]');n++) {
        drive(1,80)
        views.add(document.querySelector('canvas[data-view]').dataset.view)
      }
      return [...views]
    })
    assert.ok(replayViews.includes('slow') && replayViews.includes('follow') && replayViews.includes('rope'))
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
