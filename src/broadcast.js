import { overText, done } from './core/cricket.js'
import { evidenceRows } from './core/review.js'
import { batterTrait, bowlerTrait, pressureLabel } from './core/traits.js'

export function scoreContext(s, limit, target, test) {
  const fall = s.fow?.at(-1)
  const stand = s.score - (fall?.score ?? 0)
  const projected = !test && !target && s.balls > 0 && !done(s, limit, target)
    ? Math.round(s.score * limit / s.balls) : null
  return { stand, projected }
}

export function confLabel(conf = 0.4) {
  return conf >= 0.78 ? 'FEARLESS' : conf >= 0.56 ? 'CONFIDENT' : conf >= 0.36 ? 'SETTLED' : 'NERVY'
}
export function staminaLabel(stamina = 1) {
  return stamina >= 0.8 ? 'FRESH' : stamina >= 0.62 ? 'STEADY' : 'TIRED'
}
export function currentOverBalls(s) {
  if (Array.isArray(s?.thisOver)) return s.thisOver
  const hist = s?.history || []
  const legalTarget = (s?.balls || 0) % 6
  if (!hist.length) return []
  const isExtra = (k) => k === 'Wd' || String(k).startsWith('Nb')
  if (legalTarget === 0) {
    const out = []
    for (let i = hist.length - 1; i >= 0 && isExtra(hist[i]); i--) out.unshift(hist[i])
    return out
  }
  let legal = 0
  const out = []
  for (let i = hist.length - 1; i >= 0; i--) {
    const k = hist[i]
    if (!isExtra(k)) {
      if (legal >= legalTarget) break
      legal++
    }
    out.unshift(k)
  }
  return out
}

export function scoreboard(s, t, opp, limit, target, practice = false, test = false) {
  const board = document.getElementById('board')
  const pair = [s.striker, s.partner]
    .map((index, i) => {
      const b = s.batters[index]
      const cVal = b.conf ?? 0.4
      const cTag = confLabel(cVal)
      const bStam = b.stamina ?? 1
      const bTrait = i ? null : batterTrait(t.players[index], index)
      const meta = i
        ? ''
        : '<span class="sb-meta">' +
          '<span class="sb-meter" title="Confidence: ' + cTag + ' (' + Math.round(cVal * 100) + '%)"><i style="width:' + Math.round(cVal * 100) + '%"></i></span>' +
          '<span class="sb-meter stam" title="Batter stamina ' + Math.round(bStam * 100) + '%"><i style="width:' + Math.round(bStam * 100) + '%"></i></span>' +
          (bTrait ? '<em class="trait-pill bat" title="' + bTrait.tip + '">' + bTrait.label + '</em>' : '') +
          '</span>'
      return (
        '<div class="sb-bat' + (i ? '' : ' striker') + '">' +
        '<span class="sb-name">' + t.players[index] + (i ? '' : '<em>*</em>') + '</span>' +
        '<span class="sb-fig"><strong>' + b.runs + '</strong><small>' + b.balls + '</small></span>' +
        meta +
        '</div>'
      )
    })
    .join('')
  const last = currentOverBalls(s)
    .map(
      (k) =>
        '<i class="' +
        (k === 'W' ? 'w' : k >= 4 || k === 'Nb4' || k === 'Nb6' ? 'boundary' : String(k).startsWith('Nb') ? 'nb' : '') +
        '">' +
        (k === 0 ? '•' : k) +
        '</i>',
    )
    .join('')
  const { stand, projected } = scoreContext(s, limit, target, test)
  const chase = practice
    ? 'NETS'
    : s.freeHit
      ? 'FREE HIT'
      : target
        ? 'NEED ' + Math.max(0, target - s.score) + ' OFF ' + (limit - s.balls)
        : 'RR ' + ((6 * s.score) / Math.max(1, s.balls)).toFixed(2)
  const bowler = opp.players[s.bowler]
  const bwStyle = opp.squad?.[s.bowler]?.style || 'pf'
  const bwTrait = bowlerTrait(bowler, bwStyle)
  const stamVal = s.bowling?.[s.bowler]?.stamina ?? 1
  const stam = Math.round(stamVal * 100)
  const sTag = staminaLabel(stamVal)
  const pVal = Math.round(s.pressure || 0)
  const pTag = pressureLabel(pVal)
  const pressureHtml = !practice && pTag
    ? '<div class="pressure-meter" title="Field pressure from dots and wickets"><span class="p-bar"><i style="width:' + pVal + '%"></i></span><em>' + pTag + '</em></div>'
    : ''
  board.innerHTML =
    '<div class="tvscore">' +
    t.flag +
    ' <span class="tv-code">' + t.code + '</span>' +
    ' <strong>' + s.score + '/' + s.wickets + '</strong></div>' +
    '<div class="overs">' +
    (s.superOver ? '<span>SO ' + s.superOver + '</span><small>' + s.balls + '/6</small>'
      : practice ? '<span>NETS</span><small>' + overText(s.balls) + ' OV</small>'
      : test ? '<span>' + overText(s.balls) + '</span><small>OVERS</small>'
      : '<span>' + overText(s.balls) + '</span><small>/ ' + limit / 6 + ' OV</small>') +
    '</div>' +
    '<div class="pair">' + (done(s, limit, target) ? '<span class="sb-done">Innings complete</span>' : pair) + '</div>' +
    '<div class="bowler">' +
    '<div class="bw-top">' + opp.flag + '<span class="bw-name">' + bowler + '</span></div>' +
    '<div class="bw-meta"><span class="sb-meter stam" title="Bowler stamina: ' + sTag + ' (' + stam + '%)"><i style="width:' + stam + '%"></i></span><em class="trait-pill bowl" title="' + bwTrait.tip + '">' + bwTrait.label + '</em></div>' +
    '</div>' +
    '<div class="balls">' + last + '</div>' +
    '<div class="rate' + (s.freeHit ? ' freehit' : '') + '">' +
    '<span>' + chase + '</span>' +
    (practice ? '' : '<small>PART ' + stand + (projected == null ? '' : ' · PROJ ' + projected) + '</small>') +
    pressureHtml +
    '</div>'
}

