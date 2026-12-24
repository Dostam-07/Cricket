// Time is measured in simulated seconds since contact. Keep a log for the replay.
export function newRun() {
  return { banked: 0, fraction: 0, active: false, queued: false, returning: false, diving: false, diveUsed: false, diveTimer: 0, log: [[0, 0]] }
}
export function diveRun(r) {
  if (!r || r.finished || !r.active || r.diveUsed) return false
  const nearCrease = r.returning ? r.fraction <= 0.38 : r.fraction >= 0.62
  if (!nearCrease) return false
  r.diving = true
  r.diveUsed = true
  r.diveTimer = 0.48
  return true
}
export function callRun(r, cancel = false) {
  if (r.finished) return
  if (cancel) {
    if (r.queued) r.queued = false
    else if (r.active) r.returning = true
  } else if (r.active) {
    if (r.returning) r.returning = false
    else if (r.banked < 2) r.queued = true
  } else if (r.banked < 3) r.active = true
}
export function advance(r, t, dt) {
  if (r.finished || dt <= 0) return
  let left = dt
  while (r.active && left > 0) {
    if (r.diving) {
      r.diveTimer = Math.max(0, r.diveTimer - left)
      if (r.diveTimer <= 0) r.diving = false
    }
    const baseDur = r.banked === 0 ? 2.72 : 2.91
    const duration = r.diving ? baseDur / 1.24 : baseDur
    const remaining = (r.returning ? r.fraction : 1-r.fraction) * duration
    if (left + 1e-9 < remaining) {
      r.fraction += (left / duration) * (r.returning ? -1 : 1)
      break
    }
    left -= remaining
    if (!r.returning) r.banked++
    r.fraction = 0
    r.diving = false
    r.diveUsed = false
    r.diveTimer = 0
    r.active = r.queued
    r.returning = false
    r.queued = false
    if (left > 1e-9 && t-left > r.log.at(-1)[0]) r.log.push([t-left, r.banked])
  }
  r.log.push([t, r.banked + r.fraction])
}
export function runnerAt(r, t) {
  const last = r.log.at(-1)
  if (t >= last[0]) return last[1]
  let lo = 0, hi = r.log.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >>> 1
    if (r.log[mid][0] > t) hi = mid
    else lo = mid
  }
  const [start, from] = r.log[lo], [end, to] = r.log[hi]
  return from + (to - from) * Math.max(0, t - start) / (end - start)
}
export function settle(r, res, needed = Infinity, throwEnd = 'keeper') {
  if (r.finished) return
  // Judge the crossing before clearing input. Keep the last position in the
  // log for replays, including a runner caught between the creases.
  const { active, returning } = r
  r.finished = true
  r.active = r.queued = r.returning = false
  if (res.out) return
  if (res.byes) {
    if (res.runs >= 4) return
    res.runs = Math.min(r.banked, needed)
    return
  }
  if (res.overthrow && res.overthrowBoundary) {
    // Count the completed runs plus a crossing at release, not any running
    // that happened while the wild throw was travelling to the boundary.
    const crossed = Math.floor(runnerAt(r, res.releaseTime) + 0.5)
    res.runs = Math.min(4 + crossed, 7)
    return
  }
  if (res.overthrow) {
    res.runs = Math.min(r.banked, needed)
    return
  }
  if (res.miss || res.runs >= 4) return
  res.runs = Math.min(r.banked, needed)
  if (r.banked >= needed || !active) return
  // The grounded bat (extended further by a manual dive!) reaches the crease before the runner's centre.
  const hiSafe = r.diving ? 0.905 : 0.969
  const loSafe = r.diving ? 0.095 : 0.033
  if (r.fraction > hiSafe || r.fraction < loSafe) {
    if (r.fraction > hiSafe) res.runs = Math.min(needed, r.banked + 1)
    if (res.throwing && (r.fraction > hiSafe || (returning && r.fraction > 0))) res.closeReturn = true
    return
  }
  res.out = 'Run out'
  // Target end defaults to the keeper; choosing 'bowler' targets the opposite stumps.
  res.partnerOut = throwEnd === 'bowler'
    ? Boolean((r.banked % 2 === 0) === returning)
    : Boolean((r.banked % 2 === 0) !== returning)
}
