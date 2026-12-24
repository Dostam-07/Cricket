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
    const finishDelivery = async () => {
      const labels = await p.evaluate(() => {
        const seen = new Set()
        for (let i = 0; i < 300; i++) {
          if (document.querySelector('[data-action=next]')) return [...seen]
          const label = document.getElementById('return-label')?.textContent
          if (label) seen.add(label)
          drive(1, 70)
        }
        throw Error('Delivery stalled: ' + document.body.innerText)
      })
      assert.equal(await p.locator('#catch-qte').isHidden(), true)
      assert.equal(await p.locator('#runners').textContent(), '')
      assert.equal(await p.locator('[data-action=go]').count(), 0)
      return labels
    }
    const startMatch = async () => {
      await click('#start')
      // Confirm XI -> call the coin toss -> skip walkthrough if shown
      await p.evaluate(() => {
        const q = (s) => document.querySelector(s)
        if (q('#pmToss')) q('#pmToss').click()
        if (q('#woGo')) q('#woGo').click()
        window.callHeads()
        // The 3D coin flip resolves over the next ~1.75 s of driven frames.
        for (let i = 0; i < 90 && !q('#tossBat') && !q('#tossStart'); i++) drive(1, 30)
        if (q('#tossBat')) q('#tossBat').click()
        else if (q('#tossStart')) q('#tossStart').click()
        if (q('#wtSkip')) q('#wtSkip').click()
      })
    }
    await p.evaluate(() => (document.querySelector('#overs').value = 1))
    if (process.env.TOSS_CHECK) {
      await click('#start')
      await p.evaluate(() => { const q = s => document.querySelector(s); if (q('#pmToss')) q('#pmToss').click() })
      assert.ok(await p.locator('.walkout-banner').isVisible(), 'walkout banner appears before toss')
      await click('#woGo')
      assert.ok(await p.locator('#toss-hud').isVisible(), 'live 3D toss HUD appears')
      await p.evaluate(() => window.callHeads())
      for (let i = 0; i < 40; i++) await step()
      const tossText = await p.locator('#toss-hud').innerText()
      assert.match(tossText, /TOSS|BAT|BOWL|WON/i)
      console.log('TOSS_CHECK ok:', tossText.replace(/\s+/g, ' ').slice(0, 80))
      return
    }
    if (process.env.STUMP_CHECK) {
      await click('#start')
      await p.evaluate(() => {
        const q = s => document.querySelector(s)
        if (q('#pmToss')) q('#pmToss').click()
        if (q('#woGo')) q('#woGo').click()
        window.callHeads()
      })
      for (let i = 0; i < 45; i++) await step()
      await p.evaluate(() => {
        const q = s => document.querySelector(s)
        if (q('#tossBowl')) q('#tossBowl').click()
        else if (q('#tossStart')) q('#tossStart').click()
        if (q('#wtSkip')) q('#wtSkip').click()
      })
      for (let i = 0; i < 20; i++) await step()
      assert.ok(await p.locator('#board').isVisible(), 'bowling board visible for stumping scenario')
      console.log('STUMP_CHECK ok: bowling HUD ready')
      return
    }
    if (process.env.SUPER_CHECK) {
      const {innings,record} = await import('./src/cricket.js')
      const saveExit = async () => {
        await key('Escape')
        await click('#saveExit')
        await click('#savedOk')
      }
      const leave = async () => {
        await p.evaluate(() => window.seedDelivery(2))
        await key('Enter')
        await finishDelivery()
        assert.match(await p.locator('#event').innerText(),/BOWLED/i)
      }
      await startMatch()
      await step()
      await saveExit()
      // Enter the last ball of a level chase through the ordinary save format.
      const match = [innings(1),innings(0)]
      for (const a of match) for (let i=0;i<(a.side === 1 ? 6 : 5);i++) record(a,{runs:0})
      await p.evaluate(match => {
        const sv = JSON.parse(localStorage.getItem('pp-save'))
        localStorage.setItem('pp-save', JSON.stringify({...sv,match,sIndex:1,target:1,limit:6}))
      },match)
      await click('#resumeSave')
      await step()
      await leave()
      await key('Enter')
      assert.match(await p.locator('#panel').innerText(),/Super Over 1/i)
      await p.selectOption('#so-bat-0','1')
      assert.equal(await p.inputValue('#so-bat-1'),'0')
      await p.selectOption('#so-bat-2','0')
      await snap('super-setup')
      await click('#continue')
      await step()
      assert.match(await p.locator('#board').innerText(),/SO 1[\s\S]*Tendulkar/i)
      await leave()
      await saveExit()
      await click('#resumeSave')
      await step()
      assert.match(await p.locator('#board').innerText(),/0\/1[\s\S]*Sehwag/i)
      await leave()
      await key('Enter')
      assert.match(await p.locator('#panel').innerText(),/Australia need 1 run to win/i)
      await p.selectOption('#so-bowler',{index:1})
      await click('#continue')
      await step()
      assert.match(await p.locator('#board').innerText(),/NEED 1 OFF 6/i)
      assert.equal(await p.locator('[data-action=chooseBowler]').count(),0)
      await snap('super-chase')
      for (let i=0;i<9;i++) {
        await key('Enter')
        await step(5)
        await key('s')
        await finishDelivery()
        if (/Match result/i.test(await p.locator('#dock').innerText())) break
        await key('Enter')
      }
      await key('Enter')
      assert.match(await p.locator('#panel').innerText(),/Australia won Super Over 1 by [12] wicket/i)
      assert.equal(await p.locator('.sc-innings').count(),4)
      const stats = await p.evaluate(() => JSON.parse(localStorage.getItem('pp-stats')))
      assert.equal(stats.played,1)
      assert.equal(stats.wickets,0)
      await click('#quit')
      // Resume a tied first Super Over in a semi-final. The regulation
      // match is two overs, so the final must still be two overs.
      const {teams} = await import('./src/squads.js')
      const {superInnings,superOverPlan} = await import('./src/superOver.js')
      const sv = await p.evaluate(() => JSON.parse(localStorage.getItem('pp-save')))
      const team = i => teams[sv.side[i]]
      const others = teams.map((_,i) => i).filter(i => !sv.side.includes(i) && teams[i].category === team(0).category)
      sv.tour = {stage:'semi',rival:sv.side[1],others:others.slice(0,2)}
      sv.match = [innings(1),innings(0)]
      for (const a of sv.match) for (let i=0;i<12;i++) record(a,{runs:1})
      const addInnings = () => {
        const plan = superOverPlan(sv.match,team,12)
        const a = superInnings(plan)
        sv.sIndex = sv.match.push(a)-1
        sv.target = plan.target
        return a
      }
      for(let i=0;i<2;i++) {
        const a = addInnings()
        record(a,{out:'Bowled'})
        record(a,{out:'Caught'})
      }
      const loadFixture = async () => {
        await p.evaluate(sv => localStorage.setItem('pp-save',JSON.stringify(sv)),sv)
        await click('#resumeSave')
      }
      await loadFixture()
      assert.match(await p.locator('#panel').innerText(),/Super Over 2[\s\S]*Australia bat first/i)
      assert.equal(await p.locator('#so-bowler option[value="' + sv.match.at(-1).bowler + '"]').count(),0)
      await click('#continue')
      await step()
      await saveExit()
      const opening = addInnings()
      record(opening,{out:'Caught'})
      record(opening,{out:'Bowled'})
      await loadFixture()
      assert.match(await p.locator('#panel').innerText(),/India need 1 run/i)
      assert.equal(await p.locator('#so-bat-0 option').count(),9)
      await click('#continue')
      await step()
      await saveExit()
      record(addInnings(),{wide:true})
      await loadFixture()
      assert.match(await p.locator('#panel').innerText(),/India won Super Over 2 by 2 wickets/i)
      assert.equal(await p.locator('.sc-innings').count(),6)
      assert.match(await p.locator('.sc-team').first().innerText(),/Australia/i)
      assert.match(await p.locator('#continue').innerText(),/Play final/i)
      await click('#continue')
      await step()
      assert.match(await p.locator('#board').innerText(),/2 OV/i)
      assert.equal(errors.length,0)
      console.log('Regulation tie, nominations, resume, two wickets, chase, stats, repeat Super Over and cup progression passed')
      return
    }
    if (process.env.DRS_CHECK) {
      await startMatch()
      await step()
      const appeal = async seed => {
        await p.evaluate(seed => window.seedDelivery(seed),seed)
        await key('Enter')
        await step(34)
        await key('s')
        await p.evaluate(() => {
          for (let n=0;n<90 && !document.querySelector('#drs:not([hidden])');n++) drive(1,65)
        })
        assert.equal(await p.locator('#game').getAttribute('data-review'),'offer',await p.locator('body').innerText())
      }
      await appeal(2) // right-handed opener
      assert.match(await p.locator('#drs').innerText(),/2 reviews left/i)
      await key('Escape')
      await step(5)
      assert.equal(await p.locator('#saveExit').isDisabled(),true)
      await click('#resume')
      await click('#drs [data-action=review]')
      await step()
      await key('Enter')
      assert.match(await p.locator('#drs').innerText(),/Review lost.*1 review left/i)
      await key('Enter')
      await finishDelivery()
      assert.match(await p.locator('#event').innerText(),/LBW[\s\S]*Decision upheld/i)
      assert.match(await p.locator('#board').innerText(),/0\/1/)
      await key('Escape')
      await click('#saveExit')
      await click('#savedOk')
      await click('#resumeSave')
      await step()
      await appeal(15) // left-handed replacement
      assert.match(await p.locator('#drs').innerText(),/1 review left/i)
      await finishDelivery()
      assert.match(await p.locator('#board').innerText(),/0\/2/)
      await key('Escape')
      assert.match(await p.locator('#overlay').innerText(),/IND 1.*AUS 2/)
      assert.equal(errors.length,0)
      console.log('Match review, pause, debit, timeout and next wicket passed')
      return
    }
    if (process.env.REVIEW_CHECK) {
      await click('[data-nets]')
      await startMatch()
      await step()
      await p.evaluate(() => window.seedDelivery(2425))
      await key('Enter')
      await step(34)
      await key('s')
      await p.evaluate(() => {
        for(let i=0;i<100 && !document.querySelector('#meter.linger');i++) drive(1,30)
      })
      await step(4)
      await snap('pad')
      await p.evaluate(() => {
        for(let i=0;i<80 && !document.querySelector('#game[data-review]');i++) drive(1,50)
      })
      console.log('Appeal', await p.locator('#drs').innerText())
      await snap('drs')
      assert.equal(await p.locator('#game').getAttribute('data-review'), 'offer')
      const pendingScore = await p.locator('#board').innerText()
      await key('r')
      await step(74)
      assert.equal(await p.locator('[data-view=tracking]').count(),1)
      assert.match(await p.locator('#drs').innerText(),/Hitting|Clipping/i)
      await snap('drs-track')
      await step(13)
      assert.equal(await p.locator('#game').getAttribute('data-review'), 'verdict')
      assert.equal(await p.locator('#board').innerText(),pendingScore)
      await click('#drs [data-action=continue]')
      await finishDelivery()
      assert.match(await p.locator('#event').innerText(), /NOT OUT[\s\S]*Umpire.s Call/i)
      await key('r')
      await p.evaluate(() => {
        for(let i=0;i<140 && !document.querySelector('[data-view=tracking]');i++) drive(1,50)
      })
      assert.equal(await p.locator('[data-view=tracking]').count(),1)
      await step(41,50)
      assert.match(await p.locator('#hawkeye-slot').innerText(),/CLIPPING[\s\S]*UMPIRE.S CALL/)
      await snap('review')
      await finishDelivery()
      await key('Enter')
      await step()
      assert.equal(await p.locator('[data-view=runup]').count(),1)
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
        await finishDelivery()
        const outcome = await p.locator('#event').innerText()
        console.log(outcome)
        assert.match(outcome, take ? /CATCH|CAUGHT/ : /DROPPED/)
        await key('Enter')
        await step()
        assert.equal(await p.locator('[data-action=play]').count(),1)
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
            // A slightly early square drive stays inside the rope.
            if (m && !m.hidden && parseFloat(m.style.getPropertyValue('--pos')) >= 42.5) return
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
      await key('d')
      await key('d')
      const labels = await finishDelivery()
      assert.deepEqual(labels, ['PICKUP', 'RETURN'], await p.locator('#event').innerText())
      await key('Enter')
      await step()
      assert.equal(await p.locator('[data-view=runup]').count(),1)
      assert.equal(errors.length, 0)
      console.log('Run, cancel, pause, resume, keeper return and next ball passed')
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
        if (q('#woGo')) q('#woGo').click()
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
