// Deterministic random source for the core simulation.
//
// By default coreRandom() delegates to Math.random, so tests that stub Math.random
// keep working. Call setCoreSeed(n) for a reproducible mulberry32 stream: the same
// seed plus the same input log produces the same ball-by-ball result.
let state = 0
let seeded = false

export function setCoreSeed(n) {
  if (n === null || n === undefined) {
    seeded = false
    state = 0
    return
  }
  seeded = true
  state = (Number(n) >>> 0) || 1
}

export const isCoreSeeded = () => seeded

export function coreRandom() {
  if (!seeded) return Math.random()
  state = (state + 0x6d2b79f5) >>> 0
  let t = state
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
