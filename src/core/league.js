// Round-robin League Table (Points + NRR) and Orange/Purple Cap leaderboards.

export function calcNrr(row) {
  const fOvers = Math.max(1 / 6, (row.bf || 0) / 6)
  const aOvers = Math.max(1 / 6, (row.ba || 0) / 6)
  if (!row.bf && !row.ba) return 0
  return (row.rf || 0) / fOvers - (row.ra || 0) / aOvers
}

export function newLeague(era, teamList) {
  const rows = {}
  for (const t of teamList) {
    rows[t.id] = { id: t.id, name: t.name, code: t.code, flag: t.flag, p: 0, w: 0, l: 0, t: 0, pts: 0, rf: 0, bf: 0, ra: 0, ba: 0 }
  }
  return { era, rows, batters: {}, bowlers: {}, played: 0 }
}

export function recordLeagueMatch(lg, match, teamFn, limitBalls = 12) {
  if (!lg || !match || match.length < 2) return lg
  const a = match[0], b = match[1]
  const ta = teamFn(a.side), tb = teamFn(b.side)
  if (!ta || !tb) return lg
  const ra = lg.rows[ta.id], rb = lg.rows[tb.id]
  if (!ra || !rb) return lg

  ra.p++; rb.p++; lg.played++
  // For NRR, an all-out innings counts as the full quota of overs.
  const bfa = a.wickets >= 10 ? limitBalls : Math.max(1, a.balls)
  const bfb = b.wickets >= 10 ? limitBalls : Math.max(1, b.balls)
  ra.rf += a.score; ra.bf += bfa; ra.ra += b.score; ra.ba += bfb
  rb.rf += b.score; rb.bf += bfb; rb.ra += a.score; rb.ba += bfa

  if (a.score > b.score) { ra.w++; rb.l++; ra.pts += 2 }
  else if (b.score > a.score) { rb.w++; ra.l++; rb.pts += 2 }
  else { ra.t++; rb.t++; ra.pts += 1; rb.pts += 1 }

  for (const inn of [a, b]) {
    if (inn.superOver) continue
    const bt = teamFn(inn.side)
    const opp = teamFn(1 - inn.side)
    if (!bt || !opp) continue
    (inn.batters || []).forEach((bat, i) => {
      if (!bat || (!bat.balls && !bat.runs && !bat.out)) return
      const name = bt.players[i] || ('Batter ' + (i + 1))
      const key = bt.id + ':' + name
      const rec = (lg.batters[key] ||= { name, team: bt.code, flag: bt.flag, runs: 0, balls: 0, fifties: 0, hundreds: 0, high: 0, outs: 0 })
      rec.runs += bat.runs || 0
      rec.balls += bat.balls || 0
      if (bat.out) rec.outs++
      if ((bat.runs || 0) >= 100) rec.hundreds++
      else if ((bat.runs || 0) >= 50) rec.fifties++
      if ((bat.runs || 0) > rec.high) rec.high = bat.runs || 0
    })
    ;(inn.bowling || []).forEach((bw, i) => {
      if (!bw || !bw.balls) return
      const name = opp.players[i] || ('Bowler ' + (i + 1))
      const key = opp.id + ':' + name
      const rec = (lg.bowlers[key] ||= { name, team: opp.code, flag: opp.flag, wickets: 0, runs: 0, balls: 0, bestW: 0, bestR: 999 })
      rec.wickets += bw.wickets || 0
      rec.runs += bw.runs || 0
      rec.balls += bw.balls || 0
      const w = bw.wickets || 0, r = bw.runs || 0
      if (w > rec.bestW || (w === rec.bestW && r < rec.bestR)) {
        rec.bestW = w
        rec.bestR = r
      }
    })
  }
  return lg
}

export function standings(lg) {
  return Object.values(lg?.rows || {})
    .map((r) => ({ ...r, nrr: calcNrr(r) }))
    .sort((x, y) => y.pts - x.pts || y.nrr - x.nrr || y.rf - x.rf)
}

