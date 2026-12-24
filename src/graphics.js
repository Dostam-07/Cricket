export const profiles = {
  Eco: { ratio: 0.9, pixels: 960 * 600, shadows: 0, inset: false },
  Balanced: { ratio: 1.25, pixels: 1600 * 1000, shadows: 1024, inset: true },
  Cinematic: { ratio: 1.75, pixels: 2560 * 1600, shadows: 2048, inset: true },
}
export const graphicsModes = ['Auto', ...Object.keys(profiles)]

export function supportsWebGL2() {
  try {
    const c = document.createElement('canvas')
    return !!(window.WebGL2RenderingContext && c.getContext('webgl2'))
  } catch {
    return false
  }
}

export function renderRatio(profile, width, height, dpr) {
  return Math.min(dpr, profile.ratio, Math.sqrt(profile.pixels / Math.max(1, width * height)))
}

// Keep Auto conservative. Sustained slow frames latch Eco for this session.
// Switch only between deliveries to avoid a shader rebuild during a stroke.
export function graphicsPolicy(device) {
  let auto = device.hardwareConcurrency <= 4 || device.deviceMemory <= 4 ? 'Eco' : 'Balanced'
  const recent = new Uint8Array(75)
  let samples = 0, slow = 0
  return {
    effective: (mode) => mode === 'Auto' ? auto : mode,
    sample(ms) {
      if (auto === 'Eco' || ms < 1 || ms > 250) return
      const index = samples++ % recent.length
      slow -= recent[index]
      recent[index] = ms > 34 ? 1 : 0
      slow += recent[index]
      if (samples >= recent.length && slow >= 40) auto = 'Eco'
    },
  }
}
