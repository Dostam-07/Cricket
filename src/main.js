import { planThrow } from './physics.js'
import { bindings, logicalKey, hint as formatKey, keyName, flightDuration, footChoice } from './controls.js'
import { controlMenu } from './controlMenu.js'
import { appealFor, startReview, decideReview, challengeSeconds, evidenceSeconds } from './review.js'
import { drawReview } from './reviewHud.js'
import { superInnings, superOverPlan } from './superOver.js'
import { superOverHud } from './superOverHud.js'
import { strides, strideTap, releaseAt, releaseModel, impactHold, crowdBed } from './feel.js'
import { newRun, advance, settle, callRun, diveRun } from './running.js'
import { scoreboard, inset, throwInset, overRecapCard, miniShotWheel, wagonWheel, pitchMap, manhattanChart, wormChart, hawkEyeBadge } from './broadcast.js'
import { batCameras, bowlCameras, getCamPreset, defaultCamPrefs } from './cameras.js'
import {teams,selectionScreen,orderTeam,bowlOrder,isPace,bowlingNames,roles} from './squads.js'
import {pollPads} from './pad.js'
import { icon } from './data.js'
import { venueSilhouette } from './stadiums.js'
import { parodyName, parodyPlayers } from './parody.js'
import {
  delivery,
  computerShot,
  computerDelivery,
  contactModel,
  strokeFit,
  idealContact,
  gatherSeconds,
  catchWindow,
  stumpWindow,
  wicketPatch,
  inWicketPatch,
  decisionTime,
  resolve,
  field,
  fieldPresets,
  fieldNames,
  setField,
  innerRing,
  outsideFielders,
  fieldingRule,
  enforceFieldRule,
  venues,
  pitchTypes,
  pitchNames,
  weathers,
  weatherNames,
  rollWeather,
  windLabel,
  lengthName,
  bowlingArsenal,
  modes,
  clamp,
  strikerZ,
  shotPower,
  innings,
  record,
  done,
  wicketLimit,
  overText,
} from './cricket.js'
import { describe, buildUp, milestone, announceToss, announceBreak, announceResult } from './commentary.js'
import { initVoice, speak, stopSpeech, toggleVoice, setVoiceEnabled, voiceEnabled, umpireCall } from './voice.js'
import { newLeague, recordLeagueMatch, leagueHtml } from './league.js'
import { potmCardHtml, recordTrophy, cabinetHtml, newCabinet, newCareer, recordCareerMatch, careerHtml } from './awards.js'
import { dlsParTarget } from './traits.js'
import { newHighlights, recordHighlight, highlightsHudHtml } from './highlights.js'
import { net, defaultWsUrl } from './net.js'
import { simulateMatch } from './simulation.js'
import { makeScene } from './scene.js'
import { graphicsModes, graphicsPolicy } from './graphics.js'
import { unlock, toggle, muted, ambience, fx, setCrowdBed, setSoundscape, contactMix } from './audio.js'
const $ = (id) => document.getElementById(id),
  show = (id, yes) => ($(id).hidden = !yes)
const home = $('home'),
  game = $('game'),
  overlay = $('overlay'),
  dock = $('dock')
const read = (k, d) => {
  try {
    return JSON.parse(localStorage.getItem('pp-' + k)) ?? d
  } catch {
    return d
  }
}
const save = (k, v) => {
  try {
    localStorage.setItem('pp-' + k, JSON.stringify(v))
  } catch {}
}
const graphics = graphicsPolicy(navigator)
let keymap = bindings(read('keymap',null))
let purist = read('purist',false) === true
const keyHint = text => formatKey(keymap,text)
const keyFor = e => e.gamepadInput ? e.code : logicalKey(keymap,e.code)
const binding = code => keyName(keymap[code])
let graphicsMode = read('graphics', 'Auto')
if (!graphicsModes.includes(graphicsMode)) graphicsMode = 'Auto'
let activeGraphics = graphics.effective(graphicsMode)
function applyGraphics() {
  activeGraphics = graphics.effective(graphicsMode)
  scene?.graphics(activeGraphics)
}
const stats = read('stats', { played: 0, wins: 0, runs: 0, fours: 0, sixes: 0, wickets: 0, best: 0 })
let side = read('worldSides', [0, 4]),
  tour = null,
  series = null,
  practice = false,
  test = false,
  testFirst = 0,
  openingChoice = null,
  scene,
  g,
  match,
  s,
  limit,
  target,
  level,
  paused = false,
  onClose = null,
  held = new Set(),
  last = 0
let whites = read('whites', false)
// New-player interactive walkthrough state
let tutBatDone = read('tutBatDone', false)
let tutBowlDone = read('tutBowlDone', false)
let wt = null
// Multiplayer state: 'cpu' (single-player), 'local' (2P pass & play), 'online' (WebSocket 1v1)
let mpMode = 'cpu'
let mySeat = 0
let pendingDelivery = null
let pendingShot = null
let mpBadge = document.createElement('div')
mpBadge.id = 'mpBadge'
mpBadge.className = 'mp-badge'
mpBadge.hidden = true
game.appendChild(mpBadge)
function updateMpBadge() {
  if (mpMode === 'local') {
    mpBadge.hidden = false
    mpBadge.textContent = s ? 'LOCAL 2P · ' + (s.side === 0 ? 'P1 BAT' : 'P2 BAT') : 'LOCAL 2P'
  } else if (mpMode === 'online' && net.room) {
    mpBadge.hidden = false
    mpBadge.textContent = 'ONLINE · ' + net.room + (s ? (s.side === mySeat ? ' · BAT' : ' · BOWL') : '')
  } else {
    mpBadge.hidden = true
  }
}
// Custom field saved by the field editor (pause menu or the field button while bowling).
const savedField = read('field', null)
if (
  Array.isArray(savedField) &&
  savedField.length === 11 &&
  savedField.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))
) {
  fieldPresets.Custom = savedField.map((p) => [...p])
  if (!fieldNames.includes('Custom')) fieldNames.push('Custom')
}
let parodyNames = read('parody', false)
const team = (i) => {
  const t = teams[side[i]]
  const players = parodyPlayers(t.players, parodyNames)
  const base = parodyNames
    ? {
        ...t,
        players,
        xi: t.xi.map((p, idx) => ({ ...p, name: players[idx] || parodyName(p.name) })),
        squad: t.squad.map((p) => ({ ...p, name: parodyName(p.name), realName: p.name })),
      }
    : t
  return whites
    ? { ...base, whites: true, kit: 0xfff9e9, pants: 0xede9df, accent: t.helmet, print: '#1e3152' }
    : base
}
game.insertAdjacentHTML(
  'beforeend',
  '<div id="runners"></div><div id="station"><em>PP</em> CRICKET <b>LIVE</b></div>',
)
for(const t of teams){
 const order=read('xi-'+t.id,[])
 if(order.length===t.squad.length&&new Set(order).size===order.length&&order.every(i=>Number.isInteger(i)&&t.squad[i]))orderTeam(t,order)
}
const categories=['Cup 2011','World 2026','IPL','Legends']
let netsMode = read('netsMode', false)
let netsRole = read('netsRole', 'bat')
$('teams').insertAdjacentHTML('beforebegin','<div id="eras" role="tablist" aria-label="Game mode"></div>')
function currentFormat() {
  const ov = $('overs')?.value || '2'
  return ov === 'test' ? 'test' : ov === '20' ? 't20' : ov === '50' ? 'odi' : 'quick'
}
function syncHomeHeader() {
  const eb = $('homeEyebrow'), ti = $('homeTitle'), st = $('start')
  const sm = $('settingsMatch'), nb = $('netsBar')
  if (sm) sm.hidden = netsMode
  if (nb) nb.hidden = !netsMode
  if (netsMode) {
    if (eb) eb.innerHTML = '<b></b> POWERPLAY &nbsp; / &nbsp; PRACTICE NETS'
    if (ti) ti.textContent = 'NETS PRACTICE'
    if (st) st.innerHTML = 'Enter nets <span>→</span>'
    if ($('netsRoleBat')) $('netsRoleBat').classList.toggle('chosen', netsRole === 'bat')
    if ($('netsRoleBowl')) $('netsRoleBowl').classList.toggle('chosen', netsRole === 'bowl')
    if ($('netsDiff') && $('difficulty')) $('netsDiff').selectedIndex = $('difficulty').selectedIndex
  } else {
    const f = currentFormat()
    const ser = $('series')?.value || 'single'
    const title = f === 'test'
      ? 'TEST MATCH'
      : ser === 'cup'
        ? 'KNOCKOUT CUP'
        : ser === 'series3'
          ? '3-MATCH SERIES'
          : f === 't20'
            ? 'T20 MATCH'
            : f === 'odi'
              ? 'ODI MATCH'
              : 'QUICK MATCH'
    if (eb) eb.innerHTML = '<b></b> POWERPLAY &nbsp; / &nbsp; CRICKET 07 EDITION'
    if (ti) ti.textContent = title
    if (st) st.innerHTML = 'Start match <span>→</span>'
  }
}
function teamsUI(){
 let current=teams[side[0]].category
 const tabs = categories.map((c,i)=>'<button role="tab" aria-selected="'+(!netsMode&&c===current)+'" data-era="'+i+'" class="'+(!netsMode&&c===current?'chosen':'')+'">'+c+'</button>')
 tabs.push('<button role="tab" aria-selected="'+netsMode+'" data-nets="1" class="nets-tab '+(netsMode?'chosen':'')+'">Nets</button>')
 $('eras').innerHTML=tabs.join('')
 $('teams').innerHTML=side.map((id,i)=>{
  const t=teams[id]
  const roleTag = netsMode
    ? (i === 0 ? (netsRole === 'bat' ? 'YOU · BAT' : 'YOU · BOWL') : (netsRole === 'bat' ? 'BOWLERS' : 'BATTERS'))
    : (i ? 'CPU' : 'YOU')
  return '<div class="team"><button class="nav-arrow" aria-label="Previous team" data-dir="-1" data-side="'+i+'">'+icon('prev')+'</button><div class="details"><span class="role-pill '+(i===0?'you':'cpu')+'">'+roleTag+'</span><button class="choose" data-choose="'+i+'" title="Choose team"><span class="jersey '+(t.shirt.includes('webp')?'webp':'')+'"><img alt="" src="'+t.shirt+'"></span><strong>'+t.name+'</strong></button><button class="xi" data-xi="'+i+'">Playing XI '+icon('next')+'</button></div><button class="nav-arrow" aria-label="Next team" data-dir="1" data-side="'+i+'">'+icon('next')+'</button></div>'
 }).join('<span class="vs">VS</span>')
 save('worldSides',side)
 syncHomeHeader()
}
$('eras').onclick=e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.dataset.nets){
   netsMode = true
   save('netsMode', true)
   teamsUI()
   return
 }
 netsMode = false
 save('netsMode', false)
 const ids=teams.map((t,i)=>i).filter(i=>teams[i].category===categories[+b.dataset.era])
 side=[ids[0],ids[+b.dataset.era===0?4:1]];teamsUI()
}
if ($('netsRoleBat')) $('netsRoleBat').onclick = () => {
  netsRole = 'bat'; save('netsRole', netsRole); teamsUI()
}
if ($('netsRoleBowl')) $('netsRoleBowl').onclick = () => {
  netsRole = 'bowl'; save('netsRole', netsRole); teamsUI()
}
if ($('netsDiff')) $('netsDiff').onchange = () => {
  $('difficulty').selectedIndex = $('netsDiff').selectedIndex
  save('difficulty', $('difficulty').selectedIndex)
  $('netsDiff').blur()
}
$('teams').onclick=e=>{
 const b=e.target.closest('button');if(!b)return
 if(b.dataset.xi!==undefined)return selectionScreen(teams[side[+b.dataset.xi]],modal,close,save)
 if(b.dataset.choose!==undefined){
   const i=+b.dataset.choose
   modal(i?'Opponent':'Your team',categories.map(c=>'<h3>'+c+'</h3><div class="picker">'+teams.map((t,j)=>t.category===c?'<button data-id="'+j+'" '+(j===side[1-i]?'disabled':'')+'>'+t.flag+' '+t.name+'</button>':'').join('')+'</div>').join(''))
   $('panel').querySelectorAll('[data-id]').forEach(btn=>btn.onclick=()=>{side[i]=+btn.dataset.id;teamsUI();close()})
   return
 }
 const i=+b.dataset.side,ids=teams.map((t,j)=>j).filter(j=>teams[j].category===teams[side[i]].category)
 do{side[i]=ids[(ids.indexOf(side[i]) + Number(b.dataset.dir) +ids.length)%ids.length]}while(side[i]===side[1-i])
 teamsUI()
}
teamsUI()
let camPrefs = { ...defaultCamPrefs(), ...read('camPrefs', {}) }
function syncCam() {
  if (!g) return
  g.camera = g.batting ? camPrefs.batCam : camPrefs.bowlCam
  g.camHeight = camPrefs.height
  g.camZoom = camPrefs.zoom
  g.camFollow = camPrefs.follow
}
const camFacing = () => getCamPreset(g?.batting, g?.camera).facing
let light = read('light', 0)
let venueIdx = read('venueIdx', 0) % venues.length
let pitchId = read('pitchId', 'normal')
if (!pitchTypes[pitchId]) pitchId = 'normal'
function venue() {
  const vn = venues[venueIdx] || venues[0]
  const pt = pitchTypes[pitchId] || pitchTypes.normal
  $('venue').innerHTML =
    '<button id="venueBtn" title="Change stadium">' +
    icon('venue') +
    ' ' + vn.name +
    icon('next') +
    '</button><span class="sep"></span><button id="pitchBtn" title="' + pt.desc + '">Pitch: ' +
    pt.label +
    icon('next') +
    '</button><span class="sep"></span><button id="light" title="Change time of day">' +
    icon(['sun', 'day', 'night'][light]) +
    ['Sunset', 'Day', 'Night'][light] +
    icon('next') +
    '</button><span class="sep"></span><button id="kit"><i class="leather ' +
    (whites ? 'red' : '') +
    '"></i>' +
    (whites ? 'Whites' : 'Colours') +
    icon('next') +
    '</button><span class="sep"></span><button id="parodyBtn" title="Toggle classic misspelled EA Cricket 07 player names">' +
    (parodyNames ? 'Classic 07 Names' : 'Real Names') +
    icon('next') +
    '</button>'
  $('venueBtn').onclick = openStadiumPicker
  $('pitchBtn').onclick = () => {
    pitchId = pitchNames[(pitchNames.indexOf(pitchId) + 1) % pitchNames.length]
    save('pitchId', pitchId)
    venue()
  }
  $('kit').onclick = () => {
    whites = !whites
    save('whites', whites)
    venue()
  }
  $('parodyBtn').onclick = () => {
    parodyNames = !parodyNames
    save('parody', parodyNames)
    venue()
    teamsUI()
    if (g) {
      scene?.roster(team(s.side), team(1 - s.side), s)
      board()
    }
    popup(parodyNames ? 'CLASSIC 07 NAMES ON' : 'REAL NAMES ON', 'small')
  }
  $('light').onclick = () => {
    light = (light + 1) % 3
    save('light', light)
    venue()
  }
}
function openStadiumPicker() {
  const cards = venues.map((v, i) => {
    const pt = pitchTypes[v.defaultPitch] || pitchTypes.normal
    const sel = i === venueIdx
    return (
      '<button type="button" class="stadium-card' + (sel ? ' selected' : '') + '" data-venue-idx="' + i + '">' +
      '<div class="st-top">' +
      '<span class="st-icon">' + venueSilhouette(v.id) + '</span>' +
      '<span class="st-meta-right"><span class="st-code">' + v.country + '</span><span class="st-cap">' + v.capacity + '</span></span>' +
      '</div>' +
      '<strong>' + v.fullName + '</strong>' +
      '<small class="st-city">' + v.city + ' · ' + v.radius + 'm · ' + pt.label + ' pitch</small>' +
      '<small class="st-sig">' + v.signature + '</small>' +
      '</button>'
    )
  }).join('')
  modal(
    'Select Stadium',
    '<p class="st-intro">Choose any of 8 iconic world cricket grounds — each with its own bespoke 3D architecture, boundary dimensions, floodlights, and pitch surface.</p>' +
      '<div class="stadium-grid">' + cards + '</div>',
  )
  $('panel').querySelectorAll('[data-venue-idx]').forEach((btn) => {
    btn.onclick = () => {
      venueIdx = +btn.dataset.venueIdx
      pitchId = venues[venueIdx].defaultPitch
      save('venueIdx', venueIdx)
      save('pitchId', pitchId)
      if (scene) scene.setVenue(venues[venueIdx].id, pitchId)
      venue()
      close()
    }
  })
}
venue()
for (const id of ['full', 'sound', 'pause', 'camBtn']) $(id).innerHTML = icon(id === 'camBtn' ? 'camera' : id)
$('full').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else {
      await document.documentElement.requestFullscreen()
      // Lock mobile devices cleanly into landscape mode when entering fullscreen
      await screen.orientation?.lock?.('landscape').catch?.(() => {})
    }
  } catch {
    modal('Fullscreen', '<p>Use your browser’s fullscreen command to expand the game.</p>')
  }
}
// Pause active gameplay automatically if a mobile player rotates back to portrait
const portraitQuery = window.matchMedia?.('(orientation: portrait) and (max-width: 900px)')
const syncOrientationPause = () => {
  if (portraitQuery?.matches && g && !paused && !tossScene && mpMode !== 'online') {
    paused = true
    modal('Paused — Rotate to Landscape', '<p>Turn your device sideways to resume the match in landscape mode.</p><div class="fieldbar"><button id="resumeBtn" class="primary">Resume</button></div>')
    if ($('resumeBtn')) $('resumeBtn').onclick = () => { paused = false; close() }
  }
}
portraitQuery?.addEventListener?.('change', syncOrientationPause)
function sound() {
  toggle()
  if (muted()) stopSpeech()
  $('sound').innerHTML = icon(muted() ? 'mute' : 'sound')
  $('sound').title = muted() ? 'Enable audio' : 'Mute audio'
  save('mute', muted())
}
if (read('mute', false)) sound()
setVoiceEnabled(read('voice', true))
initVoice((speaking) => {
  const t = $('ticker')
  if (t) t.classList.toggle('speaking', !!speaking)
})
function commentaryToggle() {
  const on = toggleVoice()
  save('voice', on)
  if (g) popup(on ? 'COMMENTARY ON' : 'COMMENTARY OFF', 'small')
}
function say(text, opts = {}) {
  return speak(text, { ...opts, muted: muted() })
}
$('sound').onclick = sound
document.addEventListener('pointerdown', (e) => {
  unlock()
  initVoice()
  if (e.target.closest('button')) fx('ui')
})
// Remove obsolete saved format index from older builds and clamp every dropdown cleanly
try { localStorage.removeItem('pp-format') } catch {}
for (const id of ['overs', 'difficulty', 'series']) {
  const el = $(id)
  if (!el) continue
  const savedIdx = Number(read(id, el.selectedIndex))
  el.selectedIndex = Number.isInteger(savedIdx) && savedIdx >= 0 && savedIdx < el.options.length ? savedIdx : el.selectedIndex
  el.onchange = () => {
    save(id, el.selectedIndex)
    if (id === 'overs' || id === 'series') syncFormat()
    if (id === 'difficulty' && $('netsDiff')) $('netsDiff').selectedIndex = el.selectedIndex
    el.blur()
  }
}
function syncFormat() {
  const ov = $('overs').value
  const cupOpt = $('series').querySelector('option[value="cup"]')
  if (cupOpt) cupOpt.disabled = ov === 'test'
  if (ov === 'test' && $('series').value === 'cup') {
    $('series').value = 'single'
    save('series', $('series').selectedIndex)
  }
  syncHomeHeader()
}
syncFormat()
function close() {
  show('overlay', false)
  onClose = null
}
function modal(title, html, exit = close) {
  show('overlay', true)
  onClose = exit
  $('panel').innerHTML =
    '<div class="top"><h2>' +
    title +
    '</h2>' +
    (exit ? '<button id="close" class="icon" aria-label="Close">' + icon('close') + '</button>' : '') +
    '</div>' +
    html
  if (exit) $('close').onclick = exit
  $('panel').scrollTop = 0
}
overlay.onclick = (e) => {
  if (e.target === overlay) onClose?.()
}
const row = (a, b) => '<div class="row"><span>' + a + '</span><strong>' + b + '</strong></div>'
function getLeague() {
  const era = teams[side[0]]?.category || 'IPL'
  const key = 'league-' + era.replace(/\s+/g, '-').toLowerCase()
  const pool = teams.filter((t) => t.category === era)
  let lg = read(key, null)
  if (!lg || !lg.rows || Object.keys(lg.rows).length !== pool.length) {
    lg = newLeague(era, pool)
  }
  return { lg, key, pool }
}
function openLeague() {
  const { lg, key, pool } = getLeague()
  modal('League Table & Caps', leagueHtml(lg))
  if ($('lgSimRound')) $('lgSimRound').onclick = () => {
    const shuffled = pool.slice().sort(() => Math.random() - 0.5)
    const lim = Math.max(12, Number($('overs')?.value || 5) * 6)
    for (let i = 0; i + 1 < shuffled.length; i += 2) {
      const a = shuffled[i], b = shuffled[i + 1]
      const sim = simulateMatch(a, b, Number.isFinite(lim) ? lim : 30, level)
      const inningsPair = sim.first && sim.second ? [sim.first, sim.second] : []
      if (inningsPair.length === 2) {
        recordLeagueMatch(lg, inningsPair, (sIdx) => (sIdx === 0 ? a : b), Number.isFinite(lim) ? lim : 30)
      }
    }
    save(key, lg)
    openLeague()
  }
  if ($('lgReset')) $('lgReset').onclick = () => {
    save(key, newLeague(lg.era, pool))
    openLeague()
  }
}
if ($('leagueTab')) $('leagueTab').onclick = openLeague
let cabinet = read('cabinet', newCabinet())
let career = read('career', newCareer())
let highlights = newHighlights()
let ceremonyScene = null
let hlState = null
function clearCeremony() {
  ceremonyScene = null
  scene?.setCeremony(null)
  game.classList.remove('ceremony-mode')
  show('ceremony-hud', false)
}
function clearHighlights() {
  hlState = null
  game.classList.remove('highlights-mode')
  show('highlights-hud', false)
}
function openCeremony(winnerTeam, hero, trophyName, onBack) {
  if (!scene) return
  close()
  clearHighlights()
  clearToss()
  home.hidden = true
  game.hidden = false
  game.classList.add('ceremony-mode')
  ceremonyScene = { winnerTeam, hero, trophyName, clock: 0, onBack }
  scene.setCeremony(ceremonyScene)
  const el = $('ceremony-hud')
  if (el) {
    el.innerHTML =
      '<div class="cer-head"><span>CHAMPIONSHIP PRESENTATION</span><span>' + trophyName.toUpperCase() + '</span></div>' +
      potmCardHtml(hero, winnerTeam, trophyName) +
      '<div class="cer-actions">' +
      (highlights.length ? '<button type="button" id="cerHl" class="secondary">Watch Highlights (' + highlights.length + ')</button>' : '') +
      '<button type="button" id="cerBack" class="primary">Continue</button>' +
      '</div>'
    if ($('cerHl')) $('cerHl').onclick = () => { clearCeremony(); openHighlights(onBack) }
    $('cerBack').onclick = () => { clearCeremony(); onBack?.() }
    el.hidden = false
  }
  scene.draw(null)
}
function renderHighlightsHud() {
  const el = $('highlights-hud')
  if (!el || !hlState) return
  const cur = highlights[hlState.idx]
  const mw = cur && cur.runs >= 4 ? miniShotWheel(cur.angle, cur.runs, cur.mirror) : ''
  el.innerHTML = highlightsHudHtml(highlights, hlState.idx, mw)
  el.querySelectorAll('[data-hl-idx]').forEach((b) => {
    b.onclick = () => { hlState.idx = +b.dataset.hlIdx; renderHighlightsHud() }
  })
  if ($('hlPrev')) $('hlPrev').onclick = () => { hlState.idx = Math.max(0, hlState.idx - 1); renderHighlightsHud() }
  if ($('hlNext')) $('hlNext').onclick = () => {
    if (hlState.idx < highlights.length - 1) { hlState.idx++; renderHighlightsHud() }
    else { const cb = hlState.onBack; clearHighlights(); cb?.() }
  }
  if ($('hlClose')) $('hlClose').onclick = () => { const cb = hlState.onBack; clearHighlights(); cb?.() }
  el.hidden = false
}
function openHighlights(onBack) {
  if (!highlights.length) return
  close()
  clearCeremony()
  home.hidden = true
  game.hidden = false
  game.classList.add('highlights-mode')
  hlState = { idx: 0, onBack }
  renderHighlightsHud()
}
$('statsTab').onclick = () =>
  modal(
    'My stats',
    '<div class="stats-grid">' +
      ['Matches', 'Wins', 'Runs', 'Fours', 'Sixes', 'Wickets', 'High score']
        .map((k, i) => '<div class="stat-tile"><small>' + k + '</small><strong>' + Object.values(stats)[i] + '</strong></div>')
        .join('') +
      '</div>' +
      cabinetHtml(cabinet) +
      careerHtml(career),
  )
