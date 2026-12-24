// Time is measured in simulated seconds since contact. Keep a log for the replay.
export function newRun() {
  return { banked: 0, fraction: 0, active: false, queued: false, returning: false, log: [[0, 0]] }
}
export function callRun(r, cancel = false) {
  if (cancel) {
    if (r.queued) r.queued = false
    else if (r.active) r.returning = true
  } else if (r.active) {
    if (r.returning) r.returning = false
    else if (r.banked < 2) r.queued = true
  } else if (r.banked < 3) r.active = true
}
export function advance(r, t, dt) {
  if (r.active) {
    const duration = r.banked === 0 ? 2.72 : 2.91
    r.fraction += (dt / duration) * (r.returning ? -1 : 1)
    if (r.fraction >= 1 || r.fraction <= 0) {
      if (!r.returning) r.banked++
      r.fraction = 0
      r.active = r.queued
      r.returning = false
      r.queued = false
    }
  }
  r.log.push([t, r.banked + r.fraction])
}
export function runnerAt(r, t) {
  const i = r.log.findIndex(([time]) => time >= t)
  return r.log[i < 0 ? r.log.length - 1 : i][1]
}
export function settle(r, res, needed = Infinity, throwEnd = 'keeper') {
  if (res.out) return
  if (res.byes) {
    if (res.runs >= 4) return
    res.runs = Math.min(r.banked, needed)
    return
  }
  if (res.overthrow && res.overthrowBoundary) {
    res.runs = Math.min(4 + r.banked, needed, 7)
    return
  }
  if (res.miss || res.runs >= 4) return
  res.runs = Math.min(r.banked, needed)
  if (r.banked >= needed || !r.active || r.fraction < 0.033 || r.fraction > 0.969) return
  res.out = 'Run out'
  // Target end defaults to the keeper; choosing 'bowler' targets the opposite stumps.
  res.partnerOut = throwEnd === 'bowler'
    ? Boolean((r.banked % 2 === 0) === r.returning)
    : Boolean((r.banked % 2 === 0) !== r.returning)
}