// Cricket 07 style wagon wheel: mirrors identically to the live screen & radar direction!
// mirror = -1 (default broadcast bowler-end view) or +1 (behind-the-batter close view).
export function wagonWheel(s, mirror = -1) {
  const shots = s.shots || []
  const lines = shots
    .filter((x) => x.runs > 0 && !x.out)
    .map((x) => {
      const m = x.mirror !== undefined ? x.mirror : mirror
      const r = x.runs >= 6 ? 52 : x.runs === 4 ? 48 : x.runs === 3 ? 34 : x.runs === 2 ? 26 : 18
      const px = 60 + m * Math.sin(x.angle) * r, py = 60 - Math.cos(x.angle) * r
      const c = x.runs >= 6 ? '#c0fb43' : x.runs === 4 ? '#5fd6ff' : '#ffffff9c'
      return '<line x1="60" y1="60" x2="' + px.toFixed(1) + '" y2="' + py.toFixed(1) + '" stroke="' + c + '" stroke-width="' + (x.runs >= 4 ? 2.4 : 1.4) + '" stroke-linecap="round"/>'
    })
    .join('')
  const runs = shots.reduce((n, x) => n + (x.runs || 0), 0)
  return (
    '<div class="wheel"><svg viewBox="0 0 120 120" role="img" aria-label="Wagon wheel">' +
    '<circle cx="60" cy="60" r="54" fill="#0b2140" stroke="#ffffff55"/>' +
    '<circle cx="60" cy="60" r="26" fill="none" stroke="#ffffff2e" stroke-dasharray="2 3"/>' +
    '<text x="60" y="13" text-anchor="middle" fill="#a8c2e0" font-size="7" font-weight="700" stroke="none">STRAIGHT</text>' +
    '<path d="M57 54h6v12h-6z" fill="#e7d7b3"/>' +
    lines +
    '<circle cx="60" cy="60" r="2.4" fill="#fff"/>' +
    '</svg><small>' + runs + ' runs in shots</small></div>'
  )
}

