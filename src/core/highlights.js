// Full Match Highlights Reel recorder & broadcast timeline formatter.

export function newHighlights() {
  return []
}

export function shouldRecordHighlight(res, milestone = 0) {
  if (!res) return false
  return Boolean(milestone || res.out || (res.runs || 0) >= 4)
}

export function recordHighlight(list, entry) {
  if (!Array.isArray(list) || !entry || !shouldRecordHighlight(entry.res, entry.milestone)) return list
  const r = entry.res
  const badge = entry.milestone >= 100
    ? '100'
    : entry.milestone >= 50
      ? '50'
      : r.out
        ? 'W'
        : r.runs >= 6
          ? '6'
          : '4'
  const label = entry.milestone >= 100
    ? 'CENTURY'
    : entry.milestone >= 50
      ? 'FIFTY'
      : r.out
        ? r.out.toUpperCase()
        : r.runs >= 6
          ? 'SIX'
          : 'FOUR'
  list.push({
    badge,
    label,
    over: entry.over || '0.0',
    score: entry.score || '0/0',
    batter: entry.batter || '',
    bowler: entry.bowler || '',
    headline: entry.headline || label + '!',
    line: entry.line || '',
    angle: r.angle ?? 0,
    runs: r.runs || 0,
    out: r.out || '',
    mirror: r.mirror ?? -1,
    distance: r.distance || 0,
    exitSpeed: r.exitSpeed || 0,
    delivery: entry.delivery || null,
    shot: entry.shot || null,
  })
  if (list.length > 48) list.shift()
  return list
}

export function highlightsHudHtml(list, idx, miniWheelHtml = '') {
  if (!list || !list.length) return ''
  const i = Math.max(0, Math.min(list.length - 1, idx))
  const m = list[i]
  const pills = list.map((it, k) => {
    const cls = it.badge === 'W' ? 'w' : it.badge === '6' || it.badge === '100' || it.badge === '50' ? 'six' : 'four'
    return '<button type="button" class="hl-pill ' + cls + (k === i ? ' cur' : '') + '" data-hl-idx="' + k + '">' + it.over + ' ' + it.badge + '</button>'
  }).join('')
  return (
    '<div class="hl-top"><span class="hl-kicker">MATCH HIGHLIGHTS &nbsp;·&nbsp; ' + (i + 1) + ' / ' + list.length + '</span><span class="hl-score">' + m.score + ' (' + m.over + ' ov)</span></div>' +
    '<div class="hl-main">' + (miniWheelHtml || '') +
    '<div class="hl-text"><strong>' + m.headline + '</strong><small>' + m.line + '</small>' +
    '<small class="hl-meta">' + m.batter + (m.bowler ? ' vs ' + m.bowler : '') + (m.distance && m.runs >= 4 ? ' · ' + m.distance + ' m' : '') + (m.exitSpeed ? ' · ' + m.exitSpeed + ' km/h' : '') + '</small></div></div>' +
    '<div class="hl-pills">' + pills + '</div>' +
    '<div class="hl-actions"><button type="button" id="hlPrev" class="secondary"' + (i === 0 ? ' disabled' : '') + '>Prev</button><button type="button" id="hlNext" class="primary">' + (i < list.length - 1 ? 'Next Moment →' : 'Finish') + '</button><button type="button" id="hlClose" class="secondary">Close</button></div>'
  )
}
