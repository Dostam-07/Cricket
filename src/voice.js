// Match-aware spoken commentary engine using the browser Web Speech API.
// Zero external dependencies or downloads; works offline in Chrome, Edge and Safari.

let enabled = true
let chosenVoice = null
let initialized = false
let onState = null

const pickVoice = () => {
  if (typeof window === 'undefined' || !window.speechSynthesis) return null
  const voices = window.speechSynthesis.getVoices() || []
  if (!voices.length) return null
  const english = voices.filter((v) => /^en(-|_)/i.test(v.lang))
  const pool = english.length ? english : voices
  // Prefer rich broadcast-sounding English voices (British / Australian / Indian / Natural)
  const score = (v) => {
    const n = (v.name + ' ' + v.lang).toLowerCase()
    let s = 0
    if (/natural|neural|enhanced|premium/.test(n)) s += 50
    if (/google/.test(n)) s += 30
    if (/microsoft/.test(n)) s += 20
    if (/en-gb|en_gb/.test(n)) s += 16
    if (/en-au|en_au/.test(n)) s += 15
    if (/en-in|en_in/.test(n)) s += 14
    if (/en-us|en_us/.test(n)) s += 10
    if (/male|daniel|george|james|ryan|oliver|william|rishi|david|guy|mark/.test(n)) s += 8
    return s
  }
  return pool.slice().sort((a, b) => score(b) - score(a))[0] || null
}

export function initVoice(callback = null) {
  onState = callback
  if (typeof window === 'undefined' || !window.speechSynthesis || initialized) return
  initialized = true
  chosenVoice = pickVoice()
  if (typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', () => {
      chosenVoice = pickVoice()
    })
  }
}

export const voiceSupported = () =>
  typeof window !== 'undefined' && typeof window.speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined'

export const voiceEnabled = () => enabled

export function setVoiceEnabled(flag) {
  enabled = !!flag
  if (!enabled) stopSpeech()
}

export function toggleVoice() {
  setVoiceEnabled(!enabled)
  return enabled
}

export function stopSpeech() {
  if (!voiceSupported()) return
  try {
    window.speechSynthesis.cancel()
  } catch {}
  onState?.(false)
}

// Short authoritative umpire calls ("Howzat!", "Wide!", "No ball!", "Six!", "Out!")
export function umpireCall(phrase) {
  if (!enabled || !voiceSupported() || !phrase) return
  try {
    const u = new SpeechSynthesisUtterance(phrase)
    if (chosenVoice) u.voice = chosenVoice
    u.rate = 1.08
    u.pitch = 1.08
    u.volume = 0.92
    window.speechSynthesis.speak(u)
  } catch {}
}

const cleanForSpeech = (text) =>
  String(text || '')
    .replace(/[·•–—]/g, ', ')
    .replace(/\s+/g, ' ')
    .replace(/\bOV\b/g, 'overs')
    .replace(/\bLBW\b/gi, 'L B W')
    .replace(/\b(\d+)\/(\d+)\b/g, '$1 for $2')
    .trim()

// mood: 'calm' | 'build' | 'boundary' | 'six' | 'wicket' | 'milestone' | 'result'
export function speak(text, { mood = 'calm', force = false, muted = false } = {}) {
  if (!enabled || muted || !voiceSupported()) return false
  const line = cleanForSpeech(text)
  if (!line) return false
  try {
    initVoice(onState)
    if (!chosenVoice) chosenVoice = pickVoice()
    const synth = window.speechSynthesis
    if (force) {
      synth.cancel()
    } else if (synth.speaking && mood !== 'wicket' && mood !== 'six' && mood !== 'milestone' && mood !== 'result') {
      return false
    } else if (synth.speaking) {
      synth.cancel()
    }
    const u = new SpeechSynthesisUtterance(line)
    if (chosenVoice) u.voice = chosenVoice
    u.lang = chosenVoice?.lang || 'en-GB'
    const tuning = {
      calm: { rate: 1.02, pitch: 0.98, vol: 0.9 },
      build: { rate: 1.06, pitch: 1.02, vol: 0.92 },
      boundary: { rate: 1.12, pitch: 1.08, vol: 1.0 },
      six: { rate: 1.15, pitch: 1.14, vol: 1.0 },
      wicket: { rate: 1.12, pitch: 1.11, vol: 1.0 },
      milestone: { rate: 1.1, pitch: 1.12, vol: 1.0 },
      result: { rate: 1.03, pitch: 1.05, vol: 1.0 },
    }[mood] || { rate: 1.04, pitch: 1.0, vol: 0.95 }
    u.rate = tuning.rate
    u.pitch = tuning.pitch
    u.volume = tuning.vol
    u.onstart = () => onState?.(true)
    u.onend = () => onState?.(false)
    u.onerror = () => onState?.(false)
    synth.speak(u)
    return true
  } catch {
    return false
  }
}