export function orangeCap(lg, n = 6) {
  return Object.values(lg?.batters || {})
    .filter((b) => b.runs > 0 || b.balls > 0)
    .sort((x, y) => y.runs - x.runs || (y.runs / Math.max(1, y.balls)) - (x.runs / Math.max(1, x.balls)))
    .slice(0, n)
}

export function purpleCap(lg, n = 6) {
  return Object.values(lg?.bowlers || {})
    .filter((b) => b.balls > 0)
    .sort((x, y) => y.wickets - x.wickets || (x.runs / Math.max(1, x.balls)) - (y.runs / Math.max(1, y.balls)))
    .slice(0, n)
}

export function leagueHtml(lg) {
  const rows = standings(lg)
  const orange = orangeCap(lg)
  const purple = purpleCap(lg)
  const tableRows = rows.map((r, i) => {
    const nrr = (r.nrr >= 0 ? '+' : '') + r.nrr.toFixed(2)
    return '<tr class="' + (i < 4 ? 'qual' : '') + '"><td>' + (i + 1) + '</td><td class="lt-team">' + r.flag + ' <b>' + r.name + '</b></td>' +
      '<td>' + r.p + '</td><td>' + r.w + '</td><td>' + r.l + '</td><td>' + r.t + '</td>' +
      '<td class="lt-pts">' + r.pts + '</td><td class="lt-nrr">' + nrr + '</td></tr>'
  }).join('')
  const oRows = orange.length
    ? orange.map((b, i) => {
        const sr = b.balls ? ((b.runs * 100) / b.balls).toFixed(0) : '0'
        return '<tr><td>' + (i + 1) + '</td><td class="lt-team">' + b.flag + ' <b>' + b.name + '</b> <small>' + b.team + '</small></td><td><b>' + b.runs + '</b></td><td>' + b.balls + '</td><td>' + sr + '</td></tr>'
      }).join('')
    : '<tr><td colspan="5" class="lt-empty">Play or simulate a round to crown the Orange Cap leader.</td></tr>'
  const pRows = purple.length
    ? purple.map((b, i) => {
        const econ = b.balls ? ((b.runs * 6) / b.balls).toFixed(1) : '0.0'
        return '<tr><td>' + (i + 1) + '</td><td class="lt-team">' + b.flag + ' <b>' + b.name + '</b> <small>' + b.team + '</small></td><td><b>' + b.wickets + '</b></td><td>' + econ + '</td><td>' + b.bestW + '/' + (b.bestR === 999 ? 0 : b.bestR) + '</td></tr>'
      }).join('')
    : '<tr><td colspan="5" class="lt-empty">Play or simulate a round to crown the Purple Cap leader.</td></tr>'
  return (
    '<div class="lg-wrap">' +
    '<div class="lg-head"><span>' + lg.era.toUpperCase() + ' SEASON · ' + lg.played + ' MATCHES PLAYED</span>' +
    '<div class="lg-actions"><button type="button" id="lgSimRound" class="primary">Sim Round</button><button type="button" id="lgReset" class="secondary">Reset</button></div></div>' +
    '<div class="lg-grid">' +
    '<div class="lg-section"><h4>Points Table</h4><div class="lg-scroll"><table class="lg-table"><thead><tr><th>#</th><th>Team</th><th>P</th><th>W</th><th>L</th><th>T</th><th>Pts</th><th>NRR</th></tr></thead><tbody>' + tableRows + '</tbody></table></div></div>' +
    '<div class="lg-caps">' +
    '<div class="lg-cap orange"><h4>Orange Cap · Most Runs</h4><table class="lg-table"><thead><tr><th>#</th><th>Batter</th><th>R</th><th>B</th><th>SR</th></tr></thead><tbody>' + oRows + '</tbody></table></div>' +
    '<div class="lg-cap purple"><h4>Purple Cap · Most Wickets</h4><table class="lg-table"><thead><tr><th>#</th><th>Bowler</th><th>W</th><th>Ec</th><th>Best</th></tr></thead><tbody>' + pRows + '</tbody></table></div>' +
    '</div></div></div>'
  )
}
