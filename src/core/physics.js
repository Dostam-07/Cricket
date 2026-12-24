// SI units. +z points from the bowler to the striker. Times here are
// simulation seconds, independent of batting assists and replay speed.
export const gravity = 9.81
export const ballRadius = 0.036
export const floorY = 0.04
export const wicketZ = 10.06
export const halfWidth = 0.1143
export const stumpRadius = 0.018
export const stumpSpacing = halfWidth - stumpRadius
export const keeperZ = 13.65
// The blade extends 0.739 m from the grip. Use the toe for a yorker and
// rotate towards horizontal for a high ball so the hands stay below head height.
export function strikePose(x, y, z) {
  const length = Math.max(0.49, 0.742 - y)
  const dy = Math.max(-0.975, Math.min(0.975, (y - 1.58) / length))
  const dz = -Math.sqrt(1 - dy*dy)
  return { grip:[x,y-dy*length,z-dz*length], direction:[0,dy,dz], length }
}
export const inLine = x => Math.abs(x) <= halfWidth + ballRadius
export function hitsWicket([x,y]) {
  // Three round posts and the continuous pair of bails across their tops.
  const dx = Math.abs(x) - halfWidth
  return dx <= ballRadius && Math.hypot(Math.max(0,dx), Math.max(0,y-0.75)) <= ballRadius
}

// Height from the centre of the ball. Resolve each impact at its true time
// and dissipate the vertical component rather than clamping a parabola flat.
export function bounceHeight(y, vy, t, restitution = 0.34) {
  const v = Math.sqrt(vy * vy + 2 * gravity * Math.max(0, y - floorY))
  const landing = (vy + v) / gravity
  if (t < landing) return Math.max(floorY, y + (vy - gravity * t / 2) * t)
  t -= landing
  for (let up = v * restitution; up > 0.32; up *= restitution) {
    const hop = 2 * up / gravity
    if (t < hop) return floorY + t * (up - gravity * t / 2)
    t -= hop
  }
  return floorY
}

// Positive ray/circle intersection, including an off-centre launch.
export function toRope(x, z, dx, dz, radius) {
  const along = x * dx + z * dz
  return Math.sqrt(Math.max(0, along * along + radius * radius - x*x - z*z)) - along
}

// A fielder has to accelerate before reaching sprint speed.
export function sprintDistance(t, speed) {
  const ramp = 0.58
  if (t <= 0) return 0
  return t < ramp ? speed * t * t / (2 * ramp) : speed * (t - ramp/2)
}

// A throw is launched from the hand after the gather, then falls under
// gravity. Re-aiming is permitted only before release, including on byes.
export function planThrow(result, end, now = 0) {
  if (!result.throwing || now >= result.releaseTime || result.out) return false
  const [x,y,z] = result.position(result.pickup)
  const targetZ = end === 'bowler' ? -wicketZ : wicketZ
  const distance = Math.hypot(x, targetZ - z)
  const speed = Math.min(33, Math.max(26, 25 + distance * 0.14))
  const flight = Math.max(0.12, distance / speed)
  const arrival = result.releaseTime + flight
  const vy = (0.8 - 1.42) / flight + gravity * flight / 2
  const bearing = Math.atan2(-x, targetZ - z) + result.deflection
  const dx = Math.sin(bearing), dz = Math.cos(bearing)
  const extra = result.overthrowBoundary ? toRope(0, targetZ, dx, dz, result.radius) : result.extraDistance
  const roll = Math.min(24, speed * 0.82)
  const decel = result.overthrowBoundary ? 2.4 : roll * roll / (2 * Math.max(1, extra))
  const extraTime = result.overthrow ? 2 * extra / (roll + Math.sqrt(Math.max(0, roll*roll - 2*decel*extra))) : 0
  result.throwEnd = end
  result.targetZ = targetZ
  result.overthrowStart = arrival
  result.duration = arrival + extraTime + (result.overthrow && !result.overthrowBoundary ? 0.45 : 0)
  result.endTime = result.duration + (result.overthrowBoundary ? 0.6 : 0)
  const incoming = result.incoming
  const pickup = result.pickup, release = result.releaseTime
  result.position = t => {
    if (t <= pickup) return incoming(t)
    if (t < release) return [x, y + (1.42 - y) * (t - pickup) / (release - pickup), z]
    const u = Math.min(flight, t - release)
    if (t <= arrival || !result.overthrow) {
      return [x*(1-u/flight), 1.42 + u*(vy - gravity*u/2), z + (targetZ-z)*u/flight]
    }
    const ot = t - arrival
    const elapsed = Math.min(ot, roll / decel)
    const d = elapsed * (roll - decel * elapsed / 2)
    return [dx*d, bounceHeight(0.8, vy-gravity*flight, ot), targetZ + dz*d]
  }
  return true
}
