// Original synthesized Web Audio SFX for Powerplay HD delivery stage.
// Drop-in replacement target for Phase 5 licensed/self-recorded audio buffers.
let ctx = null
let bus = null
let noise = null
let muted = true

export const isMuted = () => muted

export function unlockAudio() {
  if (typeof window === 'undefined' || !window.AudioContext) return
  if (!ctx) {
    ctx = new window.AudioContext()
    bus = ctx.createGain()
    bus.gain.value = muted ? 0 : 0.45
    bus.connect(ctx.destination)
    noise = ctx.createBuffer(1, ctx.sampleRate * 1.2, ctx.sampleRate)
    const d = noise.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  } else if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {})
  }
}

export function setMuted(m) {
  muted = !!m
  if (!muted) unlockAudio()
  if (bus && ctx) bus.gain.setTargetAtTime(muted ? 0 : 0.45, ctx.currentTime, 0.04)
}

function tone(hz, end, dur, vol, delay = 0) {
  if (!ctx || muted) return
  const o = ctx.createOscillator()
  const g = ctx.createGain()
  const t = ctx.currentTime + delay
  o.frequency.setValueAtTime(hz, t)
  o.frequency.exponentialRampToValueAtTime(Math.max(24, end), t + dur)
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(bus)
  o.start(t)
  o.stop(t + dur)
}

function burst(freq, q, dur, vol) {
  if (!ctx || !noise || muted) return
  const s = ctx.createBufferSource()
  s.buffer = noise
  const f = ctx.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.value = freq
  f.Q.value = q
  const g = ctx.createGain()
  const t = ctx.currentTime
  g.gain.setValueAtTime(vol, t)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  s.connect(f).connect(g).connect(bus)
  s.start(t, Math.random() * 0.4, dur)
}

export function playCue(name) {
  if (muted || !ctx) return
  if (name === 'release') burst(980, 1.4, 0.07, 0.22)
  if (name === 'bounce') { tone(135, 54, 0.08, 0.32); burst(420, 1.5, 0.04, 0.14) }
  if (name === 'bat') {
    tone(760, 150, 0.09, 0.65)
    tone(1520, 420, 0.05, 0.42)
    tone(160, 80, 0.18, 0.5)
    burst(2150, 1.8, 0.04, 0.28)
    burst(680, 0.6, 0.85, 0.18) // crowd cheer swell
  }
}
