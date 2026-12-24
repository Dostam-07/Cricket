// Broadcast Player of the Match card & persistent Trophy Cabinet (zero emoji, inline SVG).

export const trophySvg = (size = 22) =>
  '<svg class="cup-svg" viewBox="0 0 24 24" width="' + size + '" height="' + size + '" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4z"/>' +
  '<path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>' +
  '</svg>'

export function newCabinet() {
  return { trophies: [], potmCount: 0, totalWins: 0 }
}

export function recordTrophy(cabinet, { era = 'Quick Match', trophy = 'Match Winner', teamName = '', potmName = '', margin = '' } = {}) {
  const cab = cabinet && Array.isArray(cabinet.trophies) ? cabinet : newCabinet()
  cab.totalWins = (cab.totalWins || 0) + 1
  if (potmName) cab.potmCount = (cab.potmCount || 0) + 1
  cab.trophies.unshift({
    era,
    trophy,
    teamName,
    potmName,
    margin,
    date: new Date().toISOString().slice(0, 10),
  })
  if (cab.trophies.length > 24) cab.trophies.length = 24
  return cab
}

export function potmCardHtml(hero, winnerTeam, trophyName = 'Match Winner') {
  if (!hero) return ''
  const lines = []
  if (hero.balls || hero.runs) lines.push(hero.runs + ' (' + hero.balls + ')')
  if (hero.wickets) lines.push(hero.wickets + '/' + (hero.conceded ?? 0))
  const statLine = lines.join(' · ') || 'Match impact'
  const tag = hero.wickets >= 3 ? 'BOWLING SPELL' : hero.runs >= 50 ? 'MATCH-WINNING KNOCK' : hero.wickets >= 2 ? 'ALL-ROUND DISPLAY' : 'PLAYER OF THE MATCH'
  return (
    '<div class="potm-card">' +
    '<div class="potm-top"><span class="potm-cup">' + trophySvg(20) + ' ' + trophyName.toUpperCase() + '</span><span class="potm-tag">' + tag + '</span></div>' +
    '<div class="potm-body">' +
    '<div class="potm-flag">' + (winnerTeam?.flag || '') + '</div>' +
    '<div class="potm-info"><strong>' + hero.name + '</strong><small>' + (winnerTeam?.name || '') + ' · ' + statLine + '</small></div>' +
    '</div></div>'
  )
}

export function cabinetHtml(cabinet) {
  const cab = cabinet && Array.isArray(cabinet.trophies) ? cabinet : newCabinet()
  const items = cab.trophies.length
    ? cab.trophies.slice(0, 8).map((t) =>
        '<div class="cab-item">' +
        '<span class="cab-cup">' + trophySvg(22) + '</span>' +
        '<div class="cab-meta"><b>' + t.trophy + '</b><small>' + t.era + (t.teamName ? ' · ' + t.teamName : '') + '</small>' +
        (t.potmName ? '<small class="cab-potm">POTM: ' + t.potmName + '</small>' : '') +
        '</div><span class="cab-date">' + (t.date || '') + '</span></div>'
      ).join('')
    : '<p class="cab-empty">Win matches, Knockout Cups, or Series to fill your Trophy Cabinet.</p>'
  return (
    '<div class="cab-wrap">' +
    '<div class="cab-head"><span>' + trophySvg(18) + ' TROPHY CABINET</span><small>' + cab.trophies.length + ' Trophies · ' + (cab.potmCount || 0) + ' POTM</small></div>' +
    '<div class="cab-grid">' + items + '</div></div>'
  )
}

// Persistent cross-match career player leaderboard (top run-scorers & wicket-takers).
export function newCareer() {
  return { players: {} }
}

export function recordCareerMatch(career, match, teamFn) {
  const c = career && career.players ? career : newCareer()
  const seen = new Set()
  for (const inn of match || []) {
    if (!inn || inn.superOver) continue
    const bt = teamFn(inn.side)
    const btOpp = teamFn(1 - inn.side)
    for (let i = 0; i < 11; i++) {
      const b = inn.batters?.[i]
      if (b && (b.balls > 0 || b.runs > 0 || b.out)) {
        const name = bt.players?.[i]
        if (name) {
          const row = c.players[name] || (c.players[name] = { name, team: bt.code || '', matches: 0, runs: 0, balls: 0, hs: 0, wickets: 0, conceded: 0 })
          row.runs += b.runs || 0
          row.balls += b.balls || 0
          row.hs = Math.max(row.hs || 0, b.runs || 0)
          if (!seen.has(name)) { row.matches++; seen.add(name) }
        }
      }
      const bw = inn.bowling?.[i]
      if (bw && (bw.balls > 0 || bw.wickets > 0)) {
        const name = btOpp.players?.[i]
        if (name) {
          const row = c.players[name] || (c.players[name] = { name, team: btOpp.code || '', matches: 0, runs: 0, balls: 0, hs: 0, wickets: 0, conceded: 0 })
          row.wickets += bw.wickets || 0
          row.conceded += bw.runs || 0
          if (!seen.has(name)) { row.matches++; seen.add(name) }
        }
      }
    }
  }
  return c
}

export function careerHtml(career) {
  const rows = Object.values(career?.players || {})
  if (!rows.length) {
    return '<div class="career-wrap"><div class="career-head"><span>CAREER LEADERS</span><small>0 Players</small></div><p class="cab-empty">Complete a match to start tracking player career runs and wickets.</p></div>'
  }
  const topBat = [...rows].filter((r) => r.runs > 0).sort((a, b) => b.runs - a.runs).slice(0, 5)
  const topBowl = [...rows].filter((r) => r.wickets > 0).sort((a, b) => b.wickets - a.wickets || a.conceded - b.conceded).slice(0, 5)
  const table = (title, list, valFn) =>
    '<div class="career-col"><h4>' + title + '</h4>' +
    (list.length
      ? list.map((r, i) => '<div class="career-row"><span class="cr-rank">' + (i + 1) + '</span><span class="cr-name">' + r.name + ' <small>' + (r.team || '') + '</small></span><strong>' + valFn(r) + '</strong></div>').join('')
      : '<p class="cab-empty">No data yet.</p>') +
    '</div>'
  return (
    '<div class="career-wrap">' +
    '<div class="career-head"><span>CAREER LEADERS</span><small>' + rows.length + ' Tracked</small></div>' +
    '<div class="career-grid">' +
    table('Top Runs', topBat, (r) => r.runs + ' <small>HS ' + r.hs + '</small>') +
    table('Top Wickets', topBowl, (r) => r.wickets + ' <small>' + r.conceded + 'r</small>') +
    '</div></div>'
  )
}