// Where the ball pitched (Hawk-Eye style pitch map).
export function pitchMap(s) {
  const balls = s.pitch || []
  const dots = balls
    .map((b) => {
      const x = 60 + (b.x / 0.9) * 30
      const y = 16 + ((b.z - 1) / 8.2) * 78
      const c = b.wicket ? '#ff6b7a' : b.wide ? '#ffd166' : b.runs >= 4 ? '#c0fb43' : '#ffffffcc'
      return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="2.6" fill="' + c + '"/>'
    })
    .join('')
  return (
    '<div class="wheel"><svg viewBox="0 0 120 120" role="img" aria-label="Pitch map">' +
    '<rect x="44" y="8" width="32" height="104" rx="2" fill="#cbb58f"/>' +
    '<rect x="44" y="34" width="32" height="2" fill="#fff9"/>' +
    '<rect x="44" y="88" width="32" height="2" fill="#fff9"/>' +
    '<path d="M54 96h5v2h-5zm7 0h5v2h-5zm7 0h5v2h-5z" fill="#fff"/>' +
    dots +
    '</svg><small>' + balls.length + ' balls bowled</small></div>'
  )
}

// EA Cricket 07 Manhattan chart: runs per over with wicket dots.
export function manhattanChart(s) {
  const overs = [...(s.overRuns || [])]
  const wkts = [...(s.overWickets || [])]
  if (s.balls % 6 > 0) {
    overs.push(s.curOverRuns || 0)
    wkts.push(s.curOverWickets || 0)
  }
  if (!overs.length) return ''
  const max = Math.max(10, ...overs)
  const w = Math.max(6, Math.min(20, 96 / overs.length))
  const gap = (96 - w * overs.length) / Math.max(1, overs.length)
  const bars = overs
    .map((r, i) => {
      const h = Math.max(3, (r / max) * 76)
      const x = 12 + i * (w + gap)
      const y = 94 - h
      const dots = Array.from(
        { length: wkts[i] || 0 },
        (_, k) => '<circle cx="' + (x + w / 2).toFixed(1) + '" cy="' + Math.max(8, y - 6 - k * 7).toFixed(1) + '" r="2.7" fill="#ff5a6a"/>',
      ).join('')
      return '<rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="1.5" fill="#c0fb43"/>' + dots
    })
    .join('')
  return (
    '<div class="wheel"><svg viewBox="0 0 120 120" role="img" aria-label="Manhattan chart">' +
    '<rect width="120" height="120" rx="6" fill="#0b2140"/>' +
    '<line x1="10" y1="94" x2="110" y2="94" stroke="#ffffff44"/>' +
    bars +
    '<text x="60" y="111" text-anchor="middle" fill="#a8c2e0" font-size="9" font-weight="700">RUNS / OVER</text>' +
    '</svg><small>Manhattan</small></div>'
  )
}

// EA Cricket 07 Worm chart: cumulative score comparison across innings.
export function wormChart(match, teamFn) {
  if (!match || match.length < 1) return ''
  const series = match.map((inn) => {
    const pts = [0]
    let tot = 0
    for (const r of inn.overRuns || []) {
      tot += r
      pts.push(tot)
    }
    if (inn.balls % 6 > 0) pts.push(inn.score)
    return { pts, label: teamFn(inn.side).code }
  })
  const maxPts = Math.max(12, ...series.flatMap((x) => x.pts))
  const maxLen = Math.max(2, ...series.map((x) => x.pts.length))
  const colors = ['#c0fb43', '#5fd6ff', '#ffd166', '#ff8f96']
  const paths = series
    .map((sr, idx) => {
      const d = sr.pts
        .map((v, i) => (i ? 'L' : 'M') + (12 + (i / (maxLen - 1)) * 96).toFixed(1) + ' ' + (94 - (v / maxPts) * 76).toFixed(1))
        .join(' ')
      return '<path d="' + d + '" fill="none" stroke="' + colors[idx % colors.length] + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'
    })
    .join('')
  return (
    '<div class="wheel"><svg viewBox="0 0 120 120" role="img" aria-label="Worm chart">' +
    '<rect width="120" height="120" rx="6" fill="#0b2140"/>' +
    '<line x1="12" y1="94" x2="108" y2="94" stroke="#ffffff44"/>' +
    '<line x1="12" y1="16" x2="12" y2="94" stroke="#ffffff44"/>' +
    paths +
    '<text x="60" y="111" text-anchor="middle" fill="#a8c2e0" font-size="9" font-weight="700">WORM CHART</text>' +
    '</svg><small>' + series.map((x) => x.label).join(' vs ') + '</small></div>'
  )
}

