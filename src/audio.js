let ctx,
  bus,
  crowd,
  crowdFilter,
  noise,
  bed = 0.042,
  venueBedScale = 1,
  enabled = true

export const muted = () => !enabled
export function toggle() {
  enabled = !enabled
  if (bus) bus.gain.value = enabled ? 0.5 : 0
}
export function unlock() {
  if (!window.AudioContext) return
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume()
    return
  }
  ctx = new AudioContext()
  bus = ctx.createGain()
  bus.gain.value = enabled ? 0.5 : 0
  bus.connect(ctx.destination)
  noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
  let data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const src = ctx.createBufferSource()
  src.buffer = noise
  src.loop = true
  const f = ctx.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.value = 690
  f.Q.value = 0.65
  crowdFilter = f
  crowd = ctx.createGain()
  crowd.gain.value = 0
  src.connect(f).connect(crowd).connect(bus)
  src.start()
}

export function setCrowdBed(level) {
  bed = Math.min(0.18, level * venueBedScale)
  ambience(bed)
}

// Per-stadium & weather ambience tuning (heritage polite hum vs cauldron roar).
export function setSoundscape(venueId = 'lords', weatherId = 'clear') {
  const heritage = venueId === 'lords' || venueId === 'newlands' || venueId === 'scg'
  const cauldron = venueId === 'ahmedabad' || venueId === 'eden' || venueId === 'wankhede' || venueId === 'chinnaswamy'
  const breezy = weatherId === 'breezy' || weatherId === 'overcast'
  venueBedScale = cauldron ? 1.28 : heritage ? 0.78 : 1
  if (!ctx || !crowdFilter) return
  const freq = breezy ? 540 : heritage ? 820 : cauldron ? 610 : 690
  const q = breezy ? 0.48 : heritage ? 0.92 : cauldron ? 0.52 : 0.65
  crowdFilter.frequency.setTargetAtTime(freq, ctx.currentTime, 0.35)
  crowdFilter.Q.setTargetAtTime(q, ctx.currentTime, 0.35)
}

// Reuse the existing audio layers. Thin edges have no willow body, thick
// edges mix the two buses, and a missed swing keeps only the air layer.
export function contactMix(result, played) {
  if (result.noBall) fx('noball')
  if (result.contact === 'pad' || result.out === 'Lbw') return fx('pad')
  if (result.miss) {
    if (played) fx('dive', 0.38)
    return
  }
  if (result.contact === 'edge') return fx('edge')
  if (result.contact === 'thick') {
    fx('bat', 0.52)
    fx('edge', 0.65)
    return
  }
  fx('bat', result.quality * 1.15)
}

export function ambience(amount) {
  if (!ctx) return
  crowd.gain.cancelScheduledValues(ctx.currentTime)
  const gain = amount > 0.12 ? Math.min(0.92, amount * (0.85 + 4 * bed)) : amount
  crowd.gain.setTargetAtTime(gain, ctx.currentTime, 0.1)
  if (amount > 0.12) crowd.gain.setTargetAtTime(bed, ctx.currentTime + 0.65, 0.9)
}

function tone(hz, end, duration, vol, wait = 0, type = 'sine') {
  if (!ctx) return
  const s = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime + wait
  s.type = type
  s.frequency.setValueAtTime(hz, t)
  s.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + duration)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  s.connect(g).connect(bus)
  s.start(t)
  s.stop(t + duration)
}

function burst(freq, q, duration, vol, wait = 0) {
  if (!ctx || !noise) return
  const src = ctx.createBufferSource()
  src.buffer = noise
  const f = ctx.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.value = freq
  f.Q.value = q
  const g = ctx.createGain(),
    t = ctx.currentTime + wait
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  src.connect(f).connect(g).connect(bus)
  src.start(t, Math.random() * 1.5, duration)
}

export function fx(name, intensity = 1) {
  if (!ctx) return
  if (name === 'bat') {
    const q = Math.min(1.25, Math.max(0.5, intensity))
    // Crisp layered leather-on-willow crack
    tone(720 * q, 140, 0.1, 0.85 * q)
    tone(1480 * q, 410, 0.055, 0.52 * q)
    tone(155, 78, 0.22, 0.72)
    burst(2100, 1.8, 0.045, 0.35 * q)
    ambience(0.18 + 0.12 * q)
  }
  if (name === 'edge') {
    tone(2200, 1100, 0.045, 0.38 * intensity)
    burst(3600, 3.0, 0.03, 0.32 * intensity)
    ambience(0.28)
  }
  if (name === 'bounce') {
    tone(140, 50, 0.095, 0.48)
    burst(420, 1.4, 0.04, 0.16)
  }
  if (name === 'pad') {
    tone(110, 48, 0.12, 0.62)
    burst(300, 1.2, 0.05, 0.2)
  }
  if (name === 'dive') {
    burst(880, 0.9, 0.22, 0.24 * intensity)
  }
  if (name === 'four') {
    ;[440, 554, 659].forEach((n, i) => tone(n, n * 1.01, 0.26, 0.18, i * 0.04))
    ambience(0.56)
  }
  if (name === 'six') {
    ;[523, 659, 784, 1047].forEach((n, i) => tone(n, n, 0.38, 0.24, i * 0.065))
    ambience(0.84)
  }
  if (name === 'wide') {
    tone(280, 190, 0.16, 0.22)
    ambience(0.1)
  }
  if (name === 'noball') {
    tone(660, 440, 0.12, 0.3)
    tone(440, 660, 0.14, 0.28, 0.1)
    ambience(0.22)
  }
  if (name === 'caught') {
    tone(900, 420, 0.14, 0.34)
    burst(1600, 1.4, 0.06, 0.26)
    ambience(0.58)
  }
  if (name === 'bowled') {
    // Timber rattling chaos!
    tone(1520, 640, 0.09, 0.45)
    fx('bails')
    tone(160, 58, 0.28, 0.58, 0.02)
    burst(2400, 1.6, 0.12, 0.3, 0.01)
    ambience(0.62)
  }
  if (name === 'bails') {
    tone(1180, 380, 0.14, 0.34 * intensity, 0.045)
    tone(920, 310, 0.11, 0.28 * intensity, 0.095)
  }
  if (name === 'runout') {
    fx('bails', 0.64)
    for (let i = 0; i < 3; i++) tone(800 - 120 * i, 310, 0.1, 0.32, 0.06 * i)
    ambience(0.46)
  }
  if (name === 'stumped') {
    fx('bails', 0.58)
    tone(1280, 520, 0.08, 0.36)
    tone(700, 260, 0.12, 0.3, 0.065)
    ambience(0.48)
  }
  if (name === 'milestone') {
    ;[523, 659, 784, 1047].forEach((n, i) => tone(n, n, 0.52, 0.24, i * 0.09))
    ambience(0.68)
  }
  if (name === 'out') {
    for (let i = 0; i < 4; i++) tone(1600 - 190 * i, 611, 0.12, 0.44, 0.055 * i)
    ambience(0.52)
  }
  if (name === 'ui') tone(480, 740, 0.075, 0.16)
  if (name === 'win') {
    ;[392, 494, 587, 784, 1047].forEach((n, i) => tone(n, n, 0.52, 0.26, i * 0.11))
    ambience(0.68)
  }
}