function help(back = close) {
  modal(
    'How to play',
    '<h3>Batting</h3><p>Press Enter to face the first ball. Use the arrow keys together to choose a direction. Up drives straight. Left or right hits square. Down and a side aims behind square. Watch the bounce, then play just before the ball reaches your bat.</p>' +
      row('Play / loft', 'S / Shift + S') +
      row('Advance / defend', 'D / W') +
      row('Creative shots (Scoop / Heli / Reverse / Uppercut)', 'E / T / Y / U') +
      row('Footwork (Auto/Front/Back)', 'Q') +
      row('Adjust power (60–120%)', binding('Minus') + ' / ' + binding('Equal') + ' or use the slider') +
      '<p>Set power before swinging. A lighter stroke is easier to time. Push past 100% for more speed at greater risk. Defence uses a fixed soft block. Click either controller stick to adjust power.</p>' +
      '<p>Switch on Purist under Controls for manual front or back foot, real-time batting and no timing, landing or shot guides. Online flight speed stays unchanged.</p>' +
      row('Shuffle crease left / right (hold)', 'Z / X (before hit)') +
      '<h3>Running</h3><p>After contact press D to run, then D again to try another. A cancels the queued run or sends both batters back. Beat the throw to the keeper. Boundaries score automatically.</p>' +
      '<h3>Bowling</h3><p>Use F to pick a bowler before an over and O to switch Over / Around the wicket. Set the target with the arrows (green = yorker/full, amber = good, red = short/bouncer). Choose from 8 creative deliveries (1–8: including Knuckleball, Reverse Swing, Zooter, Drift Googly, Mystery &amp; Teesra!), press Enter and release with S in the green. Overstepping late triggers a No Ball and Free Hit! Press V to cycle legal field presets, or G to drag individual fielders inside/outside the 30-yard circle (max 2 outside in Powerplay, 4 in middle overs of longer games, 5 afterwards).</p>' +
      row('Stock delivery', 'S or 1') +
      row('Full 8-delivery arsenal', '1 – 8 (or A / D / Shift)') +
      row('Over / Around the wicket', 'O') +
      row('Change field', 'V') +
      row('Release', 'S or Space') +
      row('Review LBW or caught behind', 'R within 8 seconds · Enter accepts') +
      row('Offline reviews per innings', '2 per side · Retained on success or Umpire’s Call') +
      '<h3>Confidence</h3><p>Clean timing fills your striker\u2019s confidence bar in the scoreboard. A set batter gets a wider timing window; a new batter starts nervy.</p>' +
      row('Sound / Commentary voice / Pause', 'M / N / Esc') +
      '<h3>Super Over</h3><p>When a limited-overs match is tied, the chasing side bats first. Pick three batters and a bowler for your team. Each side gets six legal balls, two wickets and one offline review. Another tie starts a new round.</p>' +
      '<h3>Match</h3><p>Play continues automatically while batting. Pause with Esc. Use C to cycle the batting/bowling camera (Shift + C for full camera settings &amp; height/zoom sliders), M to mute, N to toggle spoken commentary, R to replay and Enter to skip ahead. Space, L and B still play ground, loft and defence. Pick Overs (1, 2, 5, 10, T20 · 20 overs, ODI · 50 overs, or Test match), choose Single match, Knockout cup, or Best of 3 in Series, or select the Nets tab for unlimited practice. Leave a straight one and you can be bowled or LBW; charge down the pitch and miss, and you risk being stumped.</p><h3>Gamepad</h3><p>Use the left stick or D-pad to aim. A plays, LB + A lofts, B advances or runs, X cancels, Y defends. Use LT, RB and RT for deliveries 1–3. Start pauses or resumes.</p><p>Click Colours beside the time of day to play with a red ball in whites. The limited-overs rules remain the same.</p>' +
      (g ? '<div class="fieldbar"><button id="replayTutBat" class="secondary">Batting walkthrough</button><button id="replayTutBowl" class="secondary">Bowling walkthrough</button></div>' : ''),
    back,
  )
  if ($('replayTutBat')) $('replayTutBat').onclick = () => {
    close()
    paused = false
    updateCrowd()
    startWalkthrough('bat', true)
  }
  if ($('replayTutBowl')) $('replayTutBowl').onclick = () => {
    close()
    paused = false
    updateCrowd()
    startWalkthrough('bowl', true)
  }
}
$('helpTab').onclick = () => help()
function refreshBindings() {
  $('controlsTab').textContent = purist ? 'Controls · Purist' : 'Controls'
  $('catch-qte').querySelector('small').textContent = keyHint('Click or press S in the green')
  $('camBtn').title = keyHint('Camera settings (C cycle · Shift+C menu)')
  $('power-down').title = 'Less power (' + binding('Minus') + ')'
  $('power-up').title = 'More power (' + binding('Equal') + ')'
}
function editControls(back = close) {
  held.clear()
  controlMenu(modal,keymap,purist,!!g && g.phase !== 'ready',(keys,enabled) => {
    keymap = keys
    purist = enabled
    save('keymap',keys)
    save('purist',enabled)
    refreshBindings()
    if (!g) return
    if (g.phase === 'ready') {
      updateWeatherPill()
      g.purist = purist
      if (purist && g.foot === 'auto') g.foot = 'front'
    }
    if (g.review) {
      $('drs').dataset.key = ''
      paintReview()
    } else controls()
  },back)
}
$('controlsTab').onclick = () => editControls()
refreshBindings()
$('playTab').onclick = () => {
  $('start').focus()
}
function openMultiplayer() {
  const wsDef = defaultWsUrl()
  const render = (status = '', roomCode = net.room || '') => {
    modal(
      'Multiplayer',
      '<p>Play head-to-head on the same PC with <b>Local 2-Player</b>, or host a live <b>Online 1v1</b> room over WebSocket (start server with <code>npm run mp</code>).</p>' +
        '<div class="mp-grid">' +
        '<div class="mp-card"><h4>Local 2-Player</h4><p>Pass &amp; Play on one device. Player 1 bats first, then hands the controls to Player 2 at the innings break.</p>' +
        '<button id="mpLocalBtn" class="primary" type="button">Start Local 2P</button></div>' +
        '<div class="mp-card"><h4>Online 1v1</h4>' +
        '<input id="mpUrl" class="mp-input" type="text" value="' + wsDef + '" aria-label="Server WebSocket URL" placeholder="ws://localhost:4173/ws">' +
        (roomCode
          ? '<div class="mp-code" id="mpRoomCode">' + roomCode + '</div><div class="mp-status">' + (status || (net.peerConnected ? 'Opponent connected!' : 'Waiting for opponent to join...')) + '</div>' +
            (net.role === 'host' && net.peerConnected ? '<button id="mpOnlineStart" class="primary" type="button">Start Online Match</button>' : '') +
            '<button id="mpCopyBtn" class="secondary" type="button">Copy Room Code</button>' +
            '<button id="mpLeaveBtn" class="secondary" type="button">Leave Room</button>'
          : '<button id="mpCreateBtn" class="primary" type="button">Create Room</button>' +
            '<input id="mpCode" class="mp-input" type="text" maxlength="6" aria-label="Room code" placeholder="ROOM CODE">' +
            '<button id="mpJoinBtn" class="secondary" type="button">Join Room</button>' +
            '<div class="mp-status" id="mpStatus">' + status + '</div>') +
        '</div></div>',
      close,
    )
    $('mpLocalBtn').onclick = () => {
      net.close()
      mpMode = 'local'
      mySeat = 0
      close()
      preMatch()
    }
    if ($('mpCreateBtn')) {
      $('mpCreateBtn').onclick = async () => {
        const u = $('mpUrl').value.trim() || wsDef
        $('mpStatus').textContent = 'Connecting...'
        try {
          await net.createRoom(u, { side, overs: $('overs').value, venueIdx, pitchId, light, whites })
        } catch (err) {
          if ($('mpStatus')) $('mpStatus').textContent = err.message
        }
      }
    }
    if ($('mpJoinBtn')) {
      $('mpJoinBtn').onclick = async () => {
        const u = $('mpUrl').value.trim() || wsDef
        const code = $('mpCode').value.trim().toUpperCase()
        if (!code) {
          $('mpStatus').textContent = 'Enter a 5-character room code.'
          return
        }
        $('mpStatus').textContent = 'Joining ' + code + '...'
        try {
          await net.joinRoom(u, code, {})
        } catch (err) {
          if ($('mpStatus')) $('mpStatus').textContent = err.message
        }
      }
    }
    if ($('mpCopyBtn')) {
      $('mpCopyBtn').onclick = () => {
        try { navigator.clipboard?.writeText(roomCode) } catch {}
        popup('COPIED ' + roomCode, 'small')
      }
    }
    if ($('mpLeaveBtn')) {
      $('mpLeaveBtn').onclick = () => {
        net.close()
        mpMode = 'cpu'
        updateMpBadge()
        render('Left room.', '')
      }
    }
    if ($('mpOnlineStart')) {
      $('mpOnlineStart').onclick = () => {
        const cfg = {
          type: 'start_match',
          side: [...side],
          overs: $('overs').value,
          format: currentFormat(),
          difficulty: $('difficulty').selectedIndex,
          light,
          whites,
          venueIdx,
          pitchId,
          firstSide: Math.random() < 0.5 ? 0 : 1,
        }
        net.send(cfg)
        launchOnlineMatch(cfg, 0)
      }
    }
  }
  render()
}
function launchOnlineMatch(cfg, seat) {
  mpMode = 'online'
  mySeat = seat
  side = cfg.side
  netsMode = false
  teamsUI()
  $('overs').value = cfg.format === 'test' ? 'test' : String(cfg.overs || '2')
  if ($('overs').selectedIndex < 0) $('overs').value = '2'
  syncFormat()
  $('difficulty').selectedIndex = clamp(cfg.difficulty || 0, 0, $('difficulty').options.length - 1)
  light = cfg.light
  whites = cfg.whites
  venueIdx = cfg.venueIdx
  pitchId = cfg.pitchId
  venue()
  openingChoice = cfg.firstSide === 0 ? 'bat' : 'bowl'
  begin()
}
net.on('created', (msg) => {
  mpMode = 'online'
  mySeat = 0
  if (!overlay.hidden) openMultiplayer()
})
net.on('joined', () => {
  mpMode = 'online'
  mySeat = 1
  if (!overlay.hidden) openMultiplayer()
})
net.on('peer_joined', () => {
  if (!overlay.hidden) openMultiplayer()
})
net.on('error', (msg) => {
  const el = $('mpStatus')
  if (el) el.textContent = msg.message || 'Connection error.'
})
net.on('start_match', (cfg) => {
  launchOnlineMatch(cfg, 1)
})
net.on('delivery', (pkt) => {
  if (mpMode !== 'online' || !g) return
  pendingDelivery = pkt
  if (g.batting && g.phase === 'ready') {
    g.around = !!pkt.around
    g.delivery = delivery({
      line: pkt.line,
      length: pkt.length,
      mode: pkt.mode,
      around: !!pkt.around,
      error: pkt.error || 0,
      side: pkt.side || 1,
      noBall: !!pkt.noBall,
      bowler: g.bowler,
      batter: g.batter,
      conf: s.batters[s.striker].conf,
      label: pkt.label || g.names[pkt.mode],
      pitchType: pitchId,
      boundary: (venues[venueIdx] || venues[0]).radius,
      wear: s.wear || 0,
    wearOver: s.wearOver || 0,
    wearAround: s.wearAround || 0,
      stamina: s.bowling?.[s.bowler]?.stamina ?? 1,
      freeHit: !!s.freeHit,
    })
    pendingDelivery = null
    changePhase('run')
  }
})
net.on('shot', (pkt) => {
  if (mpMode !== 'online' || !g) return
  pendingShot = pkt.shot
  if (!g.batting) g.cpu = pkt.shot
})
net.on('run_call', (pkt) => {
  if (mpMode === 'online' && g && g.runner) callRun(g.runner, !!pkt.cancel)
})
net.on('field', (pkt) => {
  if (mpMode === 'online' && Array.isArray(pkt.pts)) {
    pkt.pts.forEach((pt, i) => { if (field[i]) { field[i][0] = pt[0]; field[i][1] = pt[1] } })
    if (g) {
      g.fieldPreset = pkt.preset || 'Custom'
      radar()
    }
  }
})
net.on('next_ball', () => {
  if (mpMode === 'online' && g && g.phase === 'result') next(true)
})
net.on('toss_sync', (pkt) => {
  if (mpMode !== 'online' || !tossScene) return
  tossScene.call = pkt.call || 'HEADS'
  tossScene.face = pkt.face || 'HEADS'
  tossScene.winner = Number(pkt.winner) ? 1 : 0
  tossScene.cpuBat = !!pkt.cpuBat
  tossScene.stage = 'flip'
  tossScene.t = 0
  renderTossHud()
})
net.on('rematch_req', () => {
  if (mpMode !== 'online') return
  modal(
    'Rematch request',
    '<p>Your opponent wants a rematch with the same teams.</p><div class="fieldbar"><button id="rmAccept" class="primary">Accept rematch</button><button id="rmDecline" class="secondary">Decline</button></div>',
  )
  $('rmAccept').onclick = () => {
    net.sendRematchAck(true)
    close()
    begin()
  }
  $('rmDecline').onclick = () => {
    net.sendRematchAck(false)
    close()
  }
})
net.on('rematch_ack', (pkt) => {
  if (mpMode !== 'online') return
  if (pkt.accept) {
    close()
    begin()
  } else {
    popup('Opponent declined rematch')
  }
})
net.on('peer_left', () => {
  if (mpMode === 'online') {
    mpMode = 'cpu'
    updateMpBadge()
    modal('Opponent disconnected', '<p>The other player left the match.</p><button id="mpExitOk" class="primary">Main menu</button>', null)
    $('mpExitOk').onclick = menu
  }
})
$('mpTab').onclick = openMultiplayer
function menu() {
  clearReview()
  if (mpMode === 'online') net.close()
  mpMode = 'cpu'
  pendingDelivery = null
  pendingShot = null
  wt = null
  show('walkthrough', false)
  show('over-recap', false)
  show('bowl-arc', false)
  clearTimeout(showOverRecap._t)
  close()
  g = null
  paused = false
  tour = null
  series = null
  openingChoice = null
  if (typeof clearToss === 'function' && tossScene) clearToss()
  match = null
  updateMpBadge()
  show('home', true)
  show('game', false)
  ambience(0)
}
function begin() {
  unlock()
  if (!scene) {
    try {
      scene = makeScene(game, activeGraphics)
    } catch (e) {
      console.error(e)
      modal(
        '3D unavailable',
        '<p>Powerplay requires WebGL 2. Integrated graphics are supported. Try hardware acceleration in Chrome or Edge, then reopen the game. If WebGL 2 is blocked, Eco cannot start the 3D scene.</p>',
      )
      return
    }
  }
  close()
  paused = false
  show('game', true)
  show('home', false)
  const ov = $('overs').value
  const format = currentFormat()
  practice = netsMode
  test = !practice && format === 'test'
  limit = practice || test ? 6000 : Number(ov) * 6
  level = $('difficulty').selectedIndex
  scene.lighting(light)
  scene.setVenue((venues[venueIdx] || venues[0]).id, pitchId)
  match = []
  highlights = newHighlights()
  const opening = practice ? (netsRole || 'bat') : (openingChoice || 'bat')
  openingChoice = null
  if (typeof clearToss === 'function' && tossScene) clearToss()
  testFirst = opening === 'bat' ? 0 : 1
  startInnings(testFirst)
}
function lineup(t, label) {
  return (
    '<div class="lineup"><h4>' + label + ' · ' + t.name + '</h4><ol>' +
    t.order
      .slice(0, 11)
      .map((i, k) => {
        const p = t.squad[i]
        const tip = p.realName ? ' title="Real player: ' + p.realName + '"' : ''
        return (
          '<li' + tip + '><b>' + (k + 1) + '</b> ' + p.name + ((p.realName || p.name) === t.captain ? ' <em>(c)</em>' : '') +
          '<small>' + roles[p.role] + (p.style !== '-' ? ' · ' + bowlingNames[p.style] : '') + '</small></li>'
        )
      })
      .join('') +
    '</ol></div>'
  )
}
// Coin toss uses its own entropy so it never disturbs the deterministic match RNG.
function coin() {
  try {
    const a = new Uint32Array(1)
    crypto.getRandomValues(a)
    return a[0] / 4294967296
  } catch {
    return Math.random()
  }
}
function tossHeader(me, them, line) {
  return (
    '<div class="toss-teams"><div class="toss-team">' + me.flag + '<b>' + me.name + '</b></div>' +
    '<span>vs</span><div class="toss-team">' + them.flag + '<b>' + them.name + '</b></div></div>' +
    '<p class="toss-call">' + line + '</p>'
  )
}
function pmSteps(active) {
  return (
    '<div class="pm-steps">' +
    '<span class="done">1 Teams</span><span>/</span>' +
    '<span class="' + (active === 1 ? 'cur' : 'done') + '">2 Playing XI</span><span>/</span>' +
    '<span class="' + (active === 2 ? 'cur' : '') + '">3 Toss</span>' +
    '</div>'
  )
}
let tossScene = null
function clearToss() {
  tossScene = null
  scene?.setToss(null)
  game.classList.remove('toss-mode')
  show('toss-hud', false)
}
function renderTossHud() {
  const el = $('toss-hud')
  if (!el || !tossScene) return
  const { me, them, stage, call, face, winner, cpuBat, venueName } = tossScene
  const capAName = me.players[me.order ? me.order[0] : 0] || me.players[0]
  const capBName = them.players[them.order ? them.order[0] : 0] || them.players[0]
  const pt = pitchTypes[pitchId] || pitchTypes.normal
  const head =
    '<div class="toss-kicker">3 / 3 &nbsp;·&nbsp; LIVE AT THE TOSS &nbsp;·&nbsp; ' + venueName.toUpperCase() + ' &nbsp;·&nbsp; ' + pt.label.toUpperCase() + '</div>' +
    '<div class="toss-captains">' +
    '<span class="toss-cap">' + me.flag + ' <b>' + capAName + '</b> <small>(' + me.code + ' C)</small></span>' +
    '<span class="toss-cap-vs">VS</span>' +
    '<span class="toss-cap">' + them.flag + ' <b>' + capBName + '</b> <small>(' + them.code + ' C)</small></span>' +
    '</div>'
  if (stage === 'idle') {
    el.innerHTML = head +
      '<p class="toss-status">Both captains are out on the pitch. Call the coin toss.</p>' +
      '<div class="fieldbar"><button id="tossHeads" class="primary">Heads</button><button id="tossTails" class="secondary">Tails</button><button id="tossBack" class="secondary">Back to XI</button></div>'
    $('tossHeads').onclick = () => flipToss('HEADS')
    $('tossTails').onclick = () => flipToss('TAILS')
    $('tossBack').onclick = () => {
      clearToss()
  clearCeremony()
  clearHighlights()
  show('weather-pill', false)
      game.hidden = true
      home.hidden = false
      preMatch(true)
    }
  } else if (stage === 'flip') {
    el.innerHTML = head +
      '<p class="toss-status"><span class="toss-coin-pill">CALLED ' + call + '</span> &nbsp; Coin in the air...</p>'
  } else if (winner === 0) {
    el.innerHTML = head +
      '<p class="toss-status"><span class="toss-coin-pill">' + face + '</span> &nbsp; You won the toss. Bat first or bowl first?</p>' +
      '<div class="fieldbar"><button id="tossBat" class="primary">Bat first</button><button id="tossBowl" class="secondary">Bowl first</button></div>'
    $('tossBat').onclick = () => {
      openingChoice = 'bat'
      say(announceToss({ venue: venueName, winner: me.name, decision: 'bat', battingTeam: me.name }), { mood: 'build', force: true })
      clearToss()
  clearCeremony()
  clearHighlights()
  show('weather-pill', false)
      begin()
    }
    $('tossBowl').onclick = () => {
      openingChoice = 'bowl'
      say(announceToss({ venue: venueName, winner: me.name, decision: 'bowl', battingTeam: them.name }), { mood: 'build', force: true })
      clearToss()
  clearCeremony()
  clearHighlights()
  show('weather-pill', false)
      begin()
    }
  } else {
    el.innerHTML = head +
      '<p class="toss-status"><span class="toss-coin-pill">' + face + '</span> &nbsp; ' + them.name + ' won the toss and will ' + (cpuBat ? 'bat' : 'bowl') + ' first.</p>' +
      '<div class="fieldbar"><button id="tossStart" class="primary">Start match →</button></div>'
    $('tossStart').onclick = () => {
      openingChoice = cpuBat ? 'bowl' : 'bat'
      say(announceToss({ venue: venueName, winner: them.name, decision: cpuBat ? 'bat' : 'bowl', battingTeam: cpuBat ? them.name : me.name }), { mood: 'build', force: true })
      clearToss()
  clearCeremony()
  clearHighlights()
  show('weather-pill', false)
      begin()
    }
  }
  el.hidden = false
}
function flipToss(calledFace) {
  if (!tossScene || tossScene.stage !== 'idle') return
  const won = coin() < 0.5
  tossScene.call = calledFace
  tossScene.winner = won ? 0 : 1
  tossScene.face = won ? calledFace : (calledFace === 'HEADS' ? 'TAILS' : 'HEADS')
  tossScene.cpuBat = coin() < 0.5
  tossScene.stage = 'flip'
  tossScene.t = 0
  if (mpMode === 'online') {
    net.sendTossSync({ call: calledFace, face: tossScene.face, winner: tossScene.winner, cpuBat: tossScene.cpuBat })
  }
  fx('button', 0.9)
  renderTossHud()
}
function showToss() {
  const me = team(0), them = team(1)
  const vn = venues[venueIdx] || venues[0]
  if (!scene) {
    try {
      scene = makeScene(game, activeGraphics)
    } catch (e) {
      console.error(e)
      modal(
        '3D unavailable',
        '<p>Powerplay requires WebGL 2. Integrated graphics are supported. Try hardware acceleration in Chrome or Edge, then reopen the game.</p>',
      )
      return
    }
  }
  close()
  home.hidden = true
  game.hidden = false
  game.classList.add('toss-mode')
  scene.setVenue(vn.id, pitchId)
  scene.lighting(light)
  tossScene = {
    me,
    them,
    venueName: vn.name,
    stage: 'idle',
    t: 0,
    clock: 0,
    call: '',
    face: 'HEADS',
    winner: 0,
    cpuBat: false,
  }
  scene.setToss(tossScene)
  renderTossHud()
  scene.draw(null)
}
function showWalkout(nextFn) {
  const me = team(0), them = team(1)
  const vn = venues[venueIdx] || venues[0]
  const w = weathers[matchWeather?.id] || weathers.clear
  const rowList = (t) =>
    t.players.slice(0, 11).map((n, i) => '<li><span>' + (i + 1) + '</span><b>' + n + '</b></li>').join('')
  modal(
    'Match Day Walkout',
    '<div class="walkout-banner">' +
      '<div class="wo-meta">' + vn.name.toUpperCase() + ' · ' + w.label.toUpperCase() + ' · ' + (pitchTypes[pitchId]?.label || 'Normal').toUpperCase() + ' PITCH</div>' +
      '<div class="wo-teams">' +
      '<div class="wo-side"><div class="wo-head">' + me.flag + ' <strong>' + me.name + '</strong></div><ol class="wo-xi">' + rowList(me) + '</ol></div>' +
      '<div class="wo-vs">VS</div>' +
      '<div class="wo-side"><div class="wo-head">' + them.flag + ' <strong>' + them.name + '</strong></div><ol class="wo-xi">' + rowList(them) + '</ol></div>' +
      '</div>' +
      '<div class="fieldbar"><button id="woGo" class="primary">Continue to Toss →</button></div>' +
      '</div>',
    nextFn,
  )
  $('woGo').onclick = nextFn
}
function openRainDelay(reopen) {
  if (!g || practice || test || match.length < 2) return
  const ballsLeft = Math.max(6, limit - s.balls)
  const reducedLeft = Math.max(6, Math.floor(ballsLeft * 0.6 / 6) * 6)
  const reducedLimit = s.balls + reducedLeft
  const revTarget = dlsParTarget(match[0].score, limit, reducedLimit, s.wickets)
  modal(
    'Rain Interruption · DLS',
    '<div class="dls-card">' +
      '<div class="dls-meta">WEATHER: ' + (weathers[matchWeather?.id]?.label || 'Overcast').toUpperCase() + ' · ' + (venues[venueIdx]?.name || '').toUpperCase() + '</div>' +
      '<p>Heavy showers are passing over the ground. Adjust the chase with a Duckworth-Lewis-Stern par revision or wait out the delay.</p>' +
      '<div class="dls-grid">' +
      '<div class="stat-tile"><small>ORIGINAL</small><strong>' + target + ' (' + (limit / 6) + ' ov)</strong></div>' +
      '<div class="stat-tile"><small>REVISED DLS</small><strong class="dls-hi">' + revTarget + ' (' + (reducedLimit / 6) + ' ov)</strong></div>' +
      '</div>' +
      '<div class="fieldbar"><button id="dlsApply" class="primary">Play Revised Chase</button><button id="dlsSkip" class="secondary">Wait Out Rain</button></div>' +
      '</div>',
    reopen,
  )
  $('dlsApply').onclick = () => {
    limit = reducedLimit
    target = revTarget
    board()
    close()
    paused = false
    updateCrowd()
    popup('DLS TARGET: ' + target + ' OFF ' + (limit / 6) + ' OV')
  }
  $('dlsSkip').onclick = reopen
}
function preMatch(keepBracket = false) {
  unlock()
  if (!keepBracket) {
    tour = null
    if (netsMode) {
      practice = true
      openingChoice = netsRole || 'bat'
      begin()
      return
    }
    series = null
    if ($('series').value === 'cup') newCup()
    if ($('series').value === 'series3') series = { wins: [0, 0], game: 1, runs: {}, bowl: {} }
  }
  const me = team(0), them = team(1)
  modal(
    'Confirm Playing XI',
    pmSteps(1) +
      tossHeader(me, them, 'Review both XIs, edit your lineup if needed, then proceed to the toss.') +
      '<div class="lineups">' + lineup(me, 'You') + lineup(them, 'Opponent') + '</div>' +
      '<div class="fieldbar"><button id="pmEditXi" class="secondary">Edit XI</button><button id="pmToss" class="primary">Proceed to Toss →</button></div>',
  )
  $('pmEditXi').onclick = () => selectionScreen(teams[side[0]], modal, () => preMatch(true), save)
  $('pmToss').onclick = () => showWalkout(showToss)
}
function newCup() {
  const pool = teams
    .map((t, i) => i)
    .filter((i) => teams[i].category === teams[side[0]].category && i !== side[0])
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[pool[i], pool[j]] = [pool[j], pool[i]]
  }
  tour = { stage: 'semi', rival: pool[0], others: pool.slice(1, 3) }
  side = [side[0], pool[0]]
  teamsUI()
}
$('start').onclick = () => preMatch(false)
function updateSaveBar() {
  const bar = $('savebar')
  if (bar) bar.hidden = !read('save', null)
}
function saveMatch() {
  if (!g || !s || !match) return false
  save('save', {
    v: 1, side, limit, target, level, light, whites, tour, series, practice, test, testFirst,
      local:mpMode === 'local',
    match, sIndex: match.length - 1,
    mode: g.mode, line: g.line, length: g.length, angle: g.angle,
    camera: g.camera, fieldPreset: g.fieldPreset,
  })
  updateSaveBar()
  return true
}
function resumeSaved() {
  const sv = read('save', null)
  if (!sv || sv.v !== 1) return
  unlock()
  if (!scene) {
    try {
      scene = makeScene(game, activeGraphics)
    } catch (e) {
      console.error(e)
      modal('3D unavailable', '<p>Powerplay requires WebGL 2. Integrated graphics are supported. Try hardware acceleration in Chrome or Edge, then reopen the game. If WebGL 2 is blocked, Eco cannot start the 3D scene.</p>')
      return
    }
  }
  close()
  paused = false
  show('game', true)
  show('home', false)
  side = sv.side
  mpMode = sv.local ? 'local' : 'cpu'
  limit = sv.limit
  target = sv.target
  level = sv.level
  tour = sv.tour || null
  series = sv.series || null
  practice = !!sv.practice
  test = !!sv.test
  testFirst = sv.testFirst || 0
  if (whites !== sv.whites) {
    whites = sv.whites
    save('whites', whites)
    venue()
  }
  light = sv.light
  scene.lighting(light)
  scene.setVenue((venues[venueIdx] || venues[0]).id, pitchId)
  match = sv.match
  match.saved = false
  s = match[sv.sIndex]
  if (!practice) $('overs').value = test ? 'test' : String((s.regulationLimit ?? limit) / 6)
  g = { batting: s.side === 0, mode: sv.mode, line: sv.line, length: sv.length, angle: sv.angle, camera: sv.camera, repeat: 0, prev: '', fieldPreset: sv.fieldPreset }
  if (!practice && done(s,limit,target)) return next()
  ready()
  g.mode = sv.mode
  g.line = sv.line
  g.length = sv.length
  g.angle = sv.angle
  g.camera = s.side === 0 ? camPrefs.batCam : camPrefs.bowlCam
  syncCam()
  g.fieldPreset = setField(sv.fieldPreset)
  radar()
  controls()
}
function deleteSave() {
  try {
    localStorage.removeItem('pp-save')
  } catch {}
  updateSaveBar()
}
$('resumeSave').onclick = resumeSaved
$('deleteSave').onclick = deleteSave
updateSaveBar()
function testTotal(side) {
  return match.filter((a) => a.side === side).reduce((n, a) => n + a.score, 0)
}
let matchWeather = rollWeather('lords')
function ballAgeRatio() {
  if (!s || practice) return 0
  const cap = test ? 480 : Math.max(12, limit || 30)
  return clamp((s.balls || 0) / cap, 0, 1)
}
function updateWeatherPill() {
  const el = $('weather-pill')
  if (!el) return
  if (!g || g.purist || tossScene || !matchWeather) {
    el.hidden = true
    return
  }
  const w = weathers[matchWeather.id] || weathers.clear
  const rev = ballAgeRatio() >= 0.55
  el.innerHTML = '<span>' + w.label.toUpperCase() + '</span><span>·</span><span>' + windLabel(matchWeather) + '</span>' +
    (rev ? '<span class="wp-rev">· REV SWING</span>' : '')
  el.hidden = false
}
function showConditions() {
  const el = $('conditions')
  if (!el) return
  const vn = venues[venueIdx] || venues[0]
  const pt = pitchTypes[pitchId] || pitchTypes.normal
  const w = weathers[matchWeather.id] || weathers.clear
  const lightLabel = ['SUNSET', 'DAYLIGHT', 'NIGHT'][light] || 'DAYLIGHT'
  const temp = [22, 26, 17][light] || 24
  const day = test ? 'DAY ' + Math.min(5, Math.max(1, match.length)) : practice ? 'NETS' : 'DAY 1'
  el.innerHTML =
    '<div class="cond-head">' + vn.name.toUpperCase() + ' · ' + vn.city.toUpperCase() + ' · ' + w.label.toUpperCase() + '</div>' +
    '<div class="cond-cards">' +
    '<span><small>WEATHER</small><b>' + lightLabel + ' · ' + temp + '°C</b></span>' +
    '<span><small>WIND</small><b>' + windLabel(matchWeather) + '</b></span>' +
    '<span><small>SURFACE</small><b>' + pt.label.toUpperCase() + ' · ' + day + '</b></span>' +
    '</div>'
  el.hidden = false
  clearTimeout(showConditions._t)
  showConditions._t = setTimeout(() => { el.hidden = true }, 4200)
}
function startInnings(i) {
  close()
  s = innings(i)
  if (!match.length) {
    const vn = venues[venueIdx] || venues[0]
    matchWeather = rollWeather(vn.id)
    scene?.setWeather(matchWeather.id, matchWeather)
    setSoundscape(vn.id, matchWeather.id)
  }
  if (test) target = match.length === 3 ? testTotal(1 - i) - testTotal(i) + 1 : 0
  else target = match.length ? match[0].score + 1 : 0
  match.push(s)
  showConditions()
  ready()
}
function startSuperOver(plan) {
  superOverHud(plan, match, team, mpMode, modal, (order,bowler) => {
    s = superInnings(plan, order, bowler)
    match.push(s)
    limit = 6
    target = plan.target
    close()
    ready()
  })
}
function chooseBowler(){
  if (s.superOver) return
  const opp=team(1-s.side)
  const over=Math.floor(s.balls/6)
  if(s.balls%6||s.history.at(-1)==='Wd')return
  const options=opp.attack.filter(i=>i!==s.previousBowler)
  modal('Select bowler','<p>Over '+(over+1)+' · '+opp.name+'</p>'+options.map(i=>{
   const p=opp.xi[i];return '<button class="selection" data-bowler="'+i+'"><span>'+p.name+'<small>'+bowlingNames[p.style]+'</small></span><i>'+(i===s.bowler?'✓':'+')+'</i></button>'
  }).join(''))
  $('panel').querySelectorAll('[data-bowler]').forEach(btn=>btn.onclick=()=>{
   s.bowler=Number(btn.dataset.bowler)
   close();ready()
  })
}
const wtGuides = {
  bat: [
    {
      title: 'Aim & Hitting Arc',
      body: 'Use the Arrow keys to steer your shot direction. The lime cone shows ground shots; hold Shift for the gold loft arc or W for the cyan block.',
    },
    {
      title: 'Crease Shuffle & Footwork',
      body: 'Hold Z or X before release to shuffle across the crease and open angles. Press Q to switch between Auto, Front, and Back foot.',
    },
    {
      title: 'Timing & Creative Shots',
      body: 'Q sets the foot before the run-up. Aim with arrows, choose 1–8, then press Space in green. S plays a drive. Use Shift+S to loft, W to defend, or E / T / Y / U for Scoop, Helicopter, Reverse Sweep, and Uppercut.',
    },
    {
      title: 'Live Trial Balls',
      body: 'Play 2 unrecorded trial balls to dial in your timing and shots. Trial runs and wickets do not count toward the match.',
    },
  ],
  bowl: [
    {
      title: 'Target & Powerplay Rules',
      body: 'Move the bounce marker with the Arrows (or click the pitch): green is yorker/full, amber is good length, red is short. Press V for presets or G to drag fielders (max 2 outside in Powerplay).',
    },
    {
      title: '8-Delivery Arsenal & Side',
      body: 'Press 1 to 8 to pick from stock, swing, cutter, knuckle, reverse swing, zooter, googly, mystery, or teesra deliveries. Press O for Over or Around the wicket.',
    },
    {
      title: 'Release Meter & Catch QTE',
      body: 'Enter starts the run-up. Tap J at each white mark for rhythm, then S in green to release (late risks a No Ball and Free Hit). When a catch pops up, click or press S in the green ring.',
    },
    {
      title: 'Live Trial Balls',
      body: 'Bowl 2 unrecorded trial balls to test your line, length, and release timing. Trial balls do not count toward the match.',
    },
  ],
}
function startWalkthrough(role, manual = false) {
  if (!g) return
  if (!manual && role === 'bat' && tutBatDone) return
  if (!manual && role === 'bowl' && tutBowlDone) return
  wt = { role, step: 0, trialsLeft: 2, totalTrials: 2, inTrial: false }
  renderWalkthrough()
}
function finishWalkthrough(skipped = false) {
  if (!wt) return
  if (wt.role === 'bat') {
    tutBatDone = true
    save('tutBatDone', true)
  } else {
    tutBowlDone = true
    save('tutBowlDone', true)
  }
  const doneRole = wt.role
  wt = null
  show('walkthrough', false)
  popup(skipped ? 'WALKTHROUGH SKIPPED' : (doneRole === 'bat' ? 'BATTING READY' : 'BOWLING READY'), 'small')
  if (g) ready()
}
function renderWalkthrough() {
  const el = $('walkthrough')
  if (!el) return
  if (!wt || !g || paused) {
    el.hidden = true
    return
  }
  const steps = wtGuides[wt.role]
  const cur = steps[wt.step]
  const isTrial = wt.step === steps.length - 1
  const pct = Math.round(((wt.step + 1) / steps.length) * 100)
  let nextLabel = 'Next →'
  if (isTrial) {
    if (wt.trialsLeft <= 0) nextLabel = 'Start match →'
    else if (g.phase === 'result') nextLabel = 'Next trial (' + wt.trialsLeft + ' left)'
    else nextLabel = wt.role === 'bat' ? 'Face trial (' + wt.trialsLeft + ')' : 'Bowl trial (' + wt.trialsLeft + ')'
  }
  const badgeText = isTrial
    ? (wt.role === 'bat' ? 'Batting trial' : 'Bowling trial') + ' · ' + Math.max(0, wt.trialsLeft) + '/' + wt.totalTrials + ' left'
    : (wt.role === 'bat' ? 'Batting guide' : 'Bowling guide')
  el.hidden = false
  el.innerHTML =
    '<div class="wt-top"><span class="wt-badge">' + badgeText + '</span><span class="wt-step">Step ' + (wt.step + 1) + ' of ' + steps.length + '</span></div>' +
    '<h4>' + cur.title + '</h4>' +
    '<p>' + guideText(cur.body) + '</p>' +
    '<div class="wt-bar"><i style="width:' + pct + '%"></i></div>' +
    '<div class="wt-actions">' +
    '<button type="button" class="wt-skip" id="wtSkip">Skip</button>' +
    '<button type="button" class="wt-next" id="wtNext">' + nextLabel + '</button>' +
    '</div>'
  $('wtSkip').onclick = () => finishWalkthrough(true)
  $('wtNext').onclick = () => {
    if (!wt) return
    if (wt.step < steps.length - 1) {
      wt.step++
      renderWalkthrough()
      return
    }
    if (wt.trialsLeft <= 0) {
      finishWalkthrough(false)
      return
    }
    if (g.phase === 'result') next()
    else if (g.phase === 'ready') play()
  }
}
function showOverRecap() {
  const el = $('over-recap')
  if (!el || !s || s.balls === 0 || s.balls % 6 !== 0 || s.history.at(-1) === 'Wd' || done(s, limit, target) || practice || wt) return
  if (s.recapShownFor === s.balls) return
  s.recapShownFor = s.balls
  const overNum = Math.floor(s.balls / 6)
  const opp = team(1 - s.side)
  const prevIdx = s.previousBowler ?? s.bowler
  const prevStats = s.bowling?.[prevIdx]
  const pitchDots = (s.pitch || []).slice(-6)
  const onPatchCount = pitchDots.filter((d) => d.inPatch).length
  el.innerHTML = overRecapCard({
    overNum,
    scoreText: team(s.side).code + ' ' + s.score + '/' + s.wickets,
    overRuns: s.overRuns?.at(-1) ?? 0,
    overWkts: s.overWickets?.at(-1) ?? 0,
    balls: s.history.slice(-6),
    bowlerName: opp.players[prevIdx],
    bowlerStats: prevStats,
    isBowling: !g?.batting,
    pitchDots,
    onPatchCount,
  })
  el.hidden = false
  show('conditions', false)
  if ($('orBowl')) $('orBowl').onclick = () => { el.hidden = true; chooseBowler() }
  if ($('orField')) $('orField').onclick = () => { el.hidden = true; openFieldEditor() }
  if ($('orOk')) $('orOk').onclick = () => { el.hidden = true }
  clearTimeout(showOverRecap._t)
  showOverRecap._t = setTimeout(() => { el.hidden = true }, 4800)
}
function renderBowlArc(pos, locked = false, note = '', rhythmText = '') {
  if (g.purist) { show('bowl-arc',false); return }
  const el = $('bowl-arc')
  if (!el) return
  const p = clamp(pos, 0, 1)
  // Single source of truth: p=0 bottom (48.8,128.3) -> p=0.5 mid-left apex (16,80) -> p=1.0 top (48.8,31.7)
  const cx = 68, cy = 80, rad = 52
  const arcPt = (u, r = rad) => {
    const a = 0.62 * Math.PI + clamp(u, 0, 1) * (0.76 * Math.PI)
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
  }
  const [sx, sy] = arcPt(0)
  const [ex, ey] = arcPt(1)
  const [nx, ny] = arcPt(p)
  const arcPath = 'M ' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ' A ' + rad + ' ' + rad + ' 0 0 1 ' + ex.toFixed(1) + ' ' + ey.toFixed(1)
  const ticks = strides.map((bt, i) => {
    const tp = bt / (2 * releaseAt)
    const [x1, y1] = arcPt(tp, rad - 7.5)
    const [x2, y2] = arcPt(tp, rad + 7.5)
    const hit = g?.taps?.[i] != null
    return '<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + (hit ? '#bfff3d' : '#ffffffd8') + '" stroke-width="' + (hit ? '2.8' : '2.2') + '" stroke-linecap="round"/>'
  }).join('')
  const label = keyHint(note) || (locked ? 'RELEASED' : p > 0.43 && p < 0.57 ? 'RELEASE' : p > 0.85 ? 'NO BALL' : 'STRIDE')
  const col = p > 0.85 ? '#ff6b7a' : p > 0.43 && p < 0.57 ? '#bfff3d' : '#e6eefb'
  const onPatch = g && !g.batting && inWicketPatch(g.line, g.length, currentPatch())
  // Highlight golden wicket-patch zone right behind the green apex when aimed inside the Danger Patch!
  const [px1, py1] = arcPt(0.41)
  const [px2, py2] = arcPt(0.59)
  const patchArc = onPatch
    ? '<path d="M ' + px1.toFixed(1) + ' ' + py1.toFixed(1) + ' A ' + rad + ' ' + rad + ' 0 0 1 ' + px2.toFixed(1) + ' ' + py2.toFixed(1) +
      '" fill="none" stroke="#ffd166" stroke-width="19" stroke-linecap="round" opacity="0.48"/>'
    : ''
  el.classList.toggle('locked', locked)
  el.innerHTML =
    '<svg viewBox="0 0 96 176" aria-hidden="true">' +
    '<defs><linearGradient id="baGrad" x1="0" y1="1" x2="0" y2="0">' +
    '<stop offset="0%" stop-color="#35a852"/><stop offset="42%" stop-color="#bfff3d"/>' +
    '<stop offset="58%" stop-color="#bfff3d"/><stop offset="78%" stop-color="#ffbe55"/><stop offset="100%" stop-color="#ff5d6e"/>' +
    '</linearGradient></defs>' +
    patchArc +
    '<path d="' + arcPath + '" fill="none" stroke="rgba(7,17,32,0.78)" stroke-width="14" stroke-linecap="round"/>' +
    '<path d="' + arcPath + '" fill="none" stroke="url(#baGrad)" stroke-width="7.5" stroke-linecap="round"/>' +
    ticks +
    '<circle cx="' + nx.toFixed(1) + '" cy="' + ny.toFixed(1) + '" r="6.5" fill="#fff" stroke="#081325" stroke-width="2.2"/>' +
    '<rect x="6" y="139" width="84" height="30" rx="8" fill="rgba(7,17,32,0.86)" stroke="' + (onPatch ? 'rgba(255,209,102,0.68)' : 'rgba(214,232,255,0.28)') + '" stroke-width="1"/>' +
    '<text x="48" y="152" text-anchor="middle" fill="' + col + '" font-size="9" font-weight="900" letter-spacing="0.06em" stroke="none">' + label + '</text>' +
    (onPatch && !locked
      ? '<text x="48" y="164" text-anchor="middle" fill="#ffd166" font-size="8" font-weight="800" letter-spacing="0.06em" stroke="none">WICKET PATCH</text>'
      : rhythmText ? '<text x="48" y="164" text-anchor="middle" fill="#c8d6ea" font-size="9" font-weight="700" letter-spacing="0.08em" stroke="none">' + rhythmText + '</text>' : '') +
    '</svg>'
  el.hidden = false
}
function ready() {
  clearReview()
  s.reviews ??= [2, 2]
  const opp=team(1-s.side), over=Math.floor(s.balls/6)
  if(s.over!==over){
    s.previousBowler=s.bowler
    s.over=over
    s.bowler=bowlOrder(opp,over)
    if(s.bowler===s.previousBowler)s.bowler=opp.attack.find(i=>i!==s.previousBowler)
  }
  const bowler=opp.xi[s.bowler],batter=team(s.side).xi[s.striker]
  const pace=isPace(bowler)
  const names=bowlingArsenal(bowler)
  const same = g && g.batting === (s.side === 0) && s.balls > 0
  g = {
    bowler,batter,names,pace,hand:batter.hand==='L'?-1:1,arm:['pl','sla','lws'].includes(bowler.style)?-1:1,
    ballSeq: (s.balls || 0) + (s.wides || 0) + (s.noBalls || 0),
    batting: mpMode === 'local' ? true : mpMode === 'online' ? s.side === mySeat : s.side === 0,
    phase: 'ready',
    clock: 0,
    time: 0,
    post: 0,
    progress: 0,
    shot: null,
    delivery: null,
    res: null,
    replay: false,
    mode: same ? clamp(g.mode || 0, 0, names.length - 1) : 0,
    around: same ? !!g.around : false,
    line: same ? g.line : 0,
    length: same ? g.length : 5.2,
    fieldPreset: same ? g.fieldPreset : 'Balanced',
    angle: same ? g.angle : 0,
    purist,
    power: shotPower({power:s.power}),
    foot: purist ? (same && g.foot === 'back' ? 'back' : 'front') : same ? g.foot || 'auto' : 'auto',
    creaseX: same ? g.creaseX || 0 : 0,
    loftPreview: false,
    blockPreview: false,
    selection: 'ground',
    taps: [],
    hold: 0,
    meterLinger: 0,
    throwEnd: 'keeper',
    pitchType: pitchId,
    ballAge: ballAgeRatio(),
    flyover: s.balls === 0 && !practice && !wt && match.length === 1 ? 2.6 : 0,
    wear: s.wear || 0,
    wearOver: s.wearOver || 0,
    wearAround: s.wearAround || 0,
    milestone: 0,
    jumboText: (venues[venueIdx] || venues[0]).name.toUpperCase() + '|' + team(s.side).code + ' ' + s.score + '/' + s.wickets + '|' + overText(s.balls) + ' OV · ' + (pitchTypes[pitchId]?.label || 'Normal').toUpperCase(),
    camera: s.side === 0 ? camPrefs.batCam : camPrefs.bowlCam,
    camHeight: camPrefs.height,
    camZoom: camPrefs.zoom,
    camFollow: camPrefs.follow,
    repeat: same ? g.repeat : 0,
    prev: same ? g.prev : '',
  }
  // The player sets the field while bowling; the CPU captain reads the situation while batting.
  const rule = fieldingRule(s.balls, limit, test, practice, s.superOver)
  const prevRulePhase = s.rulePhase
  s.rulePhase = rule.phase
  if (g.batting) {
    g.fieldPreset = setField(aiFieldFor())
    const fixed = enforceFieldRule(field, rule.maxOutside)
    if (fixed.moved) fixed.pts.forEach((p, i) => { field[i][0] = p[0]; field[i][1] = p[1] })
  } else {
    g.fieldPreset = setField(g.fieldPreset || (rule.phase === 'P1' ? 'Powerplay' : 'Balanced'))
    const fixed = enforceFieldRule(field, rule.maxOutside)
    if (fixed.moved) {
      fixed.pts.forEach((p, i) => { field[i][0] = p[0]; field[i][1] = p[1] })
      g.fieldPreset = 'Custom'
    }
    if (prevRulePhase && prevRulePhase !== rule.phase) {
      popup(rule.label.toUpperCase() + ' · MAX ' + rule.maxOutside + ' OUTSIDE', 'small')
    } else if (s.balls === 0 && !practice && !test) {
      popup(rule.label.toUpperCase() + ' · MAX ' + rule.maxOutside + ' OUTSIDE', 'small')
    } else if (fixed.moved) {
      popup('FIELD ADJUSTED · MAX ' + rule.maxOutside + ' OUTSIDE', 'small')
    }
  }
  updateMpBadge()
  $('runners').innerHTML = ''
  hideCatchQte()
  if ($('hawkeye-slot')) $('hawkeye-slot').innerHTML = ''
  scene.roster(team(s.side),opp,s)
  $('board').style.setProperty('--team',team(s.side).colour)
  g.bowlerLabel = opp.players[s.bowler] + (pace ? ' · PACE' : ' · SPIN') +
    ' · ' + Math.round((s.bowling?.[s.bowler]?.stamina ?? 1) * 100) + '%'
  $('event').innerHTML = ''
  show('meter', false)
  show('bowl-arc', false)
  if ($('over-recap')) $('over-recap').hidden = true
  board()
  controls()
  radar()
  updateCrowd()
  $('commentary').parentElement.className = 'ticker'
  const badge = $('ticker').querySelector('span')
  if (badge) badge.textContent = s.freeHit ? 'FREE HIT' : s.superOver ? 'SUPER OVER ' + s.superOver : practice ? 'PRACTICE' : tour ? (tour.stage === 'final' ? 'FINAL' : 'SEMI-FINAL') : 'LIVE'
  const buildLine = buildUp({
    batter: team(s.side).players[s.striker],
    bowler: opp.players[s.bowler],
    overs: overText(s.balls),
    score: s.score + '/' + s.wickets,
    target,
    needed: target ? Math.max(0, target - s.score) : 0,
    ballsLeft: limit - s.balls,
    freeHit: s.freeHit,
    balls: s.balls,
    wickets: s.wickets,
    batterRuns: s.batters[s.striker]?.runs || 0,
    history: s.history,
    ruleLabel: rule.label,
    ruleChanged: !!(prevRulePhase && prevRulePhase !== rule.phase),
    newOver: s.balls > 0 && s.balls % 6 === 0 && s.history.at(-1) !== 'Wd',
    venue: (venues[venueIdx] || venues[0]).name,
    teamName: team(s.side).name,
  })
  $('commentary').textContent = buildLine
  const importantBuild =
    s.freeHit ||
    (prevRulePhase && prevRulePhase !== rule.phase) ||
    (s.balls > 0 && s.balls % 6 === 0) ||
    (s.batters[s.striker]?.runs >= 44 && s.batters[s.striker]?.runs < 50) ||
    (s.batters[s.striker]?.runs >= 94 && s.batters[s.striker]?.runs < 100) ||
    (target && limit - s.balls <= 12) ||
    s.history.slice(-2).every((x) => x === 'W') ||
    s.history.slice(-2).every((x) => x === 4 || x === 6)
  if (importantBuild && s.balls > 0) {
    say(buildLine, { mood: 'build', force: false })
  }
  if (mpMode === 'cpu' && !purist && !s.superOver && !practice && !wt && s.balls === 0 && !s.history.length) {
    if (g.batting && !tutBatDone) { show('conditions', false); startWalkthrough('bat') }
    else if (!g.batting && !tutBowlDone) { show('conditions', false); startWalkthrough('bowl') }
  } else if (wt) {
    show('conditions', false)
    renderWalkthrough()
  }
  if (!wt && s.balls > 0 && s.balls % 6 === 0 && s.history.at(-1) !== 'Wd') {
    showOverRecap()
  }
}
function updateCrowd() {
  const bed = s ? crowdBed(s.score, s.balls, limit, target, s.wickets) : 0.042
  setCrowdBed(bed)
}
function board() {
  scoreboard(s, team(s.side), team(1 - s.side), limit, target, practice, test)
}
function radar() {
  const mirror = camFacing()
  // Align radar orientation 1:1 with the active 3D camera screen axes (det(-I)=+1 keeps handedness):
  // Broadcast (mirror=-1): +X=LEFT, -Z (bowler)=DOWN, +Z (keeper)=UP
  // Batter Close (mirror=+1): +X=RIGHT, -Z (bowler)=UP, +Z (keeper)=DOWN
  const cx = 70 + mirror * (g.creaseX || 0) * 14
  const cy = 70 + mirror * strikerZ
  const r = g.blockPreview ? 22 : g.loftPreview ? 58 : 48
  const spread = g.blockPreview ? 0.28 : 0.26
  const aim = strokeFit(g.shot ? g.shot.style : g.selection, null, g.angle, g.hand).angle
  const x = cx + mirror * r * Math.sin(aim)
  const y = cy - mirror * r * Math.cos(aim)
  const x1 = cx + mirror * r * Math.sin(aim - spread)
  const y1 = cy - mirror * r * Math.cos(aim - spread)
  const x2 = cx + mirror * r * Math.sin(aim + spread)
  const y2 = cy - mirror * r * Math.cos(aim + spread)
  const arcCol = g.blockPreview ? '#4be1ff' : g.loftPreview ? '#ffc83d' : '#bcff43'
  const bSideX = 70 + mirror * g.arm * (g.around ? -1 : 1) * 9
  const bSideY = 70 - mirror * 14
  const creaseLabel =
    (g.creaseX || 0) > 0.12 ? (g.hand === 1 ? 'OFF' : 'LEG') : (g.creaseX || 0) < -0.12 ? (g.hand === 1 ? 'LEG' : 'OFF') : 'MID'
  const rule = fieldingRule(s.balls, limit, test, practice, s.superOver)
  const outIdx = new Set(outsideFielders(field))
  const illegalOut = outIdx.size > rule.maxOutside
  const ringR = Math.round(innerRing * (68 / 66))
  $('radar').innerHTML =
    '<svg viewBox="0 0 140 162"><circle cx="70" cy="70" r="68" fill="#081932bf" stroke="#ffffffa6"/><circle cx="70" cy="70" r="' + ringR + '" fill="none" stroke="#ffffff68" stroke-dasharray="3 4"/><rect x="67" y="59" width="6" height="22" fill="#dccda7"/>' +
    (g.phase === 'hit' && (!g.res.miss || g.res.byes)
      ? '<path id="shot-path" fill="none" stroke="#bfff40" stroke-width="1.6"/>' +
        '<rect id="return-bg" x="18" y="141" width="104" height="18" rx="9" fill="#081932e8" stroke="#ffffff40" stroke-width="0.9" visibility="hidden"/><text id="return-label" x="70" y="153.5" font-size="9" font-weight="900" text-anchor="middle" fill="#fff" stroke="none"/>'
      : g.batting
      ? '<path d="M' +
        cx.toFixed(1) +
        ' ' +
        cy.toFixed(1) +
        'L' +
        x1.toFixed(1) +
        ' ' +
        y1.toFixed(1) +
        'A' +
        r +
        ' ' +
        r +
        ' 0 0 1 ' +
        x2.toFixed(1) +
        ' ' +
        y2.toFixed(1) +
        'Z" fill="' +
        arcCol +
        '38" stroke="' +
        arcCol +
        '99" stroke-width="1"/>' +
        '<path d="M' +
        cx.toFixed(1) +
        ' ' +
        cy.toFixed(1) +
        'L' +
        x.toFixed(1) +
        ' ' +
        y.toFixed(1) +
        '" stroke="' +
        arcCol +
        '" stroke-width="2.6"/><circle cx="' +
        x.toFixed(1) +
        '" cy="' +
        y.toFixed(1) +
        '" r="3.6" fill="' +
        arcCol +
        '"/><circle cx="' +
        cx.toFixed(1) +
        '" cy="' +
        cy.toFixed(1) +
        '" r="2.8" fill="#fff"/>' +
        '<rect x="16" y="141" width="108" height="18" rx="9" fill="#081932e8" stroke="' + arcCol + '66" stroke-width="0.9"/><text x="70" y="153.5" text-anchor="middle" fill="' +
        arcCol +
        '" font-size="9" font-weight="800" stroke="none">' +
        creaseLabel +
        (g.loftPreview ? ' · LOFT' : g.blockPreview ? ' · DEF' : '') +
        '</text>'
      : '<circle cx="' +
        bSideX.toFixed(1) +
        '" cy="' + bSideY.toFixed(1) + '" r="3.4" fill="#ffc83d"/><rect x="8" y="141" width="124" height="18" rx="9" fill="#081932e8" stroke="' + (illegalOut ? '#ff6b7a88' : '#ffc83d66') + '" stroke-width="0.9"/><text x="70" y="153.5" text-anchor="middle" fill="' +
        (illegalOut ? '#ff6b7a' : '#ffc83d') +
        '" font-size="8.4" font-weight="800" stroke="none">' +
        (g.around ? 'AROUND' : 'OVER') +
        ' · ' +
        outIdx.size +
        '/' +
        rule.maxOutside +
        ' OUT</text>') +
    field
      .map(([a, b], i) => {
        const isOut = outIdx.has(i)
        const fill = isOut ? (illegalOut ? '#ff5a6a' : '#ffd166') : '#f6fbff'
        return '<circle cx="' + (70 + mirror * a) + '" cy="' + (70 + mirror * b) + '" r="' + (isOut ? '3.7' : '3.2') + '" fill="' + fill + '"/>'
      })
      .join('') +
    (g.phase === 'hit' && (!g.res.miss || g.res.byes)
      ? '<circle id="live-ball" r="4" fill="#bfff40" stroke="#101b29" stroke-width="1.4"/>' : '') +
    '</svg>'
}
function trackRadar() {
  const ball = $('live-ball')
  if (!ball) return
  const r = g.res
  const [x, , z] = r.position(g.post)
  const mirror = camFacing()
  const px = (70 + mirror * x).toFixed(1), py = (70 + mirror * z).toFixed(1)
  const gathered = g.post >= r.pickup && r.throwing
  const thrown = gathered && g.post >= r.pickup + gatherSeconds(r.byes)
  const home = r.overthrowStart ?? r.duration
  const label = g.post >= home ? '' : thrown ? 'RETURN' : gathered ? 'PICKUP' : ''
  const tag = $('return-label')
  const bg = $('return-bg')
  if (tag.textContent !== label) {
    tag.textContent = label
    if (bg) bg.setAttribute('visibility', label ? 'visible' : 'hidden')
  }
  let path = 'M70 ' + (70 + mirror * strikerZ).toFixed(1)
  if (gathered) {
    const [a, , b] = r.position(r.pickup)
    path += 'L' + (70 + mirror * a).toFixed(1) + ' ' + (70 + mirror * b).toFixed(1)
  }
  $('shot-path').setAttribute('d', path + 'L' + px + ' ' + py)
  ball.setAttribute('cx', px)
  ball.setAttribute('cy', py)
  ball.setAttribute('fill', thrown ? '#ffc754' : '#bfff40')
}
const button = (action, label, key = '', cls = 'pick') =>
  '<button data-action="' +
  action +
  '" class="' +
  cls +
  '">' +
  (key ? '<kbd>' + keyHint(key) + '</kbd>' : '') +
  label +
  '</button>'