// Broadcast Hawk-Eye verdict panel shown during LBW/Bowled replays
export function hawkEyeBadge(res) {
  const h = res?.hawkEye
  if (!h) return ''
  if (res.contact === 'pad') {
    const rows = evidenceRows({kind:'Lbw', h, impact:h.impactInLine})
    if (res.review) rows.push(['Decision', res.review])
    return '<div class="hawkeye"><h4>HAWK-EYE</h4>' + rows.map(([key,value]) =>
      '<div class="he-row"><span>' + key.toUpperCase() + '</span><b class="' +
      (value === 'Hitting' ? 'hit' : 'ok') + '">' + value.toUpperCase() + '</b></div>').join('') + '</div>'
  }
  const verdict = (label, ok, hit = false) =>
    '<div class="he-row"><span>' + label + '</span><b class="' + (hit ? 'hit' : ok ? 'ok' : 'no') + '">' + (ok ? (hit ? 'HITTING' : 'YES') : 'NO') + '</b></div>'
  return (
    '<div class="hawkeye"><h4>HAWK-EYE</h4>' +
    verdict('PITCHING', h.inLine, false) +
      '<div class="he-row"><span>IMPACT</span><b class="' + (h.impactInLine ? 'hit' : 'ok') + '">' + (h.impactInLine ? 'IN LINE' : 'OUTSIDE') + '</b></div>' +
    verdict('WICKETS', h.hitting, h.hitting) +
    '</div>'
  )
}

export function inset(r) {
  let u = (r.banked + r.fraction) % 2
  if (u > 1) u = 2 - u
  return (
    '<div class="mini"><b style="left:' +
    (6 + 88 * u) +
    '%"></b><i style="left:' +
    (94 - 88 * u) +
    '%"></i></div><div class="call">' +
    (r.diving
      ? 'DIVING!'
      : r.returning
        ? 'TURN BACK'
        : r.active
          ? r.queued
            ? 'TWO CALLED'
            : 'RUNNING'
          : r.banked
            ? r.banked + ' SAFE'
            : 'CALL A RUN') +
    '</div>'
  )
}

