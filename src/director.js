import { Quaternion, Vector3 } from 'three'
import { clamp } from './core/cricket.js'
import { sprintDistance } from './core/physics.js'

// Projection is a broadcast graphic, independent of the recorded rebound.
export const reviewProgress = post => clamp((post - 0.16) / 0.28)

// An intercept ends the chase, including the supporting fielders. Their
// capped approach distance is a position, not a persistent running flag.
export function chaseMotion(post, pickup, distance, primary) {
  const start = primary ? Math.min(0.26, pickup * 0.32) : 0.32
  const span = primary ? Math.max(0.001, pickup - start) : Math.max(1, distance) / 5.5
  const max = primary ? 1 : 0.26
  const elapsed = Math.min(post, pickup) - start
  const step = primary
    ? clamp(sprintDistance(elapsed,1) / sprintDistance(span,1))
    : clamp(elapsed / span, 0, max)
  return { step, running: post < pickup && distance > 0.3 && step > 0 && step < max }
}

// A phase-local playhead lets slow motion, a skipped run-up and a reflex
// catch use different playback rates without advancing match state.
export class DeliveryTape {
  constructor(nodes, capacity = 900) {
    this.nodes = nodes
    this.capacity = capacity
    this.frames = { run: [], flight: [], hit: [] }
    this.q = new Quaternion()
    this.v = new Vector3()
  }
  capture(phase, t) {
    const frames = this.frames[phase]
    if (!frames || t <= (frames.at(-1)?.t ?? -1)) return
    // Bound very long chases and very high-refresh displays. Retain both ends.
    if (frames.length >= this.capacity) {
      const keep = frames.filter((_, i) => i % 2 === 0 || i === frames.length - 1)
      frames.splice(0, frames.length, ...keep)
    }
    const data = new Float32Array(this.nodes.length * 10)
    let k = 0
    for (const node of this.nodes) {
      node.position.toArray(data, k)
      node.quaternion.toArray(data, k + 3)
      node.scale.toArray(data, k + 7)
      k += 10
    }
    frames.push({ t, data })
  }
  play(phase, t) {
    const frames = this.frames[phase]
    if (!frames?.length) return false
    let low = 0, high = frames.length - 1
    while (low < high) {
      const mid = (low + high) >>> 1
      if (frames[mid].t < t) low = mid + 1
      else high = mid
    }
    const a = frames[Math.max(0, low - 1)], b = frames[low]
    const f = a === b ? 0 : clamp((t - a.t) / (b.t - a.t))
    let k = 0
    for (const node of this.nodes) {
      node.position.fromArray(a.data, k).lerp(this.v.fromArray(b.data, k), f)
      node.quaternion.fromArray(a.data, k + 3).slerp(this.q.fromArray(b.data, k + 3), f)
      node.scale.fromArray(a.data, k + 7).lerp(this.v.fromArray(b.data, k + 7), f)
      k += 10
    }
    return true
  }
}

export function shotFor(g, ball) {
  if (g.reviewing) return g.reviewing === 'Lbw' ? 'tracking' : g.reviewing === 'Caught' ? 'edge' : 'crease'
  if (g.replay && (g.res?.out === 'Lbw' || g.res?.contact === 'pad') && g.phase !== 'run') return 'tracking'
  if (!g.batting && !g.replay && g.phase === 'hit' && g.res?.out === 'Caught' && g.catchQte === 'open') {
    return 'catch'
  }
  if (g.camFollow !== false && g.phase === 'hit' && (!g.res.miss || g.res.byes)) {
    if (g.post > Math.min(0.18, g.res.pickup * 0.25)) {
      if (Math.hypot(ball.x, ball.z) > 56) return 'rope'
      if (g.res.fielder >= 0 && g.post >= g.res.pickup - 0.85 && g.post < g.res.pickup + 0.32) return 'chase'
      return 'follow'
    }
  }
  if (g.replay && g.phase !== 'run') return 'slow'
  if (g.phase === 'result') return 'result'
  return g.phase === 'run' ? 'runup' : 'batting'
}
