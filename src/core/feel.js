import { clamp } from './cricket.js'

export const strides = [0.27, 0.59, 0.91]
export const releaseAt = 1.27
export function stridePhase(clock) {
  return (clock - strides[0]) * Math.PI / (strides[1] - strides[0])
}
export function strideTap(taps, clock) {
  const i = strides.findIndex(beat => Math.abs(clock - beat) <= 0.15)
  if (i < 0 || taps[i] != null) return false
  taps[i] = clamp(1 - Math.abs(clock - strides[i]) / 0.15)
  return true
}

// The contact key is fixed. Retiming starts before the timing cue so even
// a late input has a continuous downswing instead of snapping from rest.
export function strokePhase(progress, post, shot, hit) {
  const windup = clamp(progress / 0.72)
  if (hit && shot) {
    const finish = clamp(post / (shot.type === 1 ? 0.52 : 0.4))
    return { clock: 0.67 + 0.33 * finish, swing: 0.5 + 0.5 * finish }
  }
  if (!shot && !hit) {
    return { clock: 0.46 * windup + 0.1 * clamp((progress - 0.72) / 0.2), swing: 0 }
  }
  if (!shot) return { clock: 0.56 * (1 - clamp(post / 0.38)), swing: 0 }
  const start = clamp(shot.t, 0.72, 0.92)
  const f = clamp((progress - start) / (1 - start))
  const lift = 0.46 * windup + 0.1 * clamp((Math.min(start,progress) - 0.72) / 0.2)
  return { clock: lift + (0.67 - lift) * f, swing: f * 0.5 }
}

export function releaseModel(taps, offset) {
  const rhythm = taps.reduce((sum, hit) => sum + hit, 0) / strides.length
  // Untapped deliveries keep the classic release-only meter.
  const scale = taps.length ? 1.25 - 0.75 * rhythm : 1
  return { rhythm, scale, error: clamp(offset * 2.25 * scale, -1, 1) }
}

export function impactHold(result) {
  if (result.miss || result.edged || result.topEdge || result.quality <= 0.62) return 0
  return result.quality > 0.84 ? 0.056 : 0.042
}

export function crowdBed(score, balls, limit, target, wickets) {
  const left = Math.max(1, limit - balls)
  const chase = target ? clamp(1 - Math.abs((target - score) / left - 1.65) / 2) : 0
  return 0.038 + (left <= 12 ? 0.018 + 0.029 * chase : 0.008 * chase) + 0.015 * clamp((wickets - 6) / 3)
}