// Compact end-of-over TV recap card with ball pills, bowler figures, mini pitch-map & quick bowling actions
export function miniOverPitchMap(dots = []) {
  const pts = (dots || []).slice(-6).map((d) => {
    const x = 32 + Math.max(-0.62, Math.min(0.62, d.x || 0)) * 38
    const y = 6 + ((Math.max(1, Math.min(8.6, d.z || 5)) - 1) / 7.6) * 44
    const col = d.wicket ? '#ff5a6a' : d.inPatch ? '#bfff3d' : d.runs >= 4 ? '#ffd166' : '#8fb7ff'
    return '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="3.4" fill="' + col + '" stroke="#081325" stroke-width="0.9"/>'
  }).join('')
  return '<svg class="or-pmap" viewBox="0 0 64 56" width="52" height="46" aria-hidden="true">' +
    '<rect x="10" y="3" width="44" height="50" rx="5" fill="rgba(195,169,126,0.22)" stroke="rgba(214,232,255,0.26)"/>' +
    '<ellipse cx="38" cy="36" rx="9" ry="7" fill="rgba(255,209,102,0.18)" stroke="rgba(255,209,102,0.6)" stroke-dasharray="2 2"/>' +
    pts + '</svg>'
}
export function overRecapCard({ overNum, scoreText, overRuns, overWkts, balls, bowlerName, bowlerStats, isBowling, pitchDots = [], onPatchCount = 0 }) {
  const pills = (balls || [])
    .slice(-6)
    .map((k) => {
      const cls = k === 'W' ? 'w' : k >= 4 || k === 'Nb4' || k === 'Nb6' ? 'b' : String(k).startsWith('Wd') || String(k).startsWith('Nb') ? 'x' : ''
      return '<i class="' + cls + '">' + (k === 0 ? '•' : k) + '</i>'
    })
    .join('')
  const econ = bowlerStats && bowlerStats.balls ? ((bowlerStats.runs * 6) / bowlerStats.balls).toFixed(1) : '0.0'
  const fig = bowlerStats
    ? Math.floor(bowlerStats.balls / 6) + '.' + (bowlerStats.balls % 6) + '-' + bowlerStats.maidens + '-' + bowlerStats.runs + '-' + bowlerStats.wickets + ' · Econ ' + econ
    : ''
  const feedback = pitchDots.length ? ' · ' + onPatchCount + '/' + Math.min(6, pitchDots.length) + ' ON PATCH' : ''
  return (
    '<div class="or-head"><span>END OF OVER ' + overNum + '</span><strong>' + scoreText + '</strong></div>' +
    '<div class="or-mid"><span class="or-sum">' + overRuns + ' run' + (overRuns === 1 ? '' : 's') + (overWkts ? ' · ' + overWkts + ' wkt' + (overWkts === 1 ? '' : 's') : '') + '</span><span class="or-balls">' + pills + '</span></div>' +
    '<div class="or-plan">' + (pitchDots.length ? miniOverPitchMap(pitchDots) : '') + (bowlerName ? '<div class="or-bowler"><b>' + bowlerName + '</b><small>' + fig + feedback + '</small></div>' : '') + '</div>' +
    (isBowling ? '<div class="or-actions"><button type="button" id="orBowl">Bowler (F)</button><button type="button" id="orField">Field (G)</button><button type="button" id="orOk" class="primary">Next</button></div>' : '')
  )
}
export function throwInset(end = 'keeper') {
  const k = end === 'keeper'
  return (
    '<div class="mini throw-mini">' +
    '<span class="crease-mark keeper' + (k ? ' active' : '') + '"></span>' +
    '<span class="crease-mark bowler' + (!k ? ' active' : '') + '"></span>' +
    '<span class="end-lbl k' + (k ? ' active' : '') + '">KP</span>' +
    '<span class="end-lbl b' + (!k ? ' active' : '') + '">BW</span>' +
    '</div>' +
    '<div class="call throw-call">THROW: <b>' + (k ? 'KEEPER' : 'BOWLER') + '</b> · <kbd>↑</kbd><kbd>↓</kbd></div>'
  )
}

// Compact live shot-vector SVG shown inside boundary broadcast cards.
export function miniShotWheel(angle = 0, runs = 4, mirror = -1) {
  const len = runs >= 6 ? 21 : 17
  const dx = mirror * Math.sin(angle) * len
  const dy = mirror * Math.cos(angle) * len
  const col = runs >= 6 ? '#ffd166' : '#bfff3d'
  return '<svg class="mini-wheel" viewBox="0 0 56 56" width="44" height="44" aria-hidden="true">' +
    '<circle cx="28" cy="28" r="25" fill="rgba(7,17,32,0.72)" stroke="rgba(214,232,255,0.28)" stroke-width="1.5"/>' +
    '<circle cx="28" cy="28" r="12" fill="none" stroke="rgba(255,255,255,0.24)" stroke-dasharray="2 2"/>' +
    '<line x1="28" y1="28" x2="' + (28 + dx).toFixed(1) + '" y2="' + (28 + dy).toFixed(1) + '" stroke="' + col + '" stroke-width="2.6" stroke-linecap="round"/>' +
    '<circle cx="' + (28 + dx).toFixed(1) + '" cy="' + (28 + dy).toFixed(1) + '" r="3.2" fill="' + col + '"/>' +
    '</svg>'
}