function currentPatch() {
  return wicketPatch({
    pace: g?.pace,
    mode: g?.mode,
    hand: g?.hand,
    pitchType: pitchId,
    around: !!g?.around,
  })
}
function bowlingTarget() {
  const line = g.line * g.hand
  const wp = currentPatch()
  const onSpot = inWicketPatch(g.line, g.length, wp)
  return lengthName(g.length) + ' · ' + (line > 0.14 ? 'Outside off' : line < -0.14 ? 'Leg side' : 'Stumps') +
    (onSpot ? ' · ' + wp.label + ' (HIGH WICKET)' : ' · Aim gold patch')
}
const shots = ['ground', 'loft', 'block', 'advance', 'scoop', 'helicopter', 'reverse', 'uppercut']
const shotTitles = ['Drive', 'Loft', 'Defend', 'Advance', 'Scoop', 'Helicopter', 'Reverse', 'Uppercut']
function shotType(k) {
  return k === 'block' ? 2 : ['ground','advance','reverse'].includes(k) ? 0 : 1
}
function chooseShot(k) {
  g.selection = k
  g.blockPreview = k === 'block'
  g.loftPreview = shotType(k) === 1
  controls()
  radar()
}
function guideText(text) {
  const arrows = ['ArrowLeft','ArrowUp','ArrowDown','ArrowRight']
  const aim = arrows.every(k => keymap[k] === k) ? 'Arrows' : arrows.map(binding).join(' ')
  const presets = keyHint('1-8') === '1-8' ? '1-8' : Array.from({length:8},(_,i) => binding('Digit'+(i+1))).join(' ')
  return keyHint(text.replace(/1-8/g,'{presets}').replace(/\b(?:[Aa]rrow keys|Arrows)\b/g,'{aim}'))
    .replaceAll('{aim}',aim).replaceAll('{presets}',presets)
}
function showPower() {
  const visible = g.batting && !g.shot && !g.replay && !g.review && ['ready','run','flight'].includes(g.phase)
  show('power-control',visible)
  if (!visible) return
  $('power-level').value = g.power
  $('power-readout').textContent = g.power + '%'
  $('power-control').classList.toggle('boost',g.power > 100)
  $('power-control').style.setProperty('--fill',(g.power-60)/60*100 + '%')
}
function adjustPower(value) {
  if (!g || paused || !overlay.hidden || $('power-control').hidden || g.shot || g.replay) return
  g.power = s.power = shotPower({power:value})
  showPower()
}
$('power-level').oninput = e => adjustPower(Number(e.target.value))
$('power-down').onclick = () => adjustPower(g.power - 5)
$('power-up').onclick = () => adjustPower(g.power + 5)
function controls() {
  game.classList.toggle('purist',g.purist)
  game.classList.toggle('no-bat-guide',g.purist && g.batting && !['hit','result'].includes(g.phase))
  showPower()
  if (g.review) { dock.innerHTML = ''; return }
  const { phase, batting, mode, replay } = g
  const fLabel = g.foot === 'front' ? 'Front foot' : g.foot === 'back' ? 'Back foot' : 'Auto foot'
  let hint = '',
    line = ''
  if (replay) {
    line = button('skip', 'End replay', 'Enter')
    hint = 'REPLAY &nbsp; • &nbsp; Slow motion'
  } else if (phase === 'ready') {
    if (batting) {
      hint = mpMode === 'online'
        ? (s.freeHit ? 'FREE HIT &nbsp;·&nbsp; ' : '') + 'Waiting for opponent bowler &nbsp;·&nbsp; Arrows aim &nbsp;·&nbsp; Z/X crease'
        : (s.freeHit ? 'FREE HIT &nbsp;·&nbsp; ' : '') + 'Arrows aim &nbsp;·&nbsp; Z/X shuffle crease &nbsp;·&nbsp; 1–8 choose shot &nbsp;·&nbsp; Space times it'
      line =
        button('shuffleL', '←', 'Z') +
        button('shuffleR', '→', 'X') +
        button('foot', fLabel, 'Q') +
        button('selectShot', shotTitles[shots.indexOf(g.selection)], '1–8') +
        (mpMode === 'online' ? '' : button('play', 'Face ball', 'Enter', 'primary'))
    } else {
      const rule = fieldingRule(s.balls, limit, test, practice, s.superOver)
      const outCount = outsideFielders(field).length
      hint =
        '<span class="field-rule-tag">' +
        rule.label +
        ' · ' +
        outCount +
        '/' +
        rule.maxOutside +
        ' outside</span> &nbsp;·&nbsp; ' +
        '<span id="bowling-target">' + bowlingTarget() + '</span>' +
        ' &nbsp;·&nbsp; ' +
        (g.around ? 'Around' : 'Over') +
        ' the wicket &nbsp;·&nbsp; 1–8 delivery'
      line =
        (!s.superOver && s.balls % 6 === 0 && s.history.at(-1) !== 'Wd' ? button('chooseBowler', 'Bowler', 'F') : '') +
        g.names
          .map((m, i) => button('mode' + i, m, i + 1, i === mode ? 'pick selected' : 'pick'))
          .join('') +
        button('around', g.around ? 'Around' : 'Over', 'O') +
        button('field', g.fieldPreset, 'V') +
        button('fieldedit', 'Set field', 'G') +
        button('play', 'Run up', 'Enter', 'primary')
    }
  } else if ((phase === 'run' || phase === 'flight') && batting && !g.shot) {
    line =
      (phase === 'run' ? button('foot', fLabel, 'Q') : '') +
      (g.selection === 'ground' ? button('ground', 'Play', 'S') :
        button('timed', shotTitles[shots.indexOf(g.selection)], 'Space', 'primary')) +
      button('loft', 'Loft', 'Shift+S') +
      button('advance', 'Advance', 'D') +
      button('block', 'Block', 'W') +
      button('scoop', 'Scoop', 'E') +
      button('helicopter', 'Heli', 'T') +
      button('reverse', 'Rev', 'Y') +
      button('uppercut', 'Uppercut', 'U')
  } else if (phase === 'hit' && batting && !g.settled && (!g.res.miss || g.res.byes)) {
    line =
      button('go', 'Run', 'D', 'primary') +
      (g.runner?.active && !g.runner.diveUsed ? button('dive', 'Dive', 'Space') : '') +
      button('cancel', 'Cancel', 'A')
  } else if (phase === 'run' && !batting) {
    line = button('beat', 'Stride', 'J') + button('release', 'Release', 'S', 'primary')
  } else if (phase === 'result') {
    const ended = done(s, limit, target)
    const secs = ended || (wt && wt.trialsLeft <= 0) ? 0 : Math.max(1, Math.ceil(5 - (g.clock || 0)))
    line =
      button('replay', 'Replay', 'R') +
      button(
        'next',
        wt
          ? (wt.trialsLeft <= 0 ? 'Start match' : 'Next trial (' + secs + 's)')
          : ended
            ? (target ? (!test && s.score === target - 1 ? 'Super Over' : 'Match result') : 'Innings break')
            : 'Next ball (' + secs + 's)',
        'Enter',
        'primary',
      )
  }
  dock.innerHTML =
    (hint ? '<div class="hint">' + guideText(hint) + '</div>' : '') +
    (line ? '<div class="line">' + line + '</div>' : '')
}
function changePhase(phase) {
  g.phase = phase
  if (phase === 'hit' || phase === 'run') {
    radar()
    if (phase === 'hit') trackRadar()
  }
  g.clock = 0
  controls()
  if (wt) renderWalkthrough()
}
function bowl(params){
  return delivery({
    ...params,
    around: !!g.around,
    bowler: g.bowler,
    batter: g.batter,
    conf: s.batters[s.striker].conf,
    label: g.names[params.mode],
    pitchType: pitchId,
    weather: matchWeather.id,
    wind: matchWeather,
    ballAge: ballAgeRatio(),
    boundary: (venues[venueIdx] || venues[0]).radius,
    wear: s.wear || 0,
    wearOver: s.wearOver || 0,
    wearAround: s.wearAround || 0,
    stamina: s.bowling?.[s.bowler]?.stamina ?? 1,
    freeHit: !!s.freeHit,
  })
}
function play() {
  if (mpMode === 'online' && g.batting) return // Batter waits for bowler's synced delivery packet
  g.flyover = 0
  show('over-recap', false)
  clearTimeout(showOverRecap._t)
  if (wt && wt.step < wtGuides[wt.role].length - 1) {
    wt.step = wtGuides[wt.role].length - 1
    renderWalkthrough()
  }
  if (g.batting) {
    const left = Math.max(1, limit - s.balls)
    g.delivery = bowl(computerDelivery(g.pace, g.hand, left, target ? (target - s.score) * 6 / left : 7))
  } else {
    g.error = undefined
    g.taps = []
    show('meter', false)
  }
  changePhase('run')
}
// Sample the live clock between frames, excluding long stalls and tab switches.
function inputClock() {
  const age = performance.now() - last
  return g.clock + (age > 0 && age < 85 ? age / 1000 : 0)
}
function timingNote(offset, seconds) {
  const ms = Math.round(Math.abs(offset) * seconds * 1000)
  return ms < 5 ? 'on time' : ms + ' ms ' + (offset < 0 ? 'early' : 'late')
}
function contactSummary(r) {
  if (!g.batting) {
    const release = Number.isFinite(g.error) ? ' · Release ' + timingNote(g.releaseOffset ?? g.error / 2.25, 1) : ''
    return 'Bat ' + r.feedback.toLowerCase() + release +
      (g.taps.length ? ' · Rhythm ' + Math.round(g.rhythm * 100) + '%' : '')
  }
  if (!g.savedShot) return r.feedback
  const timing = timingNote(g.savedShot.t - idealContact, flightSeconds())
  return ['Early', 'Late'].includes(r.feedback) ? timing : r.feedback + ' · ' + timing
}
function flightSeconds() {
  return flightDuration(g.delivery.flight, g.batting, level, g.purist && mpMode !== 'online')
}
function release() {
  if (g.error !== undefined) return
  g.releaseOffset = inputClock() - releaseAt
  const { error: aimError, rhythm } = releaseModel(g.taps, g.releaseOffset)
  g.error = aimError
  g.rhythm = rhythm
  show('meter', false)
  const id = g.mode + '-' + Math.round(g.line * 4) + '-' + Math.round(g.length)
  g.repeat = g.prev === id ? g.repeat + 1 : 0
  g.prev = id
  const error = g.error * [0.62, 0.87, 1][level]
  const isNoBall = g.releaseOffset * 2.25 > 0.88 && !practice
  const sideDir = g.line > 0 ? -1 : 1
  const wp = currentPatch()
  const hitPatch = inWicketPatch(g.line, g.length, wp)
  g.delivery = bowl({
    line: g.line,
    length: g.length,
    mode: g.mode,
    error,
    side: sideDir,
    noBall: isNoBall,
  })
  g.delivery.inPatch = hitPatch && !isNoBall && Math.abs(g.error) < 0.34
  if (mpMode === 'online') {
    pendingShot = null
    g.cpu = null
    net.send({
      type: 'delivery',
      line: g.line,
      length: g.length,
      mode: g.mode,
      around: !!g.around,
      error,
      side: sideDir,
      noBall: isNoBall,
      label: g.names[g.mode],
    })
  } else {
    g.cpu = computerShot(
      g.delivery,
      error,
      level,
      g.repeat,
      target ? ((target - s.score) * 6) / Math.max(1, limit - s.balls) : 7,
      { wickets: s.wickets, ballsLeft: limit - s.balls },
    )
  }
  const perfect = Math.abs(g.error) < 0.18
  const deadly = perfect && g.delivery.inPatch
  const rhythmDots = strides.map((_, i) => g.taps[i] != null ? (g.taps[i] > 0.56 ? '●' : '◐') : '×').join(' ')
  renderBowlArc(g.clock / (2 * releaseAt), true, isNoBall ? 'NO BALL' : deadly ? 'DEADLY SPOT' : perfect ? 'PERFECT' : g.error < 0 ? 'EARLY' : 'LATE', rhythmDots)
  clearTimeout(renderBowlArc._t)
  renderBowlArc._t = setTimeout(() => { show('bowl-arc', false) }, 1150)
  dock.innerHTML =
    '<div class="hint">' +
    (isNoBall ? 'OVERSTEPPED — NO BALL!' : deadly ? 'DEADLY SPOT — High wicket chance!' : perfect ? 'Perfect release' : g.error < 0 ? 'Early release' : 'Late release') +
    '</div>'
  popup(isNoBall ? 'NO BALL!' : deadly ? 'DEADLY SPOT!' : perfect ? 'PERFECT' : g.error < 0 ? 'EARLY' : 'LATE', isNoBall ? 'bad' : perfect ? 'good' : 'bad')
}
function swing(type, advance = false, style = '') {
  if (g.shot || !g.batting || g.replay) return
  if (g.phase === 'flight' || (g.phase === 'run' && g.clock > 1.38)) {
    const t = g.phase === 'flight' ? inputClock() / flightSeconds() : 0
    if (t > 1) return
    g.shot = { angle: g.angle, t, type, advance, style, foot: g.foot || 'auto', creaseX: g.creaseX || 0, power:shotPower({type,power:g.power}) }
    g.padBlock = contactModel(g.delivery, g.shot, level).padBlock
    if (mpMode === 'online') net.send({ type: 'shot', shot: g.shot })
    controls()
  }
}
function clearReview() {
  show('drs', false)
  $('drs').replaceChildren()
  delete game.dataset.review
}
function paintReview() {
  const v = g.review
  game.dataset.review = v.stage
  drawReview($('drs'), v, team(v.side).code, s.reviews[v.side], button)
}
function beginReview() {
  g.review = startReview(g.appeal, s, 0, mpMode === 'local', practice)
  g.appeal = null
  popup('')
  show('meter', false)
  show('conditions', false)
  $('runners').replaceChildren()
  dock.innerHTML = ''
  if (g.review.stage === 'accept') return finishReview()
  paintReview()
}
function finishReview() {
  if (!g.review) return
  decideReview(g.review, s, g.res)
  const out = g.res.out
  if (out) fx(out === 'Caught' ? 'caught' : out === 'Lbw' ? 'out' : out === 'Stumped' ? 'stumped' : 'runout')
  g.sounded = true
  g.review = null
  clearReview()
  result()
}
function updateReview(dt, input) {
  const v = g.review
  v.elapsed += dt
  if (v.stage === 'offer') {
    if (input === 'review') {
      v.stage = 'evidence'
      v.elapsed = 0
    } else if (input === 'accept' || input === 'play' || v.elapsed >= challengeSeconds) return finishReview()
  } else if (v.stage === 'evidence') {
    if (input === 'skip' || input === 'play' || v.elapsed >= evidenceSeconds) decideReview(v, s, g.res)
  } else if (input === 'continue' || input === 'play' || v.elapsed >= 2.4) return finishReview()
  paintReview()
}
function replay() {
  g.replay = true
  g.actionTime = 0
  g.progress = 0
  g.post = 0
  g.shot = null
  g.bounced = false
  g.sounded = false
  g.dived = false
  $('event').innerHTML = ''
  if ($('hawkeye-slot') && g.res?.hawkEye && (g.res.miss || g.res.out === 'Lbw' || g.res.out === 'Bowled')) {
    $('hawkeye-slot').innerHTML = hawkEyeBadge(g.res)
  }
  changePhase('run')
  g.clock = 0.77
  popup('')
}
function popup(text, kind = '') {
  const el = $('popup')
  if (!el) return
  if (text) {
    el.className = ''
    void el.offsetWidth
  }
  el.textContent = text
  el.className = text ? 'show ' + kind : ''
}
function aiFieldFor() {
  if (s.superOver) return 'Death'
  const rule = fieldingRule(s.balls, limit, test, practice, s.superOver)
  if (rule.phase === 'P1') return 'Powerplay'
  if (rule.phase === 'P2' && rule.maxOutside <= 4) return 'Balanced'
  const prog = s.balls / Math.max(1, limit)
  return prog > 0.78 ? 'Death' : s.wickets > 3 ? 'Defending' : 'Balanced'
}
function cycleField() {
  if (!g || g.batting || g.phase !== 'ready') return
  const rule = fieldingRule(s.balls, limit, test, practice, s.superOver)
  const legal = fieldNames.filter((n) => outsideFielders(fieldPresets[n]).length <= rule.maxOutside)
  const pool = legal.length ? legal : fieldNames
  const curIdx = pool.indexOf(g.fieldPreset)
  const nextName = pool[(curIdx + 1) % pool.length]
  g.fieldPreset = setField(nextName)
  const fixed = enforceFieldRule(field, rule.maxOutside)
  if (fixed.moved) fixed.pts.forEach((p, i) => { field[i][0] = p[0]; field[i][1] = p[1] })
  if (mpMode === 'online') net.send({ type: 'field', preset: g.fieldPreset, pts: field.map((p) => [...p]) })
  radar()
  controls()
  popup(g.fieldPreset.toUpperCase() + ' (' + outsideFielders(field).length + '/' + rule.maxOutside + ' OUT)', 'small')
}
function openFieldEditor(reopen = null) {
  if (!g) return
  popup('')
  paused = true
  held.clear()
  ambience(0)
  const rule = fieldingRule(s.balls, limit, test, practice, s.superOver)
  const SCALE = 142 / 66, C = 150
  const ringPx = innerRing * SCALE
  let pts = field.map((p) => [...p])
  let activePreset = g.fieldPreset || 'Custom'
  let drag = -1
  const toSvg = (p) => [C + p[0] * SCALE, C + p[1] * SCALE]
  const fromSvg = (sx, sy) => {
    let x = (sx - C) / SCALE, z = (sy - C) / SCALE
    const d = Math.hypot(x, z)
    if (d > 61) {
      x *= 61 / d
      z *= 61 / d
    }
    if (Math.abs(x) < 6 && Math.abs(z) < 19) x = Math.sign(x || 1) * 6
    return [Math.round(x * 10) / 10, Math.round(z * 10) / 10]
  }
  const finish = () => {
    close()
    paused = false
    if (reopen) reopen()
    else if (g) updateCrowd()
  }
  const presetButtons = Object.keys(fieldPresets)
    .filter((n) => n !== 'Custom')
    .map((n) => {
      const nOut = outsideFielders(fieldPresets[n]).length
      const illegal = nOut > rule.maxOutside
      return (
        '<button type="button" data-preset="' +
        n +
        '" class="' +
        (activePreset === n ? 'chosen ' : '') +
        (illegal ? 'restricted' : '') +
        '" title="' +
        nOut +
        ' outside circle' +
        (illegal ? ' — exceeds ' + rule.label + ' limit of ' + rule.maxOutside : '') +
        '">' +
        n +
        ' <small>(' +
        nOut +
        ')</small></button>'
      )
    })
    .join('')
  const mark = (i) => {
    const [sx, sy] = toSvg(pts[i])
    return (
      '<g class="fielder' + (i === 0 ? ' fixed' : '') + '" data-i="' + i + '" transform="translate(' + sx.toFixed(1) + ',' + sy.toFixed(1) + ')"><circle r="' + (i === 0 ? 10 : 13) + '"/><text y="4.5">' + (i === 0 ? 'K' : i) + '</text></g>'
    )
  }
  modal(
    'Field settings',
    '<div id="fieldRule" class="field-rule"><div><strong>' +
      rule.label +
      '</strong><small>' +
      rule.note +
      '</small></div><span class="count" id="fieldCount">0/' +
      rule.maxOutside +
      ' OUT</span></div>' +
      '<div class="field-presets" id="fieldPresets">' +
      presetButtons +
      '</div>' +
      '<div class="fieldmap"><svg viewBox="0 0 300 300" id="fieldsvg">' +
      '<circle cx="150" cy="150" r="142" class="rope"/>' +
      '<circle cx="150" cy="150" r="' + ringPx.toFixed(1) + '" class="ring"/>' +
      '<rect x="146" y="125" width="8" height="50" class="strip"/>' +
      '<rect x="146" y="137" width="8" height="1.6" class="crease"/>' +
      '<rect x="146" y="161" width="8" height="1.6" class="crease"/>' +
      [1, 2, 3, 4, 5, 6, 7, 8, 9].map(mark).join('') +
      mark(0) +
      '</svg></div>' +
      '<div class="fieldbar"><button id="fieldSave" class="primary">Save &amp; apply</button><button id="fieldFix" class="secondary" hidden>Pull excess inside</button><button id="fieldReset" class="secondary">Legal default</button></div>',
    finish,
  )
  const svg = $('fieldsvg')
  const update = () => {
    const outList = outsideFielders(pts)
    const outSet = new Set(outList)
    const over = outList.length > rule.maxOutside
    for (let i = 0; i < 10; i++) {
      const el = svg.querySelector('[data-i="' + i + '"]')
      const [sx, sy] = toSvg(pts[i])
      el.setAttribute('transform', 'translate(' + sx.toFixed(1) + ',' + sy.toFixed(1) + ')')
      if (i > 0) {
        el.classList.toggle('out', outSet.has(i) && !over)
        el.classList.toggle('illegal', outSet.has(i) && over)
      }
    }
    const ruleEl = $('fieldRule')
    ruleEl.classList.toggle('over', over)
    $('fieldCount').textContent = outList.length + ' / ' + rule.maxOutside + ' OUT'
    const small = ruleEl.querySelector('small')
    small.textContent = over
      ? rule.label + ': max ' + rule.maxOutside + ' outside! Move ' + (outList.length - rule.maxOutside) + ' inside the circle.'
      : rule.note
    $('fieldSave').disabled = over
    $('fieldFix').hidden = !over
    $('fieldPresets').querySelectorAll('button').forEach((b) => {
      b.classList.toggle('chosen', b.dataset.preset === activePreset)
    })
  }
  update()
  $('fieldPresets').querySelectorAll('[data-preset]').forEach((b) => {
    b.onclick = () => {
      activePreset = b.dataset.preset
      pts = fieldPresets[activePreset].map((p) => [...p])
      update()
    }
  })
  svg.querySelectorAll('.fielder:not(.fixed)').forEach((el) => {
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault()
      drag = +el.dataset.i
      activePreset = 'Custom'
      el.classList.add('dragging')
      try {
        svg.setPointerCapture(e.pointerId)
      } catch {}
    })
  })
  svg.addEventListener('pointermove', (e) => {
    if (drag < 0) return
    const r = svg.getBoundingClientRect()
    const sx = ((e.clientX - r.left) / r.width) * 300
    const sy = ((e.clientY - r.top) / r.height) * 300
    pts[drag] = fromSvg(sx, sy)
    update()
  })
  const drop = () => {
    if (drag >= 0) svg.querySelector('[data-i="' + drag + '"]')?.classList.remove('dragging')
    drag = -1
  }
  svg.addEventListener('pointerup', drop)
  svg.addEventListener('pointercancel', drop)
  $('fieldFix').onclick = () => {
    pts = enforceFieldRule(pts, rule.maxOutside).pts
    activePreset = 'Custom'
    update()
  }
  $('fieldReset').onclick = () => {
    const def = rule.phase === 'P1' ? 'Powerplay' : 'Balanced'
    activePreset = def
    pts = fieldPresets[def].map((p) => [...p])
    update()
  }
  $('fieldSave').onclick = () => {
    if (outsideFielders(pts).length > rule.maxOutside) return
    if (activePreset === 'Custom') {
      fieldPresets.Custom = pts.map((p) => [...p])
      if (!fieldNames.includes('Custom')) fieldNames.push('Custom')
      save('field', pts)
      if (g) g.fieldPreset = setField('Custom')
    } else {
      if (g) g.fieldPreset = setField(activePreset)
    }
    radar()
    controls()
    finish()
  }
}
function result() {
  const r = g.res
  const batTeam = team(s.side), bowlTeam = team(1 - s.side)
  const batterName = batTeam.players[s.striker], bowlerName = bowlTeam.players[s.bowler]
  const batterObj = s.batters[s.striker]
  const before = batterObj.runs
  const isTrial = !!(wt && !g.replay)
  if (isTrial) {
    wt.trialsLeft = Math.max(0, wt.trialsLeft - 1)
    if (wt.step < wtGuides[wt.role].length - 1) wt.step = wtGuides[wt.role].length - 1
  } else if (!g.replay) {
    s.pitch.push({ x: g.delivery.x, z: g.delivery.bounce, wide: !!r.wide, wicket: !!r.out, runs: r.runs || 0, inPatch: !!g.delivery.inPatch })
    if (!practice || !r.out) record(s, { ...r, around: !!g.around })
    board()
  }
  const after = batterObj.runs
  let milestoneLine = ''
  let hitMilestone = 0
  if (!g.replay && !isTrial && !r.out && !r.wide) {
    for (const m of [100, 50]) {
      if (before < m && after >= m) {
        milestoneLine = milestone(batterName, m)
        hitMilestone = m
        break
      }
    }
    if (milestoneLine) fx('milestone')
  }
  g.milestone = hitMilestone
  g.meterLinger = 0
  $('meter').classList.remove('linger')
  show('meter', false)
  // Player celebrations run in 3D on the field (huddles, bat raises, fist pumps) without screen confetti spam.
  if ($('hawkeye-slot')) $('hawkeye-slot').innerHTML = ''
  g.wear = s.wear || 0
  g.wearOver = s.wearOver || 0
  g.wearAround = s.wearAround || 0
  g.replay = false
  if (!r.extended) g.post = r.duration
  updateMpBadge()
  $('runners').innerHTML = ''
  const c = describe({ res: r, shot: g.shot, ball: g.delivery, batter: batterName, bowler: bowlerName })
  const line = milestoneLine ? milestoneLine + ' ' + c.line : c.line
  const kind = hitMilestone ? 'hot' : r.out ? 'out' : r.runs >= 4 || r.noBall ? 'hot' : ''
  const msBadge = isTrial
    ? '<span class="milestone-badge">TRIAL BALL · NOT RECORDED</span><br>'
    : hitMilestone
      ? '<span class="milestone-badge">' + (hitMilestone >= 100 ? 'CENTURY · 100' : 'HALF-CENTURY · 50') + '</span><br>'
      : ''
  if (!isTrial && !g.replay && !practice && r) {
    recordHighlight(highlights, {
      res: r,
      milestone: hitMilestone,
      over: overText(s.balls),
      score: s.score + '/' + s.wickets,
      batter: batterName,
      bowler: bowlerName,
      headline: hitMilestone ? (hitMilestone >= 100 ? 'CENTURY!' : 'FIFTY!') : c.headline,
      line,
    })
  }
  const wheelHtml = r.runs >= 4 && r.angle !== undefined ? miniShotWheel(r.angle, r.runs, camFacing()) : ''
  $('event').innerHTML =
    '<div class="' + kind + (wheelHtml ? ' event-flex' : '') + '">' + wheelHtml + '<div>' + msBadge + '<b class="display">' +
    (hitMilestone ? (hitMilestone >= 100 ? 'CENTURY!' : 'FIFTY!') : c.headline) +
    '</b><small class="talk">' +
    line +
    '</small><small class="meta">' +
    (r.review ? 'DRS · ' + r.review + ' &nbsp; · &nbsp;' : '') +
    (r.stroke ? r.stroke + ' &nbsp; · &nbsp; ' : '') +
    contactSummary(r) +
    (g.savedShot?.power && g.savedShot.type !== 2 ? ' · Power ' + g.savedShot.power + '%' : '') +
    (r.exitSpeed && !r.miss ? ' &nbsp; · &nbsp; ' + r.exitSpeed + ' km/h' : '') +
    (r.distance && r.runs >= 4 ? ' &nbsp; · &nbsp; ' + r.distance + ' m' : '') +
    ' &nbsp; · &nbsp; ' +
    g.delivery.label +
    (g.delivery.lengthLabel && g.delivery.label !== g.delivery.lengthLabel ? ' (' + g.delivery.lengthLabel + ')' : '') +
    ' &nbsp; · &nbsp; ' +
    g.delivery.speed +
    ' km/h</small></div></div>'
  const ticker = $('commentary')?.parentElement
  if (ticker) ticker.className = 'ticker' + (kind ? ' ' + kind : '')
  const cText = $('commentary')
  if (cText) cText.textContent = line
  const mood = milestoneLine
    ? 'milestone'
    : r.out
      ? 'wicket'
      : r.runs >= 6
        ? 'six'
        : r.runs >= 4
          ? 'boundary'
          : r.noBall
            ? 'wicket'
            : 'calm'
  say(line, { mood, force: !!(r.out || r.runs >= 4 || r.noBall || milestoneLine) })
  if (r.out || hitMilestone || r.runs >= 4) popup('')
  changePhase('result')
}
function card() {
  return match
    .map((a) => {
      const batTeam = team(a.side),
        bowlTeam = team(1 - a.side)
      const rr = ((6 * a.score) / Math.max(1, a.balls)).toFixed(2)
      const batRows = a.batters
        .map((b, i) => {
          if (!b.balls && !b.out && a.striker !== i && a.partner !== i) return ''
          const sr = b.balls ? ((b.runs / b.balls) * 100).toFixed(0) : '-'
          return (
            '<tr><td>' +
            batTeam.players[i] +
            '<small>' +
            (b.out || 'not out') +
            '</small></td><td class="hi">' +
            b.runs +
            '</td><td>' +
            b.balls +
            '</td><td>' +
            (b.fours || 0) +
            '</td><td>' +
            (b.sixes || 0) +
            '</td><td>' +
            sr +
            '</td></tr>'
          )
        })
        .join('')
      const bowlRows = (a.bowling || [])
        .map((bw, i) => {
          if (!bw.balls && !bw.runs) return ''
          const econ = bw.balls ? ((bw.runs * 6) / bw.balls).toFixed(1) : '-'
          return (
            '<tr><td>' +
            bowlTeam.players[i] +
            '</td><td>' +
            overText(bw.balls) +
            '</td><td>' +
            bw.maidens +
            '</td><td>' +
            bw.runs +
            '</td><td class="hi">' +
            bw.wickets +
            '</td><td>' +
            econ +
            '</td></tr>'
          )
        })
        .join('')
      const extrasChip = a.extras
        ? '<span class="sc-chip hi">Extras <b>' +
          a.extras +
          '</b> (Wd ' +
          (a.wides || 0) +
          ', Nb ' +
          (a.noBalls || 0) +
          (a.byes ? ', B ' + a.byes : '') +
          ')</span>'
        : ''
      const fowChip = (a.fow || []).length
        ? '<span class="sc-chip">FOW: <b>' +
          a.fow.map((f) => f.wickets + '-' + f.score + ' (' + batTeam.players[f.batter] + ', ' + f.over + ')').join(', ') +
          '</b></span>'
        : ''
      const meta = extrasChip || fowChip ? '<div class="sc-meta-row">' + extrasChip + fowChip + '</div>' : ''
      const worm = a.balls > 0 ? wormChart(match.filter(x => x.superOver === a.superOver), team) : ''
      return (
        '<div class="sc-innings">' +
        '<div class="sc-head">' +
        '<div class="sc-team">' + batTeam.flag + '<span>' + batTeam.name +
        (a.superOver ? ' · Super Over ' + a.superOver : '') + '</span></div>' +
        '<div class="sc-score-wrap">' +
        '<strong class="sc-score">' + a.score + '/' + a.wickets + '</strong>' +
        '<span class="sc-pill">' + overText(a.balls) + ' OV</span>' +
        '<span class="sc-pill accent">RR ' + rr + '</span>' +
        '</div></div>' +
        '<div class="sc-body">' +
        '<table class="sc-table"><thead><tr><th>Batter</th><th>R</th><th>B</th><th>4s</th><th>6s</th><th>SR</th></tr></thead><tbody>' +
        batRows +
        '</tbody></table>' +
        meta +
        (bowlRows
          ? '<table class="sc-table"><thead><tr><th>Bowler</th><th>O</th><th>M</th><th>R</th><th>W</th><th>Econ</th></tr></thead><tbody>' +
            bowlRows +
            '</tbody></table>'
          : '') +
        '<div class="charts">' +
        wagonWheel(a, -1) +
        pitchMap(a) +
        manhattanChart(a) +
        worm +
        '</div></div></div>'
      )
    })
    .join('')
}
function next(fromNet = false) {
  if (wt) {
    if (wt.trialsLeft <= 0) {
      finishWalkthrough(false)
      return
    }
    const autoBowl = g && g.batting && g.phase === 'result' && mpMode !== 'online'
    ready()
    if (autoBowl) play()
    return
  }
  if (!done(s, limit, target)) {
    if (mpMode === 'online' && !fromNet) net.send({ type: 'next_ball' })
    const newOver = s.balls > 0 && s.balls % 6 === 0 && s.history.at(-1) !== 'Wd' && !practice
    const autoBowl = g && g.batting && g.phase === 'result' && mpMode !== 'online' && !newOver
    ready()
    if (autoBowl) play()
    return
  }
  if (test) return nextTest()
  const plan = !practice && superOverPlan(match, team, limit)
  if (plan) return startSuperOver(plan)
  if (!target) {
    const handover = mpMode === 'local'
      ? '<p class="potm"><b>Pass &amp; Play:</b> Hand the keyboard/controls to <b>' + team(1 - s.side).name + ' (Player 2)</b>!</p>'
      : ''
    say(
      announceBreak({
        battingTeam: team(s.side).name,
        score: s.score,
        wickets: s.wickets,
        chasingTeam: team(1 - s.side).name,
        target: s.score + 1,
        balls: limit,
      }),
      { mood: 'result', force: true },
    )
    modal(
      'Innings break',
      '<p>' +
        team(1 - s.side).name +
        ' need ' +
        (s.score + 1) +
        ' runs from ' +
        limit +
        ' balls to win.</p>' +
        handover +
        card() +
        '<button id="continue" class="primary">Start ' +
        (s.side === 0 ? 'bowling' : 'batting') +
        ' →</button>',
      null,
    )
    $('continue').onclick = () => startInnings(1 - s.side)
  } else {
    const winner = s.score >= target ? s.side : 1 - s.side
    const player = mpMode === 'online' ? mySeat : 0
    const won = winner === player
    if (!match.saved) {
      match.saved = true
      const own = match.find((a) => a.side === player),
        opp = match.find((a) => a.side !== player)
      stats.played++
      stats.wins += Number(won)
      stats.runs += own.score - own.extras
      stats.best = Math.max(stats.best, own.score)
      stats.wickets += opp.wickets
      stats.fours += own.history.filter((x) => x === 4).length
      stats.sixes += own.history.filter((x) => x === 6).length
      save('stats', stats)
      if (!practice && !test && match.length >= 2) {
        const { lg, key } = getLeague()
        recordLeagueMatch(lg, match.slice(0, 2), team, s.regulationLimit ?? limit)
        save(key, lg)
      }
      if (!practice) {
        career = recordCareerMatch(career, match, team)
        save('career', career)
      }
    }
    if (won) {
      fx('win')
      fireConfetti(['#ffd166', '#bfff3d', '#5fd6ff', '#ffffff', '#ff5d6e'], 140)
    }
    const margin = s.score >= target ? wicketLimit(s) - s.wickets : target - s.score - 1
    const hero = match.filter(a => !a.superOver)
      .map((a) => {
        let idx = 0
        a.batters.forEach((b, i) => {
          if (b.balls && (b.runs > a.batters[idx].runs || (b.runs === a.batters[idx].runs && b.balls < a.batters[idx].balls))) idx = i
        })
        return { side: a.side, name: team(a.side).players[idx], runs: a.batters[idx].runs, balls: a.batters[idx].balls }
      })
      .filter((h) => h.side === winner && h.balls)
      .sort((x, y) => y.runs - x.runs || x.balls - y.balls)[0]
    const matchLine = team(winner).name +
        (s.superOver ? ' won Super Over ' + s.superOver + ' by ' : ' won by ') +
        margin +
        (s.score >= target ? ' wicket' : ' run') +
        (margin === 1 ? '' : 's') +
        '.'
    let title = mpMode === 'local' ? team(winner).name + ' win' : won ? 'Victory' : 'Defeat'
    const scorecard = card()
    let extra = ''
    let nextLabel = 'Rematch'
    let nextAction = () => {
      if (mpMode === 'online') {
        net.sendRematchReq({ side })
        popup('Rematch request sent...')
        return
      }
      begin()
    }
    if (tour) {
      if (tour.stage === 'semi') {
        if (won) {
          const a = teams[tour.others[0]],
            b = teams[tour.others[1]]
          const other = simulateMatch(a, b, s.regulationLimit ?? limit, level)
          const rivalId = other.winner === a ? tour.others[0] : tour.others[1]
          tour.stage = 'final'
          tour.rival = rivalId
          side = [side[0], rivalId]
          teamsUI()
          title = 'Semi-final won'
          extra = '<p class="potm">Into the final against <b>' + teams[rivalId].name + '</b>.</p>'
          nextLabel = 'Play final'
          nextAction = begin
        } else {
          tour = null
          title = 'Knocked out'
          extra = '<p class="potm">Out of the cup at the semi-final stage.</p>'
          nextLabel = 'Try again'
        }
      } else if (tour.stage === 'final') {
        if (won) {
          title = 'Cup winners'
          extra = '<p class="potm">' + team(0).name + ' lift the knockout cup!</p>'
        } else {
          title = 'Final defeat'
          extra = '<p class="potm">' + teams[side[1]].name + ' take the trophy.</p>'
        }
        tour = null
        nextLabel = 'New cup'
        nextAction = () => {
          newCup()
          begin()
        }
      }
    }
    if (!tour && series) {
      const sr = seriesResult(winner, false)
      if (sr.title) title = sr.title
      extra = sr.extra + extra
      nextLabel = sr.label
      nextAction = sr.action
    }
    const trophyName = tour && tour.stage === 'final' ? teams[side[0]].category + ' Cup' : series ? 'Series Trophy' : 'Match Winner'
    if (won && !match.trophySaved && !practice) {
      match.trophySaved = true
      cabinet = recordTrophy(cabinet, {
        era: teams[side[0]]?.category || 'Quick Match',
        trophy: trophyName,
        teamName: team(winner).name,
        potmName: hero?.name || '',
        margin,
      })
      save('cabinet', cabinet)
    }
    const reopenPost = () =>
      modal(
        title,
        '<p>' + matchLine + '</p>' +
          extra +
          potmCardHtml(hero, team(winner), trophyName) +
          scorecard +
          '<div class="post-btn-row">' +
          '<button id="btnTrophy" class="secondary">3D Trophy Lift</button>' +
          (highlights.length ? '<button id="btnHl" class="secondary">Highlights (' + highlights.length + ')</button>' : '') +
          '<button id="continue" class="primary">' + nextLabel + '</button>' +
          '<button id="quit" class="secondary">Main menu</button>' +
          '</div>',
        null,
      )
    const wirePost = () => {
      if ($('btnTrophy')) $('btnTrophy').onclick = () => openCeremony(team(winner), hero, trophyName, () => { reopenPost(); wirePost() })
      if ($('btnHl')) $('btnHl').onclick = () => openHighlights(() => { reopenPost(); wirePost() })
      $('continue').onclick = nextAction
      $('quit').onclick = menu
    }
    reopenPost()
    say(announceResult({ line: matchLine, potm: hero }), { mood: 'result', force: true })
    wirePost()
  }
}
function nextTest() {
  const order = [testFirst, 1 - testFirst, testFirst, 1 - testFirst]
  if (match.length < 4) {
    const nextSide = order[match.length]
    const line =
      '<p>' +
      team(s.side).name + ' ' + s.score + '/' + s.wickets + ' &nbsp;·&nbsp; ' +
      team(0).name + ' ' + testTotal(0) + ' &nbsp;–&nbsp; ' + team(1).name + ' ' + testTotal(1) +
      '</p>'
    if (match.length === 3) {
      const need = testTotal(1 - nextSide) - testTotal(nextSide) + 1
      if (need <= 0) {
        const winner = 1 - nextSide
        const lead = testTotal(winner) - testTotal(nextSide)
        finishTest(winner, team(winner).name + ' won by an innings' + (lead ? ' and ' + lead + ' runs' : '') + '.')
        return
      }
      modal(
        'Innings break',
        line + '<p>' + team(nextSide).name + ' need ' + need + ' runs to win.</p>' + card() +
          '<button id="continue" class="primary">Start ' + team(nextSide).name + ' innings →</button>',
        null,
      )
    } else {
      modal(
        'Innings break',
        line + card() + '<button id="continue" class="primary">Start ' + team(nextSide).name + ' innings →</button>',
        null,
      )
    }
    $('continue').onclick = () => startInnings(nextSide)
    return
  }
  const t0 = testTotal(0), t1 = testTotal(1)
  if (t0 === t1) {
    finishTest(-1, 'The match is drawn — the scores are level after four innings.')
    return
  }
  const winner = t0 > t1 ? 0 : 1
  const diff = Math.abs(t0 - t1)
  const margin = winner === s.side ? 'by ' + (10 - s.wickets) + ' wicket' + (s.wickets === 9 ? '' : 's') : 'by ' + diff + ' run' + (diff === 1 ? '' : 's')
  finishTest(winner, team(winner).name + ' won ' + margin + '.')
}
function seriesCard() {
  const bat = Object.values(series.runs || {})
    .filter((x) => x.balls)
    .sort((a, b) => b.runs - a.runs || a.balls - b.balls)
    .slice(0, 5)
  const bowl = Object.values(series.bowl || {})
    .filter((x) => x.balls)
    .sort((a, b) => b.wickets - a.wickets || a.runs - b.runs)
    .slice(0, 5)
  const row = (name, side, value, sub) =>
    '<div class="row"><span>' + name + ' <small>' + team(side).code + '</small></span><strong>' + value + ' <small>' + sub + '</small></strong></div>'
  const overs = (b) => Math.floor(b / 6) + '.' + (b % 6)
  return (
    '<div class="seriescard">' +
    '<div class="seriescol"><h4>Series runs</h4>' +
    (bat.length
      ? bat.map((x) => row(x.name, x.side, x.runs, x.balls + ' balls')).join('')
      : '<p class="sub">No runs scored.</p>') +
    '</div>' +
    '<div class="seriescol"><h4>Series wickets</h4>' +
    (bowl.length
      ? bowl.map((x) => row(x.name, x.side, x.wickets + ' wkt', x.runs + ' runs · ' + overs(x.balls) + ' ov')).join('')
      : '<p class="sub">No wickets taken.</p>') +
    '</div></div>'
  )
}
function seriesResult(winner, tie) {
  if (!series) return null
  if (!tie) series.wins[winner]++
  // Roll this match's batting and bowling figures into the series totals.
  series.runs = series.runs || {}
  series.bowl = series.bowl || {}
  for (const a of match) {
    if (a.superOver) continue
    const batters = team(a.side).players
    const bowlers = team(1 - a.side).players
    a.batters.forEach((b, i) => {
      if (!b.balls) return
      const key = a.side + ':' + batters[i]
      const t = series.runs[key] || (series.runs[key] = { name: batters[i], side: a.side, runs: 0, balls: 0 })
      t.runs += b.runs
      t.balls += b.balls
    })
    ;(a.bowling || []).forEach((b, i) => {
      if (!b.balls) return
      const key = (1 - a.side) + ':' + bowlers[i]
      const t = series.bowl[key] || (series.bowl[key] = { name: bowlers[i], side: 1 - a.side, wickets: 0, runs: 0, balls: 0 })
      t.wickets += b.wickets || 0
      t.runs += b.runs || 0
      t.balls += b.balls || 0
    })
  }
  const wins0 = series.wins[0], wins1 = series.wins[1]
  const score = '<p class="potm">Series: <b>' + team(0).name + ' ' + wins0 + '</b> – <b>' + wins1 + ' ' + team(1).name + '</b></p>'
  const decided = wins0 >= 2 || wins1 >= 2 || series.game >= 3
  if (!decided) {
    const next = series.game + 1
    return {
      extra: score,
      label: 'Play game ' + next,
      action: () => {
        series.game = next
        begin()
      },
    }
  }
  const bat = Object.values(series.runs).sort((x, y) => y.runs - x.runs || x.balls - y.balls)[0]
  const bwl = Object.values(series.bowl).sort((x, y) => y.wickets - x.wickets || x.runs - y.runs)[0]
  const honours =
    (bat && bat.runs ? '<p class="potm">Player of the series: <b>' + bat.name + '</b> · ' + bat.runs + ' runs</p>' : '') +
    (bwl && bwl.wickets ? '<p class="potm">Leading wicket-taker: <b>' + bwl.name + '</b> · ' + bwl.wickets + ' wkt' + (bwl.wickets === 1 ? '' : 's') + '</p>' : '') +
    seriesCard()
  const st = wins0 === wins1 ? -1 : wins0 > wins1 ? 0 : 1
  series = null
  return {
    title: st === -1 ? 'Series drawn' : st === 0 ? 'Series won' : 'Series lost',
    extra: score + honours,
    label: 'New series',
    action: () => {
      series = { wins: [0, 0], game: 1, runs: {}, bowl: {} }
      begin()
    },
  }
}
function finishTest(winner, line, extra = '') {
  if (!match.saved) {
    match.saved = true
    const own = match.filter((a) => a.side === 0)
    const opp = match.filter((a) => a.side === 1)
    stats.played++
    stats.wins += Number(winner === 0)
    stats.runs += own.reduce((n, a) => n + a.score - a.extras, 0)
    stats.best = Math.max(stats.best, own.reduce((n, a) => n + a.score, 0))
    stats.wickets += opp.reduce((n, a) => n + a.wickets, 0)
    stats.fours += own.reduce((n, a) => n + a.history.filter((x) => x === 4).length, 0)
    stats.sixes += own.reduce((n, a) => n + a.history.filter((x) => x === 6).length, 0)
    save('stats', stats)
  }
  if (winner === 0) {
    fx('win')
    fireConfetti(['#ffd166', '#bfff3d', '#5fd6ff', '#ffffff', '#ff5d6e'], 140)
  }
  let title = winner === -1 ? 'Match drawn' : winner === 0 ? 'Victory' : 'Defeat'
  let nextLabel = 'Rematch'
  let nextAction = begin
  if (series) {
    const sr = seriesResult(winner, winner === -1)
    if (sr.title) title = sr.title
    extra = sr.extra + extra
    nextLabel = sr.label
    nextAction = sr.action
  }
  say(line, { mood: 'result', force: true })
  modal(
    title,
    '<p>' + line + '</p>' + extra + card() +
      '<button id="continue" class="primary">' + nextLabel + '</button><button id="quit" class="secondary">Main menu</button>',
    null,
  )
  $('continue').onclick = nextAction
  $('quit').onclick = menu
}
function pause() {
  if (!g) return
  paused = true
  held.clear()
  ambience(0)
  if (wt) renderWalkthrough()
  const resume = () => {
    close()
    paused = false
    if (wt) renderWalkthrough()
    updateCrowd()
  }
  modal(
    'Paused',
    '<label class="graphics-choice">Graphics<select id="graphics">' +
    graphicsModes.map((mode) => '<option' + (graphicsMode === mode ? ' selected' : '') + '>' + mode + '</option>').join('') +
    '</select><span id="graphics-status">' + activeGraphics + ' active</span></label>' +
    (mpMode !== 'online' && !practice ? '<p>Reviews left &nbsp; ' + team(0).code + ' ' + s.reviews[0] +
      ' &nbsp; · &nbsp; ' + team(1).code + ' ' + s.reviews[1] + '</p>' : '') + card() +
      '<button id="resume" class="primary">Resume</button><button id="edit-controls" class="secondary">Controls</button><button id="guide" class="secondary">How to play</button><button id="camera" class="secondary">Camera settings (' +
      getCamPreset(g.batting, g.camera).name +
      ')</button><button id="audio" class="secondary">Sound · ' +
      (muted() ? 'Off' : 'On') +
      '</button><button id="voiceBtn" class="secondary">Commentary · ' +
      (voiceEnabled() ? 'On' : 'Off') +
      '</button><button id="fieldset" class="secondary">Field settings</button>' +
      (!practice && !test && match.length >= 2 && limit - s.balls >= 12 ? '<button id="rainDelay" class="secondary">Rain delay (DLS)</button>' : '') +
      '<button id="saveExit" class="secondary">Save &amp; exit</button><button id="quit" class="secondary">Quit match</button>',
    resume,
  )
  $('graphics').onchange = (event) => {
    graphicsMode = event.target.value
    save('graphics', graphicsMode)
    applyGraphics()
    $('graphics-status').textContent = activeGraphics + ' active'
    scene.draw(g)
  }
  $('resume').onclick = resume
  $('fieldset').onclick = () => openFieldEditor(pause)
  if ($('rainDelay')) $('rainDelay').onclick = () => openRainDelay(pause)
  $('guide').onclick = () => help(pause)
  $('edit-controls').onclick = () => editControls(pause)
  $('audio').onclick = () => {
    sound()
    pause()
  }
  $('voiceBtn').onclick = () => {
    commentaryToggle()
    pause()
  }
  $('camera').onclick = () => openCameraSettings(pause)
  $('saveExit').disabled = !!(g.review || g.appeal)
  $('saveExit').onclick = () => {
    saveMatch()
    modal(
      'Match saved',
      '<p>Your match is saved in this browser. Resume it from the main menu.</p><button id="savedOk" class="primary">Main menu</button>',
      null,
    )
    $('savedOk').onclick = menu
  }
  $('quit').onclick = () => {
    modal(
      'Quit match?',
      '<p>The current match will be lost.</p><button id="exit" class="primary">Quit to menu</button><button class="secondary" id="back">Keep playing</button>',
      pause,
    )
    $('exit').onclick = menu
    $('back').onclick = resume
  }
}
function camera() {
  if (!g) return
  const key = g.batting ? 'batCam' : 'bowlCam'
  const list = g.batting ? batCameras : bowlCameras
  camPrefs[key] = ((camPrefs[key] || 0) + 1) % list.length
  save('camPrefs', camPrefs)
  syncCam()
  radar()
  const p = getCamPreset(g.batting, g.camera)
  popup((g.batting ? 'BAT CAM · ' : 'BOWL CAM · ') + p.name.toUpperCase(), 'small')
}
function openCameraSettings(reopen = null) {
  if (!g) return
  popup('')
  paused = true
  held.clear()
  ambience(0)
  const finish = () => {
    close()
    paused = false
    if (reopen) reopen()
    else if (g) updateCrowd()
  }
  const render = () => {
    const batGrid = batCameras
      .map(
        (c, i) =>
          '<button class="cam-card ' +
          (camPrefs.batCam === i ? 'chosen' : '') +
          '" data-batcam="' +
          i +
          '"><strong>' +
          c.name +
          '</strong><small>' +
          c.desc +
          '</small></button>',
      )
      .join('')
    const bowlGrid = bowlCameras
      .map(
        (c, i) =>
          '<button class="cam-card ' +
          (camPrefs.bowlCam === i ? 'chosen' : '') +
          '" data-bowlcam="' +
          i +
          '"><strong>' +
          c.name +
          '</strong><small>' +
          c.desc +
          '</small></button>',
      )
      .join('')
    modal(
      'Camera settings',
      '<p>Choose separate cameras for batting and bowling, or press <b>C</b> mid-match to cycle the active role. Press <b>Shift + C</b> to open this menu.</p>' +
        '<h3>Batting camera</h3><div class="cam-grid">' +
        batGrid +
        '</div>' +
        '<h3>Bowling camera</h3><div class="cam-grid">' +
        bowlGrid +
        '</div>' +
        '<div class="cam-sliders">' +
        '<label class="cam-slider"><span>Height offset</span><strong id="camHVal">' +
        (camPrefs.height >= 0 ? '+' : '') +
        Number(camPrefs.height).toFixed(1) +
        ' m</strong><input id="camH" type="range" min="-1.5" max="3.5" step="0.1" value="' +
        camPrefs.height +
        '"></label>' +
        '<label class="cam-slider"><span>Zoom / FOV offset</span><strong id="camZVal">' +
        (camPrefs.zoom >= 0 ? '+' : '') +
        Math.round(camPrefs.zoom) +
        '°</strong><input id="camZ" type="range" min="-10" max="12" step="1" value="' +
        camPrefs.zoom +
        '"></label>' +
        '</div>' +
        '<label class="cam-toggle"><span>Follow ball after bat contact</span><input id="camFollow" type="checkbox" ' +
        (camPrefs.follow ? 'checked' : '') +
        '></label>' +
        '<div class="fieldbar"><button id="camDone" class="primary">Apply &amp; resume</button><button id="camReset" class="secondary">Reset defaults</button></div>',
      finish,
    )
    const apply = () => {
      save('camPrefs', camPrefs)
      syncCam()
      radar()
    }
    $('panel').querySelectorAll('[data-batcam]').forEach((b) => {
      b.onclick = () => {
        camPrefs.batCam = +b.dataset.batcam
        apply()
        render()
      }
    })
    $('panel').querySelectorAll('[data-bowlcam]').forEach((b) => {
      b.onclick = () => {
        camPrefs.bowlCam = +b.dataset.bowlcam
        apply()
        render()
      }
    })
    $('camH').oninput = (e) => {
      camPrefs.height = +e.target.value
      $('camHVal').textContent = (camPrefs.height >= 0 ? '+' : '') + camPrefs.height.toFixed(1) + ' m'
      apply()
    }
    $('camZ').oninput = (e) => {
      camPrefs.zoom = +e.target.value
      $('camZVal').textContent = (camPrefs.zoom >= 0 ? '+' : '') + Math.round(camPrefs.zoom) + '°'
      apply()
    }
    $('camFollow').onchange = (e) => {
      camPrefs.follow = e.target.checked
      apply()
    }
    $('camReset').onclick = () => {
      camPrefs = defaultCamPrefs()
      apply()
      render()
    }
    $('camDone').onclick = finish
  }
  render()
}
$('camBtn').onclick = () => openCameraSettings()
$('pause').onclick = pause
function aim(delta) {
  if (g.batting && !g.shot && !g.replay && ['ready', 'run', 'flight'].includes(g.phase)) {
    g.angle = delta ? clamp(g.angle + delta, -2.54, 2.54) : 0
    radar()
  } else if (!g.batting && g.phase === 'ready') g.line = clamp(g.line - delta, -0.58, 0.58)
}
function hideCatchQte() {
  const el = $('catch-qte')
  if (el) {
    el.hidden = true
    el.classList.remove('sweet')
    el.querySelector('b').textContent = 'CATCH!'
  }
}
function missStumping(r) {
  g.appeal = null
  if (!r || r.stumpMissed || r.out !== 'Stumped') return
  r.out = ''
  r.stumpMissed = true
  r.wicketTime = undefined
  r.duration = Math.max(r.duration, (r.keeperTime || 0.4) + 0.65)
  g.stumpQte = 'dropped'
  hideCatchQte()
  fx('pad')
  popup('MISSED STUMPING!', 'bad')
  say('Fumbled behind the stumps! The batter scrambles back safely!', { mood: 'wicket', force: true })
}
function attemptStump() {
  if (!g || g.batting || g.phase !== 'hit' || g.replay) return false
  const r = g.res
  if (!r || r.out !== 'Stumped' || g.stumpQte !== 'open' || paused) return false
  g.stumpQte = stumpWindow(r.keeperTime || 0.4, r.wicketTime, g.stumpElapsed).sweet ? 'armed' : 'missed'
  hideCatchQte()
  return true
}
function dropCatch(r) {
  g.appeal = null
  if (!r || r.dropped || r.out !== 'Caught') return
  r.out = ''
  r.dropped = true
  const flight = r.position
  const [x, y, z] = flight(r.pickup)
  r.position = (t) => {
    if (t <= r.pickup) return flight(t)
    const dt = Math.min(1.15, t - r.pickup)
    const bounce = Math.max(0, dt - Math.sqrt(y / 4.905))
    const h = bounce ? 1.8 * bounce - 4.905 * bounce * bounce : y - 4.905 * dt * dt
    return [x + Math.sin(r.angle) * dt * 2, Math.max(0.08, h), z - Math.cos(r.angle) * dt * 2]
  }
  r.runs = (r.distance || 0) > 34 ? 2 : 1
  r.duration = Math.max(r.duration, r.pickup + 1.15)
  g.catchQte = 'dropped'
  hideCatchQte()
  fx('pad')
  popup('DROPPED! +' + r.runs, 'bad')
  say('Dropped! A costly miss and the batters scamper through for ' + r.runs + (r.runs === 1 ? ' run!' : ' runs!'), { mood: 'wicket', force: true })
}
function attemptCatch() {
  if (!g || g.batting || g.phase !== 'hit' || g.replay) return false
  const r = g.res
  if (!r || r.out !== 'Caught' || g.catchQte !== 'open' || paused) return false
  // Commit once. The verdict waits for the ball to reach the hands.
  g.catchQte = catchWindow(r.pickup, g.catchElapsed).sweet ? 'armed' : 'missed'
  hideCatchQte()
  return true
}
function aimReturn(end) {
  if (!g || paused || g.batting || g.replay || g.phase !== 'hit') return
  if (!planThrow(g.res, end, g.post)) return
  g.throwEnd = end
  $('runners').innerHTML = throwInset(end)
}
$('runners').addEventListener('pointerdown', e => {
  e.preventDefault()
  aimReturn(g?.throwEnd === 'keeper' ? 'bowler' : 'keeper')
})
$('catch-qte').addEventListener('pointerdown', (e) => {
  e.preventDefault()
  e.stopPropagation()
  if (g?.res?.out === 'Stumped') attemptStump()
  else attemptCatch()
})
$('drs').addEventListener('click', e => {
  const button = e.target.closest('button')
  if (button) action(button.dataset.action)
})
function action(k) {
  if (!g || paused) return
  if (g.review) return updateReview(0, k)
  if (g.replay) {
    if (k === 'skip' || k === 'play') result()
    return
  }
  if (g.phase === 'hit' && !g.batting && g.res?.out === 'Caught' && g.catchQte === 'open') {
    if (k === 'release' || k === 'play' || k === 'ground') {
      attemptCatch()
      return
    }
  }
  if (g.phase === 'hit' && !g.batting && g.res?.out === 'Stumped' && g.stumpQte === 'open') {
    if (k === 'release' || k === 'play' || k === 'ground') {
      attemptStump()
      return
    }
  }
  if (g.phase === 'hit' && g.batting && g.runner && g.post < g.res.duration) {
    if (k === 'dive') {
      if (diveRun(g.runner)) {
        fx('dive', 0.85)
        popup('DIVE!', 'good')
        $('runners').innerHTML = inset(g.runner)
        controls()
      }
      return
    }
    if (k === 'go' || k === 'cancel') {
      callRun(g.runner, k === 'cancel')
      if (mpMode === 'online') net.send({ type: 'run_call', cancel: k === 'cancel' })
    }
    return
  }
  if (k === 'left' || k === 'right' || k === 'aim') aim(k === 'left' ? -0.29 : k === 'right' ? 0.29 : 0)
  if (k === 'foot' && g.batting && !g.shot && (g.phase === 'ready' || g.phase === 'run')) {
    g.foot = footChoice(g.foot,g.purist)
    popup(g.foot.toUpperCase() + ' FOOT', 'small')
    controls()
    return
  }
  if (g.phase === 'ready') {
    if (g.flyover > 0) g.flyover = 0
    if (k === 'selectShot' && g.batting) {
      chooseShot(shots[(shots.indexOf(g.selection) + 1) % shots.length])
      return
    }
    if (k === 'shuffleL' && g.batting) {
      g.creaseX = clamp((g.creaseX || 0) - 0.16, -0.55, 0.55)
      radar()
    }
    if (k === 'shuffleR' && g.batting) {
      g.creaseX = clamp((g.creaseX || 0) + 0.16, -0.55, 0.55)
      radar()
    }
    if (k === 'around' && !g.batting) {
      g.around = !g.around
      popup(g.around ? 'AROUND THE WICKET' : 'OVER THE WICKET', 'small')
      radar()
      controls()
    }
    if(k==='chooseBowler'&&!g.batting)chooseBowler()
    if (k === 'field' && !g.batting) cycleField()
    if (k === 'fieldedit' && !g.batting) openFieldEditor()
    if (k === 'play') play()
    if (k.startsWith('mode') && !g.batting) {
      const m = clamp(+k[4], 0, g.names.length - 1)
      g.mode = m
      if (g.pace && m === 4) g.length = Math.max(g.length, 7.85)
      if (g.pace && m === 5) g.length = Math.min(g.length, 1.9)
      controls()
    }
  } else if (g.phase === 'result') {
    if (k === 'replay') replay()
    if (k === 'next' || k === 'play') next()
  } else if (g.phase === 'run' || g.phase === 'flight') {
    if (g.batting && k === 'timed') k = g.selection
    if (!g.batting && g.phase === 'run' && g.error === undefined) {
      if (k === 'beat' || (k === 'timed' && g.clock < 1.04)) {
        strideTap(g.taps, inputClock())
        return
      }
      if (k === 'release' || k === 'timed') release()
    }
    if (k === 'advance') swing(0, true)
    if (['ground', 'loft', 'block'].includes(k)) swing(['ground', 'loft', 'block'].indexOf(k))
    if (['scoop', 'helicopter', 'reverse', 'uppercut'].includes(k)) swing(k === 'reverse' ? 0 : 1, false, k)
  }
}
dock.addEventListener('pointerdown', (e) => {
  const b = e.target.closest('button')
  if (b) {
    e.preventDefault()
    action(b.dataset.action)
  }
})
dock.addEventListener('click', (e) => {
  if (e.detail === 0) action(e.target.closest('button')?.dataset.action || '')
})
game.addEventListener('pointerdown', (e) => {
  if (!g || paused || e.target.tagName !== 'CANVAS' || g.review || g.replay || g.phase === 'result') return
  const p = scene.pick(e.clientX, e.clientY)
  if (!p) return
  if (g.batting && !g.shot) {
    g.angle = clamp(Math.atan2(p.x, 8.84 - p.z), -2.54, 2.54)
    radar()
  }
  if (!g.batting && g.phase === 'ready') {
    g.line = clamp(p.x, -0.58, 0.58)
    g.length = clamp(p.z, 1.2, 8.3)
  }
})
window.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey) return
  const k = keyFor(e)
  if (!overlay.hidden) {
    if (k === 'Escape'||k==='KeyP'||k==='KeyW') onClose?.()
    if ((k === 'Enter'||k==='KeyS') && !e.repeat && $('continue') && e.target.tagName !== 'BUTTON')
      $('continue').click()
    return
  }
  if (e.target.tagName === 'SELECT') return
  if (!g) {
    if ((k === 'Enter' || k === 'KeyS') && !e.repeat && e.target.tagName !== 'BUTTON') $('start').click()
    return
  }
  if (['Space', 'Enter', 'ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(e.code) || k === 'Minus' || k === 'Equal')
    e.preventDefault()
  if (k === 'Minus' || k === 'Equal') {
    adjustPower(g.power + (k === 'Equal' ? 5 : -5))
    return
  }
  if (!k) return
  if (e.repeat) return
  held.add(k)
  if (k === 'Escape' || k === 'KeyP') pause()
  if (k === 'KeyC') {
    if (e.shiftKey) openCameraSettings()
    else camera()
  }
  if (k === 'KeyM') sound()
  if (k === 'KeyN') commentaryToggle()
  if (g.review) {
    if (k === 'KeyR' || k === 'KeyW') action('review')
    else if (k === 'Enter' || k === 'Space' || k === 'KeyS') action(e.target.closest?.('#drs button')?.dataset.action || 'play')
    return
  }
  if (g.batting && ['ready', 'run', 'flight'].includes(g.phase) && !g.shot && k.startsWith('Arrow')) {
    const x = Number(held.has('ArrowRight')) - Number(held.has('ArrowLeft'))
    const z = Number(held.has('ArrowUp')) - Number(held.has('ArrowDown'))
    g.angle = clamp(Math.atan2(x * camFacing(), z), -2.63, 2.63)
    radar()
  }
  if (!g.batting && g.phase === 'ready' && ['KeyA', 'KeyD'].includes(k))
    action(k === 'KeyA' ? 'mode1' : 'mode2')
  if (g.batting && !g.replay && !g.shot && ['ready','run','flight'].includes(g.phase) && /^Digit[1-8]$/.test(k)) {
    chooseShot(shots[Number(k.slice(-1)) - 1])
    return
  }
  const keys = {
    KeyS:
      g.phase === 'ready' || g.phase === 'result'
        ? 'play'
        : g.batting
          ? e.shiftKey
            ? 'loft'
            : 'ground'
          : 'release',
    KeyD: g.phase === 'hit' ? 'go' : 'advance',
    KeyA: 'cancel',
    KeyW: 'block',
    Enter: 'play',
    Space: g.phase === 'hit' ? (g.batting ? 'dive' : 'release') : 'timed',
    ShiftLeft: g.phase === 'hit' && g.batting ? 'dive' : undefined,
    ShiftRight: g.phase === 'hit' && g.batting ? 'dive' : undefined,
    KeyJ: 'beat',
    KeyL: 'loft',
    KeyB: 'block',
    KeyR: 'replay',
    KeyF:'chooseBowler',
    KeyV:'field',
    KeyG:'fieldedit',
    KeyO:'around',
    KeyQ:'foot',
    KeyE:'scoop',
    KeyT:'helicopter',
    KeyY:'reverse',
    KeyU:'uppercut',
    Digit1: 'mode0',
    Digit2: 'mode1',
    Digit3: 'mode2',
    Digit4: 'mode3',
    Digit5: 'mode4',
    Digit6: 'mode5',
    Digit7: 'mode6',
    Digit8: 'mode7',
  }
  if (g.batting && !g.shot && ['ready', 'run', 'flight'].includes(g.phase) && g.progress < 0.65 && (k === 'KeyZ' || k === 'KeyX')) {
    g.creaseX = clamp((g.creaseX || 0) + (k === 'KeyX' ? 0.14 : -0.14), -0.55, 0.55)
    radar()
    return
  }
  if (!g.batting && g.phase === 'ready' && ['KeyS','KeyA','KeyD','ShiftLeft','ShiftRight','AltLeft','AltRight'].includes(k)) {
    // Cricket 07 bowling keys: S stock delivery, A / D / Shift / Alt special deliveries.
    g.mode = k === 'KeyS' ? 0 : k === 'KeyA' ? 1 : k === 'KeyD' ? 2 : 3
    play()
    return
  }
  if (keys[k]) action(keys[k])
  if (g.phase === 'hit' && (k === 'ArrowUp' || k === 'ArrowDown')) {
    aimReturn(k === 'ArrowUp' ? 'keeper' : 'bowler')
    return
  }
  if (!g.batting && g.phase === 'ready' && ['ArrowUp', 'ArrowDown'].includes(k))
    g.length = clamp(g.length + (['ArrowUp', 'KeyW'].includes(k) ? 0.25 : -0.25), 1.2, 8.3)
  if (!g.batting && ['ArrowLeft', 'ArrowRight'].includes(k))
    aim((k === 'ArrowLeft' || k === 'KeyA' ? -1 : 1) * (g.batting ? 0.13 : 0.05))
})
window.addEventListener('keyup', (e) => held.delete(keyFor(e)))
window.addEventListener('blur', () => {
  held.clear()
  if (g && overlay.hidden) pause()
})
function meter(value, msg, halfWidth = 0.18 / 2.25 / 2.54, perfect = 0) {
  $('meter').classList.remove('rhythm')
  $('meter').style.setProperty('--perfect', (100 * perfect).toFixed(2) + '%')
  $('meter').style.setProperty('--window', (100 * halfWidth).toFixed(2) + '%')
  show('meter', true)
  $('meter').style.setProperty('--pos', clamp(value) * 100 + '%')
  $('meter').lastElementChild.textContent = msg
}
function tick(delta) {
  if (g.review) return updateReview(delta)
  const dt = delta * (g.replay ? 0.54 : 1)
  g.time += dt
  g.clock += dt
  if (g.phase === 'ready' && g.flyover > 0) g.flyover = Math.max(0, g.flyover - dt)
  updateWeatherPill()
  const h = (k) => Number(held.has(k))
  if (g.batting && !g.shot && !g.replay) {
    const canShuffle = g.phase === 'ready' || g.phase === 'run' || (g.phase === 'flight' && g.progress < 0.65)
    const sh = h('KeyX') - h('KeyZ')
    if (sh && canShuffle) {
      g.creaseX = clamp((g.creaseX || 0) + sh * dt * 1.45, -0.55, 0.55)
      radar()
    }
    const nextLoft = shotType(g.selection) === 1 || held.has('ShiftLeft') || held.has('ShiftRight')
    const nextBlock = g.selection === 'block' || held.has('KeyW')
    if (nextLoft !== g.loftPreview || nextBlock !== g.blockPreview) {
      g.loftPreview = nextLoft
      g.blockPreview = nextBlock
      radar()
    }
  }
  if (!g.batting && g.phase === 'ready') {
    aim((h('ArrowRight') - h('ArrowLeft')) * dt * 0.68)
    g.length = clamp(g.length + (h('ArrowUp') - h('ArrowDown')) * dt * 3.3, 1.2, 8.3)
    // Match the constrained landing mark used by the delivery model.
    if (g.pace && g.mode === 4) g.length = Math.max(7.65, g.length)
    if (g.pace && g.mode === 5) g.length = Math.min(2.2, g.length)
    const targetLabel = $('bowling-target')
    if (targetLabel && targetLabel.textContent !== bowlingTarget()) targetLabel.textContent = bowlingTarget()
  }
  if (g.phase === 'result') {
    if (g.res?.extended && g.post < (g.res.endTime || g.res.duration)) {
      g.post = Math.min(g.res.endTime || g.res.duration, g.post + dt)
    }
    if (!done(s, limit, target) && mpMode !== 'online') {
      const secs = Math.max(1, Math.ceil(5 - g.clock))
      const btn = dock.querySelector('[data-action=next]')
      if (btn && secs !== g.lastNextSec) {
        g.lastNextSec = secs
        btn.innerHTML = '<kbd>' + binding('Enter') + '</kbd>' + (wt ? (wt.trialsLeft <= 0 ? 'Start match' : 'Next trial (' + secs + 's)') : 'Next ball (' + secs + 's)')
      }
      if (g.clock >= 5) {
        if (wt) {
          next()
          return
        }
        const newOver = s.balls > 0 && s.balls % 6 === 0 && s.history.at(-1) !== 'Wd' && !practice
        ready()
        if (g.batting && !newOver) play()
        return
      }
    }
  }
  if (g.phase === 'run') {
    if (!g.batting && !g.replay && g.error === undefined) {
      const rhythm = strides.map((t, i) => g.taps[i] != null ? (g.taps[i] > 0.56 ? '●' : '◐') : g.clock > t + 0.15 ? '×' : '○')
      const next = strides.findIndex((t, i) => g.clock <= t + 0.15 && g.taps[i] == null)
      const pos = g.clock / (2 * releaseAt)
      show('meter', false)
      renderBowlArc(pos, false, next < 0 ? 'RELEASE · S' : 'STRIDE · J', rhythm.join(' '))
    }
    if (g.clock >= 1.6) {
      if (!g.batting && !g.replay) release()
      show('meter', false)
      const overshoot = g.clock - 1.6
      changePhase('flight')
      g.clock = overshoot
      g.progress = overshoot / flightSeconds()
    }
  } else if (g.phase === 'flight') {
    const d = g.delivery,
      duration = flightSeconds()
    g.progress = g.clock / duration
    if (g.batting && !g.replay && !g.purist) {
      const preview = g.shot || {
        foot: g.foot, creaseX: g.creaseX, angle: g.angle, t: idealContact, power:g.power,
        type: shotType(g.selection), advance: g.selection === 'advance', style: g.selection,
      }
      if (!g.shot && g.selection === 'ground') {
        preview.type = g.blockPreview ? 2 : g.loftPreview ? 1 : 0
        preview.style = ''
      } else if (!g.shot && shots.indexOf(g.selection) < 4) preview.style = ''
      const { goodWindow, perfectWindow } = contactModel(d, preview, level)
      const label = !goodWindow ? 'Out of reach' : g.selection !== 'ground' ? shotTitles[shots.indexOf(g.selection)] : preview.type === 1 ? 'Loft' : preview.type === 2 ? 'Defence' : 'Drive'
      const step = g.foot === 'auto' ? '' : g.foot === 'front' ? 'Front · ' : 'Back · '
      meter((g.shot?.t ?? g.progress) / (2 * idealContact), g.shot ? 'Committed' : step + label + ' · ' + d.lengthLabel,
        goodWindow / (2 * idealContact), perfectWindow / (2 * idealContact))
    }
    if (!g.bounced && d.pos(g.progress)[2] >= d.bounce) {
      fx('bounce')
      g.bounced = true
    }
    const shot = g.replay ? g.savedShot : g.cpu
    if (shot && g.progress >= shot.t) g.shot = shot
    if (g.progress >= 1) {
      if (!g.batting && !g.replay) g.shot = g.cpu
      if (!g.replay) {
        g.savedShot = g.shot
        g.res = resolve(d, g.shot, g.batting ? level : 1)
        g.appeal = !wt && mpMode !== 'online' ? appealFor(d, g.shot, g.res) : null
        g.res.mirror = camFacing()
        g.catchQte = ''
        g.stumpQte = ''
        g.stumpElapsed = 0
        g.ovAlerted = false
        g.settled = false
        if (g.batting && (!g.res.miss || g.res.byes)) g.runner = newRun()
        if (g.batting) {
          const rs = g.res
          if (g.appeal) popup('HOWZAT?', 'small')
          else if (rs.wide) popup('WIDE', 'bad')
          else if (rs.byes) popup('PAST KEEPER — RUN!', 'ok')
          else if (rs.miss) popup(rs.out ? rs.out.toUpperCase() + '!' : g.shot ? rs.feedback.toUpperCase() : 'LEFT ALONE', 'bad')
          else {
            const label = rs.grade === rs.feedback ? rs.grade : rs.grade + ' · ' + rs.feedback
            popup(label.toUpperCase(), rs.grade === 'Perfect' ? 'good' : rs.grade === 'Good' ? 'ok' : 'bad')
          }
        }
      }
      g.shot = g.savedShot
      if (g.batting && g.shot && !g.replay && !g.res.wide && !g.purist) {
        // Post-swing timing needle linger so the player reads exact Early/Late offset!
        g.meterLinger = 1.9
        $('meter').classList.add('linger')
        const lbl = g.appeal ? 'Appeal' : g.res.miss ? (g.res.out ? g.res.out.toUpperCase() : g.res.feedback) : g.res.grade
        $('meter').lastElementChild.textContent = lbl.toUpperCase()
      } else {
        show('meter', false)
      }
      changePhase('hit')
      g.hold = g.replay ? 0 : impactHold(g.res)
      g.impactDuration = g.hold
      contactMix(g.res, !!g.shot)
    }
  } else if (g.phase === 'hit') {
    const r = g.res
    const old = g.post
    const interactive = !g.batting && !g.replay && r.out === 'Caught'
    const interactiveStump = !g.batting && !g.replay && r.out === 'Stumped' && !r.stumpMissed
    const pace = g.batting || r.dropped || r.stumpMissed || interactive || interactiveStump ? 1 : r.duration > 3 ? 1.32 : 1.1
    const stumpEnd = r.wicketTime ?? (r.keeperTime || 0.4) + 0.32
    const elapsed = interactive && r.pickup < 0.85
      ? Math.min(g.clock / 0.85, 1) * r.pickup + Math.max(0, g.clock - 0.85)
      : interactiveStump && stumpEnd < 0.95
        ? Math.min(g.clock / 0.95, 1) * stumpEnd + Math.max(0, g.clock - 0.95)
        : g.clock * pace
    g.actionTime = elapsed
    const maxT = r.extended ? Math.max(r.duration, r.endTime || 0) : r.duration
    g.post = Math.min(maxT, elapsed)
    trackRadar()
    if (r.diving && !g.dived && g.post >= r.pickup - 0.12) {
      fx('dive')
      g.dived = true
    }
    if (r.overthrow && !g.ovAlerted && g.post >= r.overthrowStart) {
      g.ovAlerted = true
      fx('wide')
      popup('OVERTHROW — RUN!', 'bad')
      say('Wild throw! Overthrow allows extra runs!', { mood: 'boundary', force: true })
    }
    if (interactive && g.catchQte !== 'caught') {
      g.catchElapsed = elapsed
      const cue = catchWindow(r.pickup, elapsed)
      if (elapsed >= r.pickup && g.catchQte === 'armed') {
        g.catchQte = 'caught'
        popup(g.appeal ? 'HOWZAT?' : 'CAUGHT!', 'good')
      } else if (cue.expired || (elapsed >= r.pickup && g.catchQte === 'missed')) {
        g.clock = elapsed
        dropCatch(r)
      } else if (cue.open && !['missed', 'armed'].includes(g.catchQte)) {
        if (g.catchQte !== 'open') popup('')
        g.catchQte = 'open'
        const el = $('catch-qte')
        el.hidden = false
        el.querySelector('b').textContent = 'CATCH!'
        el.style.setProperty('--cq-scale', (1.85 - cue.progress * 0.88).toFixed(3))
        el.classList.toggle('sweet', cue.sweet)
      }
    }
    if (interactiveStump && g.stumpQte !== 'taken') {
      g.stumpElapsed = elapsed
      const cue = stumpWindow(r.keeperTime || 0.4, r.wicketTime, elapsed)
      if (elapsed >= cue.end && g.stumpQte === 'armed') {
        g.stumpQte = 'taken'
        popup('STUMPED!', 'good')
      } else if (cue.expired || (elapsed >= cue.end && g.stumpQte === 'missed')) {
        g.clock = elapsed
        missStumping(r)
      } else if (cue.open && !['missed', 'armed'].includes(g.stumpQte)) {
        if (g.stumpQte !== 'open') popup('OUT OF CREASE!', 'small')
        g.stumpQte = 'open'
        const el = $('catch-qte')
        el.hidden = false
        el.querySelector('b').textContent = 'STUMP!'
        el.style.setProperty('--cq-scale', (1.85 - cue.progress * 0.88).toFixed(3))
        el.classList.toggle('sweet', cue.sweet)
      }
    }
    if (g.meterLinger > 0) {
      g.meterLinger = Math.max(0, g.meterLinger - dt)
      if (g.meterLinger <= 0) {
        $('meter').classList.remove('linger')
        show('meter', false)
      }
    }
    if (g.runner && !g.replay && old < r.duration) {
      const wasCanDive = g.runner.active && !g.runner.diveUsed && (g.runner.returning ? g.runner.fraction <= 0.38 : g.runner.fraction >= 0.62)
      advance(g.runner, Math.min(g.post, r.duration), Math.min(g.post, r.duration) - old)
      const nowCanDive = g.runner.active && !g.runner.diveUsed && (g.runner.returning ? g.runner.fraction <= 0.38 : g.runner.fraction >= 0.62)
      if (wasCanDive !== nowCanDive && g.phase === 'hit' && g.batting && !g.settled) controls()
      $('runners').innerHTML = inset(g.runner)
    } else if (!g.batting && !g.replay && r.throwing && !r.out && g.post < r.releaseTime && !$('runners').firstChild) {
      $('runners').innerHTML = throwInset(g.throwEnd)
    }
    if (g.runner && !g.replay && !g.settled && g.post >= r.duration) {
      g.settled = true
      settle(g.runner, r, target ? target - s.score : Infinity, g.throwEnd || 'keeper')
      if (!wt && mpMode !== 'online' && (r.out === 'Run out' || r.closeReturn))
        g.appeal = appealFor(g.delivery, g.savedShot, r, g.runner)
      controls()
    }
    if ((g.post >= r.duration || (!g.batting && g.post >= r.releaseTime)) && $('runners').firstChild) $('runners').replaceChildren()
    if (!g.appeal && !g.sounded && g.post >= decisionTime(r) && (!interactive || g.catchQte === 'caught') && (!interactiveStump || g.stumpQte === 'taken')) {
      if (r.wide) { fx('wide'); umpireCall('Wide!') }
      else if (r.noBall) { fx('wide'); umpireCall('No ball, free hit!') }
      else if (r.out) {
        fx(
          r.out === 'Caught'
            ? 'caught'
            : r.out === 'Lbw' ? 'out'
            : r.out === 'Bowled'
              ? 'bowled'
              : r.out === 'Stumped'
                ? 'stumped'
                : 'runout',
        )
        umpireCall(r.out === 'Stumped' ? 'Stumped!' : r.out === 'Run out' ? 'Out!' : 'Howzat! Out!')
      }
      else if (r.overthrow && r.overthrowBoundary) { fx('four'); umpireCall('Four!') }
      else if (r.runs >= 6) { fx('six'); umpireCall('Six!') }
      else if (r.runs >= 4) { fx('four'); umpireCall('Four!') }
      g.sounded = true
    }
    if (elapsed >= r.duration + 0.42 * pace) {
      hideCatchQte()
      if (g.appeal && !g.replay) return beginReview()
      result()
    }
  }
}
// Broadcast confetti burst canvas (respects prefers-reduced-motion)
const confettiParts = []
function fireConfetti(colors = ['#bfff3d', '#ffd166', '#ffffff'], count = 60) {
  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const cv = $('confetti')
  if (!cv || activeGraphics === 'Eco') return
  if (cv.width !== innerWidth || cv.height !== innerHeight) {
    cv.width = innerWidth
    cv.height = innerHeight
  }
  for (let i = 0; i < count; i++) {
    confettiParts.push({
      x: innerWidth * (0.2 + Math.random() * 0.6),
      y: innerHeight * (0.12 + Math.random() * 0.28),
      vx: (Math.random() - 0.5) * 440,
      vy: -140 - Math.random() * 280,
      w: 6 + Math.random() * 6,
      h: 4 + Math.random() * 5,
      rot: Math.random() * Math.PI * 2,
      vr: (Math.random() - 0.5) * 10,
      color: colors[i % colors.length],
      life: 1.5 + Math.random() * 1.3,
    })
  }
}
function drawConfetti(dt) {
  const cv = $('confetti')
  if (!cv || !confettiParts.length) {
    if (cv && cv.width) {
      const ctx = cv.getContext('2d')
      if (ctx) ctx.clearRect(0, 0, cv.width, cv.height)
    }
    return
  }
  const ctx = cv.getContext('2d')
  if (!ctx) return
  ctx.clearRect(0, 0, cv.width, cv.height)
  for (let i = confettiParts.length - 1; i >= 0; i--) {
    const p = confettiParts[i]
    p.life -= dt
    if (p.life <= 0) {
      confettiParts.splice(i, 1)
      continue
    }
    p.vy += 520 * dt
    p.x += p.vx * dt
    p.y += p.vy * dt
    p.rot += p.vr * dt
    ctx.save()
    ctx.translate(p.x, p.y)
    ctx.rotate(p.rot)
    ctx.globalAlpha = clamp(p.life / 0.8, 0, 1)
    ctx.fillStyle = p.color
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h)
    ctx.restore()
  }
}

function frame(now) {
  pollPads()
  const frameMs = now - last
  const delta = clamp(frameMs / 1000, 0, 0.085)
  last = now
  if (ceremonyScene && overlay.hidden) {
    ceremonyScene.clock += delta
    scene.setCeremony(ceremonyScene)
    scene.draw(null)
  } else if (tossScene && overlay.hidden) {
    tossScene.clock += delta
    if (tossScene.stage === 'flip') {
      tossScene.t += delta
      if (tossScene.t >= 1.75) {
        tossScene.stage = 'result'
        fx('milestone', 0.45)
        renderTossHud()
      }
    }
    scene.setToss(tossScene)
    scene.draw(null)
  } else if (g && !paused && overlay.hidden) {
    if (graphicsMode === 'Auto' && !document.hidden) {
      graphics.sample(frameMs)
      if (activeGraphics !== graphics.effective(graphicsMode) && ['ready', 'result'].includes(g.phase)) applyGraphics()
    }
    const frozen = Math.min(g.hold || 0, delta)
    g.hold = Math.max(0, (g.hold || 0) - frozen)
    if (delta > frozen) tick(delta - frozen)
    scene.draw(g)
  }
  drawConfetti(delta)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
