import { coreRandom } from './rng.js'
import { gravity, floorY, halfWidth, inLine, hitsWicket, wicketZ, keeperZ, bounceHeight, sprintDistance, toRope, planThrow } from './physics.js'
import { batterTrait, bowlerTrait } from './traits.js'

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))

// Stadium venues with distinct atmospheres, boundary sizes and surface tendencies.
export const venues = [
  { id: 'lords', name: "Lord's", fullName: "Lord's Cricket Ground", city: 'London', country: 'ENG', capacity: '31,100', defaultPitch: 'green', radius: 65, ringColor: '#123824', accentColor: '#e8c86a', crowdTint: 0xd0d4ce, roofStyle: 'open', lightStyle: 'minimal', signature: 'Media Centre pod & Victorian Pavilion' },
  { id: 'mcg', name: 'MCG', fullName: 'Melbourne Cricket Ground', city: 'Melbourne', country: 'AUS', capacity: '100,024', defaultPitch: 'normal', radius: 72, ringColor: '#0e284b', accentColor: '#56d8ff', crowdTint: 0xc2ccd8, roofStyle: 'colossal', lightStyle: 'gullwing', signature: '3-tier colossal bowl & 6 gull-wing towers' },
  { id: 'ahmedabad', name: 'Narendra Modi Stadium', fullName: 'Narendra Modi Stadium', city: 'Ahmedabad', country: 'IND', capacity: '132,000', defaultPitch: 'dry', radius: 68, ringColor: '#0c234d', accentColor: '#ff8a2b', crowdTint: 0xd8d0c4, roofStyle: 'petal', lightStyle: 'ring', signature: 'LED Ring-of-Fire roof & petal canopy' },
  { id: 'eden', name: 'Eden Gardens', fullName: 'Eden Gardens', city: 'Kolkata', country: 'IND', capacity: '68,000', defaultPitch: 'dusty', radius: 66, ringColor: '#241848', accentColor: '#f5b841', crowdTint: 0xd9c7ba, roofStyle: 'sweeping', lightStyle: 'lattice', signature: '4 lattice pylons & B.C. Roy Clubhouse' },
  { id: 'wankhede', name: 'Wankhede', fullName: 'Wankhede Stadium', city: 'Mumbai', country: 'IND', capacity: '33,108', defaultPitch: 'dry', radius: 63, ringColor: '#0d3166', accentColor: '#ffd14a', crowdTint: 0xcdd8e8, roofStyle: 'scalloped', lightStyle: 'coastal', signature: 'Scalloped sail roof & Garware Pavilion' },
  { id: 'scg', name: 'SCG', fullName: 'Sydney Cricket Ground', city: 'Sydney', country: 'AUS', capacity: '48,000', defaultPitch: 'normal', radius: 66, ringColor: '#12294a', accentColor: '#beff43', crowdTint: 0xbac6d8, roofStyle: 'mixed', lightStyle: 'curved', signature: 'Twin green heritage pavilions & curved canopy' },
  { id: 'newlands', name: 'Newlands', fullName: 'Newlands Cricket Ground', city: 'Cape Town', country: 'RSA', capacity: '25,000', defaultPitch: 'green', radius: 64, ringColor: '#0f3d29', accentColor: '#f2c94c', crowdTint: 0xc8d8c8, roofStyle: 'bank', lightStyle: 'compact', signature: 'Table Mountain backdrop & grass embankment' },
  { id: 'chinnaswamy', name: 'Chinnaswamy', fullName: 'M. Chinnaswamy Stadium', city: 'Bengaluru', country: 'IND', capacity: '40,000', defaultPitch: 'normal', radius: 61, ringColor: '#4a1019', accentColor: '#f7c948', crowdTint: 0xdcc4c4, roofStyle: 'arched', lightStyle: 'modern', signature: 'Arched solar truss ring & short 61m rope' },
]

// EA Cricket 07 style pitch conditions impacting bounce, seam, swing and spin.
export const pitchTypes = {
  normal: { label: 'Normal', bounce: 1.0, seam: 1.0, swing: 1.0, spin: 1.0, wearRate: 1.0, color: 0xcfb691, desc: 'True bounce, balanced contest.' },
  green: { label: 'Green', bounce: 1.08, seam: 1.55, swing: 1.38, spin: 0.72, wearRate: 0.85, color: 0xadb884, desc: 'Lively seam & swing for quicks.' },
  dry: { label: 'Dry', bounce: 0.94, seam: 0.78, swing: 0.85, spin: 1.32, wearRate: 1.35, color: 0xd6ba8b, desc: 'Breaks up fast, rewards spinners.' },
  dusty: { label: 'Dusty', bounce: 0.86, seam: 0.65, swing: 0.72, spin: 1.65, wearRate: 1.55, color: 0xcfa97e, desc: 'Sharp turn & variable low bounce.' },
  damp: { label: 'Damp', bounce: 0.82, seam: 1.35, swing: 1.48, spin: 0.95, wearRate: 1.15, color: 0xa49b7d, desc: 'Slow surface, ball grips & swings.' },
}
export const pitchNames = Object.keys(pitchTypes)

// Dynamic weather & wind conditions affecting swing, spin grip, outfield speed, and atmosphere.
export const weathers = {
  clear: { label: 'Clear', swing: 1.0, spin: 1.04, outfield: 1.02, fog: 0.0034, ambient: 1.04, desc: 'Bright skies, true bounce & crisp carry.' },
  overcast: { label: 'Overcast', swing: 1.32, spin: 0.96, outfield: 0.97, fog: 0.0052, ambient: 0.88, desc: 'Heavy cloud cover — ball swings sharply!' },
  breezy: { label: 'Breezy', swing: 1.18, spin: 1.0, outfield: 1.0, fog: 0.0038, ambient: 0.98, desc: 'Crosswind drifts aerial shots & swing.' },
  humid: { label: 'Humid', swing: 1.28, spin: 0.98, outfield: 0.98, fog: 0.0058, ambient: 0.92, desc: 'Thick air boosts late swing & reverse.' },
  dew: { label: 'Dew', swing: 1.06, spin: 0.84, outfield: 1.08, fog: 0.0046, ambient: 0.9, desc: 'Wet grass speeds outfield, harder for spin.' },
}
export const weatherNames = Object.keys(weathers)
const windDirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW']
const windArrows = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖']

export function rollWeather(venueId = 'lords', random = coreRandom) {
  const pool = venueId === 'lords' || venueId === 'newlands'
    ? ['overcast', 'breezy', 'clear', 'humid', 'overcast']
    : venueId === 'wankhede' || venueId === 'eden'
      ? ['humid', 'dew', 'clear', 'breezy', 'humid']
      : ['clear', 'breezy', 'clear', 'dew', 'overcast']
  const id = pool[Math.floor(random() * pool.length)] || 'clear'
  const speed = id === 'breezy' ? 18 + Math.floor(random() * 14) : 4 + Math.floor(random() * 13)
  const dirIdx = Math.floor(random() * 8)
  return { id, speed, dirIdx, angle: (dirIdx * Math.PI) / 4 }
}

export function windLabel(wind) {
  if (!wind) return '6 km/h →'
  const idx = clamp(Math.round(wind.dirIdx ?? 2), 0, 7)
  return `${wind.speed || 6} km/h ${windArrows[idx]} ${windDirs[idx]}`
}

// Classify where the ball pitches for HUD / commentary / cursor color.
export function lengthZone(z) {
  return z >= 5.7 ? 'full' : z >= 3.6 ? 'good' : 'short'
}

export function lengthName(z) {
  if (z >= 7.6) return 'Yorker'
  const zone = lengthZone(z)
  if (zone === 'full') return 'Full'
  if (zone === 'good') return 'Good length'
  if (z >= 1.9) return 'Short'
  return 'Bouncer'
}

// Field presets share one live array so radar, ball model and 3D fielders agree.
// Index 0 is the keeper, 1-9 outfielders, 10 the bowler (positioned by the scene).
// 30-yard inner circle radius in metres (used by Powerplay restriction checks, radar and field editor).
export const innerRing = 36

export const fieldPresets = {
  'Powerplay': [
    [0, 14],
    [3.0, 14.4],
    [22, 12],
    [-22, 6],
    [28, -8],
    [-24, -14],
    [16, -24],
    [-34, -46],
    [6, 56],
    [-14, -22],
    [1, -7],
  ],
  Attacking: [
    [0, 14],
    [2.85, 14.45],
    [5.6, 14.2],
    [9.5, 12.9],
    [22, 10],
    [30, 1],
    [21, -13],
    [-10, -16],
    [-27, -6],
    [-24, 8],
    [1, -7],
  ],
  'Slip Cordon': [
    [0, 14],
    [2.6, 14.4],
    [5.4, 14.2],
    [8.6, 13.4],
    [22, 8],
    [-24, 4],
    [19, -18],
    [-34, -44],
    [36, -42],
    [-16, -16],
    [1, -7],
  ],
  Balanced: [
    [0, 14],
    [2.85, 14.45],
    [24, 14],
    [-25, 3],
    [32, -6],
    [-23, -19],
    [18, -25],
    [-34, -48],
    [39, -42],
    [5, 58],
    [1, -7],
  ],
  'Spin Trap': [
    [0, 13.8],
    [2.5, 14.2],
    [7.2, 8.6],
    [-6.8, 7.8],
    [14, -4],
    [-16, -12],
    [25, -22],
    [-36, -42],
    [34, -44],
    [4, 48],
    [1, -7],
  ],
  Defending: [
    [0, 14],
    [22, 8],
    [28, -4],
    [16, -38],
    [-16, -38],
    [-28, -8],
    [-24, 6],
    [-32, 46],
    [30, 46],
    [42, -1],
    [1, -7],
  ],
  Death: [
    [0, 14],
    [16, 10],
    [28, 2],
    [44, -18],
    [24, -56],
    [-24, -56],
    [-28, 4],
    [-32, 48],
    [34, 48],
    [-12, -24],
    [1, -7],
  ],
}
export const field = fieldPresets.Balanced.map((p) => [...p])
export const fieldNames = Object.keys(fieldPresets)
export function setField(name) {
  const preset = fieldPresets[name] || fieldPresets.Balanced
  for (let i = 0; i < field.length; i++) {
    field[i][0] = preset[i][0]
    field[i][1] = preset[i][1]
  }
  return fieldPresets[name] ? name : 'Balanced'
}

// Count how many of the 9 outfielders (indices 1..9) stand outside the 30-yard circle.
export function outsideFielders(pts = field) {
  const list = []
  for (let i = 1; i <= 9; i++) {
    if (pts[i] && Math.hypot(pts[i][0], pts[i][1]) > innerRing) list.push(i)
  }
  return list
}

// Official Powerplay & post-Powerplay fielding restriction rule for the current over.
export function fieldingRule(balls, limit, isTest = false, isPractice = false, superOver = 0) {
  if (superOver) return {
    phase:'SO', label:'Super Over', maxOutside:5, short:'MAX 5 OUT',
    note:'Maximum 5 fielders outside the 30-yard circle',
  }
  if (isTest || isPractice || !limit) {
    return { phase: 'OPEN', label: 'Open field', maxOutside: 9, short: 'OPEN', note: 'No circle restriction' }
  }
  const totalOvers = Math.max(1, Math.round(limit / 6))
  const over = Math.floor(balls / 6)
  // Short limited-overs / T20 (<= 20 overs)
  if (totalOvers <= 20) {
    const p1Overs = totalOvers === 20 ? 6 : Math.max(1, Math.round(totalOvers * 0.3))
    if (over < p1Overs) {
      return {
        phase: 'P1',
        label: 'Powerplay',
        maxOutside: 2,
        short: 'P1 · MAX 2',
        endsOver: p1Overs,
        note: `Overs 1–${p1Overs}: max 2 fielders outside the 30-yard circle`,
      }
    }
    return {
      phase: 'P2',
      label: 'Post-Powerplay',
      maxOutside: 5,
      short: 'MAX 5 OUT',
      endsOver: totalOvers,
      note: `Powerplay over: max 5 fielders outside the 30-yard circle`,
    }
  }
  // ODI / long limited-overs (> 20 overs)
  const p1 = totalOvers === 50 ? 10 : Math.max(1, Math.round(totalOvers * 0.2))
  const p2 = totalOvers === 50 ? 40 : Math.max(p1 + 1, Math.round(totalOvers * 0.8))
  if (over < p1) {
    return {
      phase: 'P1',
      label: 'Powerplay 1',
      maxOutside: 2,
      short: 'P1 · MAX 2',
      endsOver: p1,
      note: `Overs 1–${p1}: max 2 fielders outside the 30-yard circle`,
    }
  }
  if (over < p2) {
    return {
      phase: 'P2',
      label: 'Middle overs',
      maxOutside: 4,
      short: 'P2 · MAX 4',
      endsOver: p2,
      note: `Overs ${p1 + 1}–${p2}: max 4 fielders outside the 30-yard circle`,
    }
  }
  return {
    phase: 'P3',
    label: 'Death overs',
    maxOutside: 5,
    short: 'P3 · MAX 5',
    endsOver: totalOvers,
    note: `Overs ${p2 + 1}–${totalOvers}: max 5 fielders outside the 30-yard circle`,
  }
}

// Pull the closest excess outfielders just inside the 30-yard circle so the field is legal.
export function enforceFieldRule(pts, maxOutside) {
  const out = pts.map((p) => [...p])
  const outside = outsideFielders(out)
  if (outside.length <= maxOutside) return { pts: out, moved: 0 }
  outside.sort((a, b) => Math.hypot(out[a][0], out[a][1]) - Math.hypot(out[b][0], out[b][1]))
  const toMove = outside.slice(0, outside.length - maxOutside)
  for (const i of toMove) {
    const [x, z] = out[i]
    const d = Math.hypot(x, z) || 1
    const r = innerRing - 3
    out[i] = [Math.round(((x * r) / d) * 10) / 10, Math.round(((z * r) / d) * 10) / 10]
  }
  return { pts: out, moved: toMove.length }
}
export const modes = ['Seam', 'Inswing', 'Outswing', 'Slower', 'Yorker', 'Bouncer', 'Knuckle', 'Rev swing']

// Full EA Cricket 07 8-delivery creative arsenal per bowling style.
// Index 3 stays slower than index 0 so pace/spin change-ups are always distinct.
export function bowlingArsenal(bowler) {
  const style = bowler?.style || 'pf'
  if (style === 'pf' || style === 'pl') {
    return ['Seam', 'Inswing', 'Outswing', 'Slower', 'Yorker', 'Bouncer', 'Knuckle', 'Rev swing']
  }
  if (style === 'leg' || style === 'lws') {
    return ['Leg break', 'Googly', 'Top spin', 'Flipper', 'Slider', 'Loop', 'Zooter', 'Drift googly']
  }
  return ['Off break', 'Arm ball', 'Doosra', 'Quicker', 'Carrom', 'Top spin', 'Mystery', 'Teesra']
}
export const strikerZ = 8.84
export const radius = 66
const swap = (s) => {
  ;[s.striker, s.partner] = [s.partner, s.striker]
}

export function innings(side) {
  return {
    side,
    reviews: [2, 2],
    score: 0,
    wickets: 0,
    balls: 0,
    extras: 0,
    wides: 0,
    noBalls: 0,
    byes: 0,
    freeHit: false,
    striker: 0,
    partner: 1,
    batters: Array.from({ length: 11 }, () => ({ runs: 0, balls: 0, fours: 0, sixes: 0, out: '', conf: 0.4 })),
    bowling: Array.from({ length: 11 }, () => ({ balls: 0, runs: 0, wickets: 0, maidens: 0, overRuns: 0, stamina: 1 })),
    fow: [], // [{ score, wickets, over, batter }]
    overRuns: [], // Manhattan chart: runs scored in each completed over
    overWickets: [], // wickets fallen in each completed over
    curOverRuns: 0,
    curOverWickets: 0,
    history: [],
    thisOver: [],
    shots: [],
    pitch: [],
    wear: 0,
    wearOver: 0,
    wearAround: 0,
    pressure: 0,
    dotStreak: 0,
  }
}

export function ensureBowling(s) {
  if (!s.bowling) {
    s.bowling = Array.from({ length: 11 }, () => ({ balls: 0, runs: 0, wickets: 0, maidens: 0, overRuns: 0, stamina: 1 }))
  }
  if (!s.history) s.history = []
  if (!Array.isArray(s.thisOver)) s.thisOver = []
  if (!s.fow) s.fow = []
  if (!s.overRuns) s.overRuns = []
  if (!s.overWickets) s.overWickets = []
  if (s.curOverRuns === undefined) s.curOverRuns = 0
  if (s.curOverWickets === undefined) s.curOverWickets = 0
  if (s.wides === undefined) s.wides = 0
  if (s.noBalls === undefined) s.noBalls = 0
  if (s.byes === undefined) s.byes = 0
  if (s.wear === undefined) s.wear = 0
  if (s.wearOver === undefined) s.wearOver = 0
  if (s.wearAround === undefined) s.wearAround = 0
  if (s.pressure === undefined) s.pressure = 0
  if (s.dotStreak === undefined) s.dotStreak = 0
  return s
}

export function record(s, result) {
  ensureBowling(s)
  const { runs = 0, out } = result
  const bIdx = typeof s.bowler === 'number' && s.bowler >= 0 && s.bowler < 11 ? s.bowler : 0
  const bwl = s.bowling[bIdx]

  if (result.wide) {
    s.score++
    s.extras++
    s.wides++
    s.curOverRuns++
    bwl.runs++
    bwl.overRuns++
    s.history.push('Wd')
    s.thisOver.push('Wd')
    return
  }

  if (result.noBall) {
    const batRuns = runs
    const b = s.batters[s.striker]
    b.balls++
    b.runs += batRuns
    if (!result.overthrow && batRuns === 4) b.fours = (b.fours || 0) + 1
    if (!result.overthrow && batRuns === 6) b.sixes = (b.sixes || 0) + 1
    s.score += 1 + batRuns
    s.extras++
    s.noBalls++
    s.curOverRuns += 1 + batRuns
    bwl.runs += 1 + batRuns
    bwl.overRuns += 1 + batRuns
    s.freeHit = true
    if (result.angle !== undefined) s.shots.push({ angle: result.angle, runs: batRuns, out: '' })
    if (batRuns % 2) swap(s)
    s.history.push(batRuns ? 'Nb' + batRuns : 'Nb')
    s.thisOver.push(batRuns ? 'Nb' + batRuns : 'Nb')
    return
  }

  // On a free hit only a run out is valid.
  const effectiveOut = s.freeHit && out && out !== 'Run out' ? '' : out
  s.freeHit = false

  if (result.byes && !effectiveOut) {
    const byeRuns = runs
    const b = s.batters[s.striker]
    b.balls++ // Byes count as a legal ball faced, NOT batter runs or bowler runs
    s.score += byeRuns
    s.extras += byeRuns
    s.byes += byeRuns
    s.balls++
    s.curOverRuns += byeRuns
    bwl.balls++
    bwl.stamina = clamp((bwl.stamina ?? 1) - 0.022, 0.45, 1)
    s.wear = clamp((s.wear ?? 0) + 0.008, 0, 1)
    if (byeRuns % 2) swap(s)
    if (s.balls % 6 === 0) {
      if (bwl.overRuns === 0) bwl.maidens++
      bwl.overRuns = 0
      s.overRuns.push(s.curOverRuns)
      s.overWickets.push(s.curOverWickets)
      s.curOverRuns = 0
      s.curOverWickets = 0
      for (let i = 0; i < s.bowling.length; i++) {
        if (i !== bIdx) s.bowling[i].stamina = clamp((s.bowling[i].stamina ?? 1) + 0.08, 0.45, 1)
      }
      swap(s)
    }
    const byeMark = byeRuns ? 'B' + byeRuns : 0
    s.history.push(byeMark)
    if (s.balls % 6 === 0) s.thisOver = []
    else s.thisOver.push(byeMark)
    return
  }

  const b = s.batters[s.striker]
  b.balls++
  b.runs += runs
  if (!result.overthrow && runs === 4) b.fours = (b.fours || 0) + 1
  if (!result.overthrow && runs === 6) b.sixes = (b.sixes || 0) + 1
  s.score += runs
  s.balls++
  s.curOverRuns += runs
  bwl.balls++
  bwl.runs += runs
  bwl.overRuns += runs
  bwl.stamina = clamp((bwl.stamina ?? 1) - 0.022, 0.45, 1)
  b.stamina = clamp((b.stamina ?? 1) + (runs === 0 ? 0.018 : runs >= 4 ? -0.016 : -0.036 * runs), 0.45, 1)
  s.wear = clamp((s.wear ?? 0) + 0.008, 0, 1)
  if (result.around) s.wearAround = clamp((s.wearAround ?? 0) + 0.022, 0, 1)
  else s.wearOver = clamp((s.wearOver ?? 0) + 0.022, 0, 1)

  if (result.angle !== undefined) {
    s.shots.push({ angle: result.angle, runs, out: effectiveOut, mirror: result.mirror })
  }
  if (effectiveOut) {
    s.wickets++
    s.curOverWickets++
    if (effectiveOut !== 'Run out') bwl.wickets++
    const end = result.partnerOut ? 'partner' : 'striker'
    s.batters[s[end]].out = effectiveOut
    s.fow.push({ score: s.score, wickets: s.wickets, over: overText(s.balls), batter: s[end] })
    if (s.wickets < wicketLimit(s)) {
      s[end] = s.superOver ? s.reserve : s.wickets + 1
      s.batters[s[end]].conf = 0.35
    }
  }

  // Dot-ball streaks & wickets crank bowling pressure; boundaries break it.
  if (effectiveOut) {
    s.dotStreak = (s.dotStreak ?? 0) + 1
    s.pressure = clamp((s.pressure ?? 0) + 22, 0, 100)
  } else if (runs === 0) {
    s.dotStreak = (s.dotStreak ?? 0) + 1
    s.pressure = clamp((s.pressure ?? 0) + 14, 0, 100)
  } else if (runs >= 6) {
    s.dotStreak = 0
    s.pressure = clamp((s.pressure ?? 0) - 32, 0, 100)
  } else if (runs >= 4) {
    s.dotStreak = 0
    s.pressure = clamp((s.pressure ?? 0) - 24, 0, 100)
  } else {
    s.dotStreak = 0
    s.pressure = clamp((s.pressure ?? 0) - 6, 0, 100)
  }

  // Batters grow in confidence with clean timing and lose it to mistimed swipes.
  const q = result.quality
  const delta = result.miss
    ? -0.03
    : q === undefined
      ? 0
      : q > 0.84
        ? 0.09
        : q > 0.62
          ? 0.045
          : q > 0.35
            ? -0.02
            : -0.06
  b.conf = clamp(b.conf + delta + (runs >= 4 && !effectiveOut ? 0.04 : 0), 0.15, 1)

  if (runs % 2) swap(s)
  if (s.balls % 6 === 0) {
    if (bwl.overRuns === 0) bwl.maidens++
    bwl.overRuns = 0
    s.overRuns.push(s.curOverRuns)
    s.overWickets.push(s.curOverWickets)
    s.curOverRuns = 0
    s.curOverWickets = 0
    // Bowlers sitting out recover stamina between spells.
    for (let i = 0; i < s.bowling.length; i++) {
      if (i !== bIdx) s.bowling[i].stamina = clamp((s.bowling[i].stamina ?? 1) + 0.08, 0.45, 1)
    }
    swap(s)
  }
  const mark = effectiveOut ? 'W' : runs
  s.history.push(mark)
  if (s.balls % 6 === 0) s.thisOver = []
  else s.thisOver.push(mark)
}

export const overText = (n) => Math.floor(n / 6) + '.' + (n % 6)
export const wicketLimit = s => s.superOver ? 2 : 10
export const done = (s, limit, target) =>
  s.balls >= (s.superOver ? 6 : limit) || s.wickets >= wicketLimit(s) || (target > 0 && s.score >= target)

export function delivery({
  line,
  length,
  mode,
  error = 0,
  side = 1,
  around = false,
  bowler,
  batter,
  conf = 0.4,
  label,
  pitchType = 'normal',
  weather = 'clear',
  wind = null,
  ballAge = 0,
  boundary = radius,
  wear = 0,
  stamina = 1,
  noBall = false,
  freeHit = false,
}) {
  const pt = pitchTypes[pitchType] || pitchTypes.normal
  const wt = weathers[weather] || weathers.clear
  const age = clamp(ballAge, 0, 1)
  const windCross = wind ? Math.sin(wind.angle || 0) * ((wind.speed || 0) / 30) : 0
  const wearAmt = clamp(wear, 0, 1) * pt.wearRate
  const style = bowler?.style || 'pf'
  const arm = ['pl', 'sla', 'lws'].includes(style) ? -1 : 1
  const spin = bowler ? !['pf', 'pl'].includes(style) : mode === 2 && !label
  const hand = batter?.hand === 'L' ? -1 : 1
  const m = clamp(Math.floor(mode || 0), 0, 7)
  const usedLabel = label || (bowler ? bowlingArsenal(bowler)[m] : modes[m])

  // Over vs Around the wicket physically mirrors release side & attack angle
  const release = 0.72 * arm * (around ? -1 : 1)
  const baseTurn = ['leg', 'sla'].includes(style) ? 1 : -1
  // For pace: mode 1 = Inswing, mode 2 = Outswing, mode 7 = Reverse swing (late opposite whip!)
  // For spin: mode 2 = Doosra/TopSpin reversal, mode 4 = Carrom/Slider, mode 6 = Zooter/Mystery, mode 7 = Drift googly/Teesra
  const turn =
    baseTurn * (m === 2 || m === 7 ? -1 : m === 1 ? 0.25 : m === 4 ? -0.7 : m === 6 ? 0.45 : 1)
  const swingDir = bowler
    ? m === 1
      ? -hand
      : m === 2
        ? hand
        : m === 7
          ? -hand * (wearAmt > 0.3 ? 1.25 : 1.0)
          : side
    : side
  const fatigue = 0.9 + 0.1 * clamp(stamina, 0.45, 1)

  const baseSpeed = spin
    ? [86, 95, 82, 77, 89, 73, 92, 79][m] // Stock, Arm/Googly, Doosra/Top, Flipper/Quicker, Carrom/Slider, Loop, Zooter/Mystery, Drift/Teesra
    : [140, 134, 133, 108, 143, 144, 104, 142][m] // Seam, Inswing, Outswing, Slower, Yorker, Bouncer, Knuckle, Rev swing
  const speed =
    (baseSpeed +
      (bowler?.star ? 2 : 0) -
      (bowler && bowler.role !== 'bowl' ? 6 : 0) -
      Math.abs(error) * 9 +
      coreRandom() * 5) *
    fatigue

  const targetLen =
    !spin && m === 4 ? Math.max(length, 7.65) : !spin && m === 5 ? Math.min(length, 2.2) : length
  const bounce = clamp(targetLen + error * 1.55, 1, 8.55),
    x = clamp(line + error * 0.41, -0.64, 0.64)
  const revBoost = m === 7 ? 1.25 + Math.max(wearAmt, age) * 0.45 : 1 - Math.max(wearAmt, age) * 0.14
  const swingMul = pt.swing * wt.swing * revBoost
  const seamMul = pt.seam * (1 + wearAmt * 0.25)
  const spinMul = pt.spin * wt.spin * (1 + wearAmt * 0.55)

  const bend = (spin
    ? (m === 5 ? 0.105 * baseTurn : m === 7 ? 0.092 * turn : m === 6 ? 0.045 * baseTurn : m === 3 ? 0.038 * turn : m === 1 ? 0.022 * baseTurn : 0.062 * turn) * spinMul
    : (m === 7 ? 0.46 * swingDir : m === 6 ? 0.14 * side : m === 1 || m === 2 ? 0.4 * swingDir : m === 3 ? 0.088 * side : m === 4 ? 0.125 * swingDir : 0.068 * side) * swingMul) + windCross * 0.065
  const cut = spin
    ? (m === 1 ? 0.014 * turn : m === 3 ? 0.036 * turn : m === 4 ? 0.074 * turn : m === 5 ? 0.124 * turn : m === 6 ? 0.055 * turn : m === 7 ? 0.108 * turn : 0.098 * turn) * spinMul
    : (m === 3 ? 0.052 * side : m === 6 ? 0.038 * side : m === 7 ? 0.042 * swingDir : m === 5 ? 0.025 * side : m === 1 || m === 2 ? 0.031 * swingDir : 0.011 * side) * seamMul

  // Authentic seam/spin RPM used by Magnus flight feel and 3D ball rotation
  const rpm = spin
    ? Math.round([2150, 1900, 2280, 1720, 2400, 2550, 1840, 2460][m] * spinMul)
    : Math.round([1180, 1340, 1340, 1650, 1220, 1460, 420, 1490][m] * seamMul)
  const releaseH = spin ? (m === 5 || m === 7 ? 2.28 : 2.08) : 2.18

  const vz = speed / 3.6,
    dist = bounce + 8.95,
    t = dist / vz
  const bounceScale =
    pt.bounce *
    (1 - wearAmt * 0.08) *
    (!spin && m === 5 ? 1.28 : !spin && m === 4 ? 0.84 : !spin && m === 6 ? 0.88 : spin && m === 2 ? 1.14 : spin && (m === 5 || m === 7) ? 1.18 : spin && m === 6 ? 0.82 : 1)
  const vy =
      (releaseH / t + 4.905 * t) *
      (spin ? (m === 5 || m === 7 ? 0.59 : m === 3 || m === 6 ? 0.41 : 0.48) : m === 5 ? 0.66 : m === 4 ? 0.47 : m === 3 || m === 6 ? 0.5 : 0.57) *
      bounceScale,
    // Pace retains more speed off green/hard decks; slower cutters & knuckleball grip harder
    gripLoss = spin ? (m === 3 || m === 6 ? 0.86 : 0.77) : m === 3 || m === 6 ? 0.72 : m === 5 ? 0.8 : 0.84,
    after = vz * gripLoss * (1 - Math.max(0, 1 - pt.bounce) * 0.06)

  // Normalized late-swing profile: reverse swing peaks even later in flight!
  const latePow = !spin && m === 7 ? 1.75 : 1.32
  const lateNorm = m === 7 && !spin ? 5.85 : 4.55
  const lateFactor = (f) => Math.pow(f, latePow) * (1 - f) * lateNorm

  function point(z) {
    if (z < bounce) {
      const f = clamp((z + 8.95) / dist, 0, 1)
      // Subtle extra Magnus dip for flighted spin / fast yorker / floating knuckleball
      const dip = spin && (m === 5 || m === 7) ? 0.16 * Math.sin(f * Math.PI) : !spin && m === 6 ? 0.2 * Math.sin(f * Math.PI) : !spin && m === 4 ? -0.1 * Math.sin(f * Math.PI) : 0
      return [
        release + (x - release) * f - bend * lateFactor(f),
        Math.max(0.04, 0.04 + releaseH * (1 - f) + 4.905 * t * t * f * (1 - f) + dip),
        z,
      ]
    }
    const d = z - bounce,
      u = d / after
    // Exact derivative match from lateFactor at f=1 (-lateNorm * bend / dist) so ball doesn't snap sideways on bounce!
    return [
      x + d * ((x - release + bend * lateNorm) / dist + cut),
      bounceHeight(floorY, vy, u),
      z,
    ]
  }
  const flight = t + (strikerZ - bounce) / after
  const pos = (p) => point(p * flight < t ? p * flight * vz - 8.95 : bounce + (p * flight - t) * after)
  const at = point(strikerZ),
    stumps = point(wicketZ)
  return {
    arm,
    around,
    spin,
    rpm,
    seamAxis: spin ? baseTurn : swingDir,
    label: usedLabel,
    lengthLabel: lengthName(bounce),
    pitchType,
    weather,
    ballAge: age,
    revSwing: !spin && (m === 7 || age >= 0.55),
    noBall,
    freeHit,
    batter,
    conf,
    speed: Math.round(speed),
    mode: m,
    point,
    pos,
    at,
    bounce,
    x,
    stumps,
    onTarget: hitsWicket(stumps),
    after, boundary,
    flight,
  }
}

export const idealContact = 0.915
// Power is requested bat effort. Incoming pace and the character's base
// strength still contribute, even when playing with soft hands.
export function shotPower(shot) {
  return shot?.type === 2 || !Number.isFinite(shot?.power) ? 100 : clamp(shot.power,60,120)
}
export const gatherSeconds = (byes = false) => byes ? 0.35 : 0.32

// Ramps need pace and bounce, while a helicopter needs a full ball.
// Use the same intended direction for the preview and the played shot.
export function strokeFit(style, zone, angle, hand) {
  switch (style) {
    case 'uppercut': return { angle: hand * 2.05, penalty: zone === 'short' ? 0 : zone === 'full' ? 0.22 : 0.11 }
    case 'helicopter': return { angle: -hand * 0.68, penalty: zone === 'full' ? 0 : zone === 'short' ? 0.2 : 0.08 }
    case 'reverse': return { angle: -hand * 1.28, penalty: zone === 'short' ? 0.16 : 0 }
    case 'scoop': return { angle: Math.PI - hand * 0.16, penalty: zone === 'short' ? 0.18 : 0 }
    default: return { angle, penalty: 0 }
  }
}

// Both the live guide and the final stroke use this same contact envelope.
export function contactModel(ball, shot, level) {
  const { at } = ball
  const timing = shot ? shot.t - idealContact : 1
  const loft = shot?.type === 1,
    block = shot?.type === 2
  const foot = shot?.foot || 'auto'
  const settled = 0.82 + 0.3 * clamp(ball.conf ?? 0.4, 0.15, 1)
  const effort = shotPower(shot) - 100
  const margin =
    (shot?.advance ? 0.86 : 1) *
    [0.315, 0.245, 0.185][level] *
    (block ? 1.5 : loft ? 0.86 : 1) *
    settled * (1 - effort * (effort > 0 ? 0.01 : 0.004))
  const creaseOffset = shot?.creaseX || 0
  const reach = Math.max(0, Math.abs(at[0] - creaseOffset) - (shot?.advance ? 0.53 : 0.34)) * 0.47
  const skill = !ball.batter ? 1 : ball.batter.role === 'bowl' ? 0.83 : ball.batter.star ? 1.12 : 1
  const hand = ball.batter?.hand === 'L' ? -1 : 1
  const zone = lengthZone(ball.bounce)
  const fit = strokeFit(shot?.style, zone, shot?.angle || 0, hand)
  const cross = shot && Math.abs(fit.angle) > 1.07
  // Cricket 07 front-foot vs back-foot matching reward / penalty
  const isShort = zone === 'short'
  const isFull = zone === 'full'
  let footBonus = 0
  if (foot === 'front') footBonus = isFull ? 0.08 : isShort ? -0.14 : 0
  if (foot === 'back') footBonus = isShort ? 0.11 : isFull ? -0.12 : 0
  const mismatch = fit.penalty || (!shot?.style && cross && ball.bounce > 6.8 && !block ? 0.09 : 0)
  // Subtle player-trait & bowling-pressure bonuses (kept small so skill still leads)
  const bTr = batterTrait(ball.batter?.name || '').id
  const bwTr = bowlerTrait(ball.bowler?.name || '', ball.bowler?.style || 'pf').id
  const traitEdge = (bTr === 'anchor' ? 0.04 : bTr === 'spin' && ball.spin ? 0.05 : bTr === 'pp' && (ball.balls ?? 99) < 12 ? 0.04 : 0)
    - (bwTr === 'yorker' && ball.bounce >= 7.2 ? 0.04 : bwTr === 'spinwiz' && ball.spin ? 0.03 : 0)
  const pPenalty = clamp((ball.pressure || 0) / 100, 0, 1) * 0.05
  // Playing across the line costs precision, especially away from the body.
  const side = Math.sin(fit.angle)
  const across = Math.max(0, -side * (at[0] - creaseOffset))
  const alignment = clamp(1 - 0.48 * across - 0.18 * mismatch + footBonus + traitEdge - pPenalty, 0.54, 1.12)
  const tolerance = margin * skill * (block ? 1 : alignment)
  const peak = 1 - reach - mismatch + footBonus
  const stranded = Math.abs(at[0] - creaseOffset) > 0.97 || at[1] > 2.05
  const quality = !shot || stranded ? 0 : clamp(peak - Math.abs(timing) / tolerance)
  const pitchLegal = hand * ball.x >= -halfWidth
  // Use the planted pad even on a protected delivery. A physical stop is
  // independent of whether the umpire may award a wicket.
  const nearWicket = ball.stumps && !hitsWicket(ball.stumps) &&
    Math.abs(ball.stumps[0]) < 0.20 && ball.stumps[1] < 0.84
  const padBlock = !!(shot && !quality && (ball.onTarget || nearWicket) && at[1] <= 0.9 &&
    Math.abs(at[0] - creaseOffset) <= 0.42)
  const penalty = Math.abs(timing) / tolerance
  const grade = quality > 0.84 ? 'Perfect' : quality > 0.62 ? 'Good' : timing < 0 ? 'Early' : 'Late'
  let feedback = grade
  if (!shot) feedback = 'Left alone'
  else if (stranded || (reach >= 0.08 && reach >= penalty && reach >= -footBonus && reach >= mismatch)) feedback = 'Reaching'
  else if (footBonus < 0 && -footBonus >= penalty) feedback = isShort ? 'Try back foot' : 'Try front foot'
  else if (mismatch > 0 && mismatch >= penalty) feedback = fit.penalty
    ? shot.style === 'uppercut' ? 'Needs a short ball' : 'Needs a fuller ball'
    : 'Play straighter'
  return {
    timing, loft, block, foot, hand, cross, isShort, isFull, quality, feedback, grade, pitchLegal, padBlock,
    goodWindow: stranded ? 0 : Math.max(0, peak - 0.62) * tolerance,
    perfectWindow: stranded ? 0 : Math.max(0, peak - 0.84) * tolerance,
  }
}

export function resolve(ball, shot, level) {
  const { at } = ball
  const { timing, loft, block, foot, hand, cross, isShort, isFull, quality, feedback, grade, pitchLegal, padBlock } = contactModel(ball, shot, level)
  const hawkEye = {
    pitchX: ball.x,
    pitchZ: ball.bounce,
    impactX: at[0],
    impactY: at[1],
    stumpsX: ball.stumps ? ball.stumps[0] : ball.point(10.06)[0],
    stumpsY: ball.stumps ? ball.stumps[1] : ball.point(10.06)[1],
    inLine: pitchLegal,
    impactInLine: inLine(at[0]),
    hitting: ball.onTarget,
  }

  if (!quality) {
    const wide = !padBlock && Math.abs(at[0]) > 0.94 && !ball.noBall
    const played = !!shot
    let out = ''
    if (!wide && !ball.freeHit && !ball.noBall) {
      if (ball.onTarget) {
        if (!padBlock) out = 'Bowled'
        else if (pitchLegal && hawkEye.impactInLine) out = 'Lbw'
      } else if (!padBlock && played && shot.advance) {
        // Down the track, beaten, and the keeper does the rest.
        out = 'Stumped'
      }
    }
    if (padBlock) {
      // The pad absorbs the delivery. Keep the unimpeded ball.point() for
      // the review only. No keeper take, byes or broken wicket on this path.
      const [x, y, z] = at
      const floor = 0.04
      const drop = Math.sqrt(2 * Math.max(0, y - floor) / 9.81)
      const hop = drop * 0.24
      const stop = 0.86
      const speed = clamp((ball.speed || 120) / 3.6 * 0.055, 1.1, 2.4)
      const side = clamp(x * 2.5 + hand * 0.35, -0.85, 0.85)
      return {
        wide: false, noBall: !!ball.noBall, runs: 0, out, feedback, grade,
        miss: true, contact: 'pad', hawkEye, duration: 1.08,
        position(time) {
          const t = clamp(time, 0, stop)
          const travel = t * (1 - t / (2 * stop))
          const after = t - drop
          const height = after <= 0 ? y - 4.905 * t * t
            : floor + 4.905 * after * Math.max(0, 2 * hop - after)
          return [x + side * travel, Math.max(floor, height), z - speed * travel]
        },
      }
    }
    // Assess the take at glove depth. A steep bounce at the striker can
    // still fall comfortably into the keeper's reach.
    const gloves = ball.point(keeperZ)
    const difficult = Math.abs(at[0]) > 0.62 || at[1] > 1.32 || (at[1] < 0.14 && ball.bounce > 6.8)
    const beaten = Math.abs(gloves[0]) > 1.92 || gloves[1] > 2.6
    const pastKeeper = !out && !wide && !ball.noBall && (ball.byes || (difficult && beaten))
    if (pastKeeper) {
      const rope = ball.boundary || radius
      const dx = clamp(at[0] * 0.17, -0.2, 0.2), dz = Math.sqrt(1 - dx*dx)
      const byeDist = toRope(at[0], strikerZ, dx, dz, rope)
      const speed = clamp((ball.speed || 120) * 0.155, 14, 21)
      const four = ball.byes === 'four' || Math.abs(at[0]) > 0.72 || at[1] > 1.4
      const distance = four ? byeDist : Math.min(byeDist - 8, 26 + coreRandom()*14)
      const drag = four ? 1.45 : speed*speed/(2*distance)
      const travel = 2*distance/(speed + Math.sqrt(Math.max(0,speed*speed-2*drag*distance)))
      const position = time => {
        const t = Math.min(time, travel + (four ? 1.4 : 0))
        const d = (speed - drag*t/2)*t
        return [at[0]+dx*d, bounceHeight(at[1], 0, t), strikerZ+dz*d]
      }
      let pickup = travel, fielder = -1
      if (!four) {
        const [x,,z] = position(travel)
        let earliest = Infinity
        for (let i=1; i<field.length; i++) {
          const reach = 0.58 + Math.hypot(x-field[i][0], z-field[i][1])/6.55
          if (reach < earliest) { fielder = i; earliest = reach }
        }
        pickup = Math.max(travel, earliest)
      }
      const result = {
        wide:false, byes:true, angle:Math.atan2(dx,-dz), fielder,
        noBall:false, runs:four ? 4 : 1, out:'', feedback, grade:shot ? grade : '',
        contact:'miss', miss:true, hawkEye, duration:pickup, pickup,
        throwing:!four, extended:four, endTime:pickup+1.4, position, incoming:position,
        releaseTime:pickup+gatherSeconds(true), radius:rope, deflection:0, extraDistance:0,
      }
      if (!four) {
        planThrow(result, 'keeper')
        result.runs = clamp(Math.floor(result.duration / 2.8), 1, 3)
      }
      return result
    }
    // Keep the post-bounce speed through the crease. A wicket collision
    // dissipates energy and redirects the ball away from the struck stump.
    const postSpeed = ball.after || (ball.speed || 125)/3.6*0.82
    const keeperTime = (keeperZ - strikerZ) / postSpeed
    const bowled = out === 'Bowled', stumped = out === 'Stumped'
    const wicketTime = bowled ? (wicketZ - strikerZ)/postSpeed :
      stumped ? keeperTime + 0.32 : undefined
    const duration = Math.max(0.75, (wicketTime || keeperTime) + 0.35)
    const endTime = bowled ? 1.12 : ((ball.boundary || radius) + 8 - strikerZ)/postSpeed
    return {
      wide, noBall:!!ball.noBall, runs:0, out,
      feedback, grade:shot ? grade : '', contact:'miss', miss:true, hawkEye,
      keeperTime:bowled ? undefined : keeperTime, wicketTime,
      duration, extended:true, endTime,
      position: t => {
        if (bowled && t >= wicketTime) {
          const [x,y,z] = ball.stumps
          const u = Math.min(t - wicketTime, 1)
          const travel = u*(1 - u/2)
          return [x + Math.sign(x || 1)*2.5*travel, bounceHeight(y,1.25,u), z+postSpeed*0.17*travel]
        }
        if (stumped && t >= keeperTime) {
          const f = clamp((t - keeperTime)/(wicketTime - keeperTime))
          return [gloves[0]*(1-f), gloves[1]*(1-f)+0.71*f, keeperZ+(wicketZ-keeperZ)*f]
        }
        return ball.point(Math.min((ball.boundary || radius)+8, strikerZ + t*postSpeed))
      },
    }
  }

  // Tiered real bat-ball collision physics: sweet spot, mistime, top-edge skier, outside edge, PLUS T20 creative shots!
  const style = shot?.style || ''
  let angle = shot.angle + hand * timing * (1.1 + (1 - quality) * 1.12) + at[0] * 0.08
  let edged = false
  let topEdge = false
  let sliceSpin = 0
  if (style === 'scoop') {
    // Dilscoop / ramp right over the keeper's head!
    angle = Math.PI - hand * 0.16 + timing * 0.65
  } else if (style === 'reverse') {
    // Reverse sweep / switch hit mirroring to the opposite side!
    angle = -hand * (1.28 + Math.max(-0.35, Math.min(0.45, timing * 1.2)))
    sliceSpin = -hand * 1.1
  } else if (style === 'uppercut') {
    // Uppercut riding steep bounce over slips & third man!
    angle = hand * (2.05 + timing * 0.55)
    sliceSpin = hand * 1.3
  } else if (style === 'helicopter') {
    // Iconic whipping helicopter shot sending yorkers/full balls into leg-side orbit!
    angle = -hand * (0.68 - timing * 0.55)
    sliceSpin = -1.7
  }

  // A glancing contact is more likely with an attacking bat and poor timing.
  // Use stroke and delivery variables for a stable roll across clients/replays.
  const effort = shotPower(shot) - 100
  const edgeRisk = block || grade === 'Perfect' ? 0 :
    clamp((1 - quality) ** 2 * (loft || cross ? 0.62 : 0.38) * (1 + effort * 0.015))
  const sample = Math.sin((shot.t * 73 + ball.x * 37 + ball.bounce + shot.angle) * 119) * 43758.5453
  const nick = sample - Math.floor(sample) < edgeRisk
  if ((quality < 0.16 || (nick && quality < 0.35)) && !block) {
    // Thin deflections can carry straight through to the gloves. Let the
    // ordinary trajectory and reach tests decide if the keeper takes it.
    angle = Math.sign(angle || 1) * (2.02 + coreRandom() * 1.12)
    edged = true
    sliceSpin = Math.sign(angle) * 2.2
  } else if (nick) {
    edged = true
    angle += Math.sign(angle || hand) * (0.34 + 0.36 * (1 - quality))
    sliceSpin = Math.sign(angle) * 1.35
  } else if (quality < 0.3 && (loft || cross) && !block && !style) {
    topEdge = true
    angle += (coreRandom() - 0.5) * 0.45
    sliceSpin = (coreRandom() - 0.5) * 1.8
  }

  const angleUp = block
    ? -0.18
    : style === 'scoop'
      ? 0.78 + (0.85 - quality) * 0.25
      : style === 'uppercut'
        ? 0.62 + (0.8 - quality) * 0.22
        : style === 'helicopter'
          ? 0.52 + (0.9 - quality) * 0.22
          : style === 'reverse'
            ? (loft ? 0.54 : 0.12)
            : topEdge
              ? 0.92 + coreRandom() * 0.24
              : edged
                ? (Math.abs(angle) > 2.92 ? 0.035 : 0.34) + coreRandom() * 0.22
                : loft
                  ? 0.48 + (0.88 - quality) * 0.5
                  : quality < 0.26
                    ? 0.26
                    : -0.055 + 0.085 * quality

  // Realistic exit velocity incorporates incoming pace + bat speed + sweet-spot COR + pitch match + creative shot bonuses!
  const paceBonus = ((ball.speed || 125) - 115) * 0.075
  const styleBonus =
    style === 'helicopter'
      ? isFull ? 4.4 : 1.6
      : style === 'uppercut'
        ? isShort ? 3.8 : -0.8
        : style === 'scoop'
          ? (ball.speed || 120) > 125 ? 2.6 : 0.4
          : style === 'reverse'
            ? ball.spin ? 2.8 : 0.2
            : 0
  const power =
    paceBonus +
    styleBonus +
    (shot?.advance ? (ball.bounce > 4.3 ? 3.8 : -3.2) : 0) +
    (foot === 'back' && isShort ? 2.8 : 0) +
    (foot === 'front' && isFull ? 1.8 : 0)
  const rawSpeed = block
    ? 5.2
    : edged
      ? 10.5 + (ball.speed || 125) * 0.08
      : topEdge
        ? 10.5 + quality * 15.5
        : loft || style === 'helicopter' || style === 'scoop' || style === 'uppercut'
          ? 12.8 + quality * 19.6 + power * 0.72
          : 10.2 + quality * 20.4 + power * 0.68
  const gradeScale = block ? 1 : grade === 'Perfect' ? 1.04 : grade === 'Good' ? 0.99 : 0.9
  const speed = clamp(rawSpeed * gradeScale * (edged || topEdge ? 1 : 1 + effort * 0.007), 4.5, 39)
  // Backspin on crisp lofted drives adds realistic hang time & carry
  const flightSpin = sliceSpin || (loft && quality > 0.72 ? -1.05 : 0)

  // Rich EA Cricket 07 + T20 creative stroke naming matrix
  const absA = Math.abs(angle)
  const offSide = angle * hand > 0
  const stroke = block
    ? foot === 'back'
      ? 'Back-foot defence'
      : 'Forward defence'
    : edged
      ? 'Outside edge'
      : topEdge
        ? 'Top edge'
        : style === 'scoop'
          ? 'Dilscoop ramp'
          : style === 'helicopter'
            ? 'Helicopter shot'
            : style === 'reverse'
              ? 'Reverse sweep'
              : style === 'uppercut'
                ? 'Uppercut'
                : shot?.advance
          ? loft
            ? 'Lofted charge'
            : 'Down the track'
          : absA > 2.2
            ? offSide
              ? 'Late cut'
              : 'Fine glance'
            : absA > 1.75
              ? offSide
                ? 'Third man glide'
                : 'Leg glance'
              : absA > 1.05
                ? offSide
                  ? foot === 'back' || isShort
                    ? 'Square cut'
                    : 'Point slash'
                  : foot === 'back' || isShort
                    ? loft
                      ? 'Hook shot'
                      : 'Pull shot'
                    : loft
                      ? 'Slog sweep'
                      : 'Sweep'
                : absA > 0.35
                  ? offSide
                    ? loft
                      ? 'Inside-out loft'
                      : 'Cover drive'
                    : loft
                      ? 'Cow corner slog'
                      : 'On drive'
                  : loft
                    ? 'Lofted straight drive'
                    : 'Straight drive'

  const traced = trace(at, angle, angleUp, speed, flightSpin, ball.pitchType || 'normal', { radius:ball.boundary })
  if (ball.freeHit && traced.out && traced.out !== 'Run out') traced.out = ''
  if (ball.noBall && traced.out && traced.out !== 'Run out') traced.out = ''
  return {
    ...traced,
    grade, edgeRisk,
    contact: topEdge || (edged && quality >= 0.35) ? 'thick' : edged ? 'edge' : 'middle',
    exitSpeed: Math.round(speed * 3.6),
    noBall: !!ball.noBall,
    edged,
    topEdge,
    foot: foot === 'auto' ? (isShort ? 'back' : 'front') : foot,
    feedback,
    quality,
    angle,
    stroke,
    hawkEye,
  }
}

// Fixed simulation steps, independent of render rate. Record exact sub-step
// bounce and rope times so the same path drives the score, camera and replay.
export function trace(at, angle, elevation, speed, spinRate = 0, surface = 'normal', opts = {}) {
  const rope = opts.radius || radius
  const dt = 1/120
  const friction = ['dry','dusty'].includes(surface) ? 3.1 : ['damp','green'].includes(surface) ? 4.35 : 3.65
  let [x,y,z] = at
  let vx = Math.sin(angle)*speed*Math.cos(elevation)
  let vz = -Math.cos(angle)*speed*Math.cos(elevation)
  let vy = speed*Math.sin(elevation)
  const path = [[x,y,z]]
  let grounded = false, rolling = false, firstBounce = Infinity
  let maxDist = 0, crossing = Infinity, fielder = -1, diving = false
  let out = '', runs = 0
  for (let i=1; i<=1440; i++) {
    const t = i*dt
    const horizontal = Math.hypot(vx,vz)
    if (rolling) {
      const factor = horizontal ? Math.max(0,1-friction*dt/horizontal) : 0
      vx *= factor
      vz *= factor
    } else {
      // Drag opposes the velocity. The lateral and lift terms are
      // perpendicular to it, so the spin force does no work.
      const drag = 0.0056*Math.hypot(horizontal,vy)
      const lateral = spinRate*0.42
      const lift = Math.max(0, Math.min(1.45, -spinRate*0.65)) * Math.min(1,horizontal/20)
      const len = Math.max(0.01,horizontal)
      const ax = -vx*drag - vz/len*lateral - vx/len*lift*vy/len
      const az = -vz*drag + vx/len*lateral - vz/len*lift*vy/len
      const ay = -gravity + lift - vy*drag
      vx += ax*dt
      vz += az*dt
      const nextY = y + (vy + ay*dt/2)*dt
      if (nextY <= floorY) {
        const hit = Math.sqrt(Math.max(0,vy*vy + 2*ay*(floorY-y)))
        const fall = clamp((-vy-hit)/ay,0,dt)
        if (!grounded) firstBounce = t - dt + fall
        const up = hit*clamp(0.46-hit*0.004,0.34,0.48)
        if (up > 0.38) {
          const rest = dt-fall
          vy = up-gravity*rest
          y = floorY + rest*(up-gravity*rest/2)
          const retain = grounded ? 0.9 : 0.81
          vx *= retain
          vz *= retain
          spinRate *= 0.55
        } else {
          rolling = true
          y = floorY
          vy = 0
        }
        grounded = true
      } else {
        y = nextY
        vy += ay*dt
      }
    }
    const oldX = x, oldZ = z
    x += vx*dt
    z += vz*dt
    path.push([x,y,z])
    const dist = Math.hypot(x,z)
    maxDist = Math.max(maxDist,dist)
    if (dist >= rope && !Number.isFinite(crossing)) {
      const len = Math.hypot(vx,vz)
      crossing = t - dt + clamp(toRope(oldX,oldZ,vx/len,vz/len,rope)/len,0,dt)
      runs = firstBounce <= crossing ? 4 : 6
    }
    if (Number.isFinite(crossing)) {
      if (t >= crossing + 3.2 || (rolling && horizontal < 0.05)) break
      continue
    }
    if (t >= 9) break
    if (y > 2.35) continue
    const reaction = grounded ? 0.29 : 0.39
    const reach = Math.max(0.45,(grounded ? 0.88 : 0.68) - (y > 1.7 ? 0.35 : 0))
      + sprintDistance(t - reaction, grounded ? 6.55 : 5.2)
    let best = reach
    for (let k=0; k<field.length; k++) {
      const gap = Math.hypot(x-field[k][0],z-field[k][1])
      if (gap < best) { best = gap; fielder = k }
    }
    if (fielder !== -1) {
      diving = best > reach - 1 && t > 0.45
      if (!grounded) out = 'Caught'
      break
    }
  }
  const endTime = (path.length-1)*dt
  const pickup = Math.min(crossing,endTime)
  const incoming = time => {
    const k = clamp(time/dt,0,path.length-1)
    const i = Math.floor(k), a = path[i], b = path[i+1] || a
    return a.map((value,j) => value + (b[j]-value)*(k-i))
  }
  const throwDist = Math.hypot(x,z-wicketZ)
  const landing = incoming(firstBounce)
  const carry = Math.hypot(landing[0]-at[0], landing[2]-at[2])
  const throwing = fielder >= 0 && !out && throwDist > 5
  const overthrow = throwing && (opts.forceOverthrow ?? (throwDist > 16 && coreRandom() < 0.14))
  const deflection = overthrow ? (coreRandom()-0.5)*0.25 : 0
  const overthrowBoundary = overthrow && (opts.forceOverthrowBoundary ?? coreRandom() < 0.45)
  const result = {
    runs, baseRuns:runs, out, duration:pickup, pickup, fielder, diving, throwing,
    firstBounce, position:incoming, incoming, radius:rope, releaseTime:pickup+gatherSeconds(),
    overthrow, overthrowBoundary, deflection, extraDistance:overthrow && !overthrowBoundary ? 22+coreRandom()*14 : 0,
    extended:Number.isFinite(crossing) || overthrow, endTime, distance:Math.round(runs === 6 ? carry : maxDist),
  }
  if (throwing) {
    planThrow(result, 'keeper')
    result.baseRuns = Math.min(3, overthrowBoundary ? Math.round(Math.max(0,result.releaseTime-0.3)/2.8)
      : Math.floor(result.overthrowStart / 2.8))
    result.runs = result.baseRuns + (overthrowBoundary ? 4 : overthrow ? 1 : 0)
  }
  return result
}

// Leave enough real time to play a reflex catch at short leg. Only the
// presentation clock stretches. Physics, pickups and runner times stay intact.
export function catchWindow(pickup, elapsed) {
  const start = Math.max(0, pickup - 1.15)
  const progress = clamp((elapsed - start) / Math.max(0.001, pickup - start))
  const expired = elapsed >= pickup + 0.08
  return { open: elapsed >= start && !expired, sweet: progress >= 0.56 && !expired, expired, progress }
}

export function stumpWindow(keeperTime, wicketTime, elapsed) {
  const end = Math.max(keeperTime + 0.25, wicketTime ?? keeperTime + 0.32)
  const start = Math.max(0, keeperTime - 0.85)
  const progress = clamp((elapsed - start) / Math.max(0.001, end - start))
  const expired = elapsed >= end + 0.08
  return { open: elapsed >= start && !expired, sweet: progress >= 0.44 && !expired, expired, progress, end }
}

// High-wicket-threat pitch zone ("corridor of uncertainty") shown only to the bowler
// in solo and multiplayer modes. Adapts to pace/spin, delivery mode, batter hand, pitch, and angle.
export function wicketPatch({ pace = true, mode = 0, hand = 1, pitchType = 'normal', around = false } = {}) {
  const angleShift = around ? -0.04 * hand : 0
  if (pace) {
    if (mode === 4) {
      return { x: hand * 0.07 + angleShift, z: 8.12, rx: 0.22, rz: 0.44, label: 'Yorker slot' }
    }
    if (mode === 5) {
      return { x: hand * 0.06 + angleShift, z: 1.58, rx: 0.25, rz: 0.54, label: 'Bouncer zone' }
    }
    if (mode === 1 || mode === 7) {
      return { x: hand * 0.14 + angleShift, z: 6.18, rx: 0.22, rz: 0.62, label: 'Stump corridor' }
    }
    const z = pitchType === 'green' || pitchType === 'damp' ? 5.95 : 5.45
    return { x: hand * 0.22 + angleShift, z, rx: 0.23, rz: 0.66, label: '4th-stump patch' }
  }
  const fuller = pitchType === 'dusty' || pitchType === 'dry' ? 0.42 : 0
  const z = clamp((mode === 3 ? 6.05 : 5.25) + fuller, 4.6, 6.7)
  const x = hand * (mode === 2 || mode === 7 ? 0.12 : 0.21) + angleShift
  return { x, z, rx: 0.24, rz: 0.68, label: 'Turn patch' }
}

export function inWicketPatch(line, length, patch) {
  if (!patch) return false
  const dx = (line - patch.x) / patch.rx
  const dz = (length - patch.z) / patch.rz
  return dx * dx + dz * dz <= 1
}

export function decisionTime(result) {
  if (result.wicketTime != null) return result.wicketTime
  if (result.out === 'Bowled') return 0.08
  if (result.out === 'Stumped' || result.out === 'Lbw' || result.wide) return 0.28
  return result.duration
}

export function computerDelivery(pace, hand, ballsLeft, required, random = coreRandom) {
  const pressure = ballsLeft <= 12 || required > 10
  const plan = !pace ? [0, 0, 0, 1, 1, 2, 3, 4, 5, 6, 7]
    : pressure ? [4, 4, 3, 6, 0, 2, 7, 1, 5] : [0, 0, 1, 2, 2, 3, 4, 5, 6, 7]
  const mode = plan[Math.floor(random() * plan.length)]
  const length = pace && mode === 4 ? 7.7 + random() * 0.63
    : pace && mode === 5 ? 1.4 + random() * 0.7
    : pace && [1, 2, 7].includes(mode) ? 5.35 + random() * 2.2
    : (pace ? 3.2 : 4.1) + random() * 3.45
  // Leave room for the ball to move back in, or tempt a drive outside off.
  const channel = pace && [4, 7].includes(mode) ? 0.04 : mode === 2 ? 0.09 : 0.16
  const line = hand * (channel + (random() - 0.5) * 0.52)
  return { line, length, mode, side: line > 0 ? -1 : 1 }
}

// Approximate a batter scanning the gaps, without predicting the simulated outcome.
export function gapScore(angle, positions = field) {
  const dx = Math.sin(angle), dz = -Math.cos(angle)
  let space = 1
  for (const [x, z] of positions) {
    const along = x * dx + (z - strikerZ) * dz
    if (along < 2) continue
    const lateral = Math.abs(x * dz - (z - strikerZ) * dx)
    space = Math.min(space, lateral / (2.4 + along * 0.18))
  }
  return space
}

export function computerShot(ball, error, level, repeat, required, context = {}) {
  const pBoost = clamp((context.pressure ?? ball.pressure ?? 0) / 100, 0, 1) * 0.042
  const danger = (ball.spin ? 0.013 : 0) + (ball.inPatch ? 0.036 : 0) + pBoost + Math.max(0, 0.35 - Math.abs(error)) * 0.085
  const spread =
    ([0.251, 0.191, 0.166][level] + danger - Math.min(0.08, repeat * 0.022) - Math.abs(error) * 0.065) *
    (1.24 - 0.48 * clamp(ball.conf ?? 0.4, 0.15, 1))
  const { wickets = 0, ballsLeft = 60, random = coreRandom } = context
  const urgency = clamp((required - 5) / 10)
  const risk = ball.freeHit || ball.noBall ? 0.88
    : clamp(0.24 + urgency * 0.48 + (ballsLeft <= 6 ? 0.17 : 0) - (ballsLeft > 12 ? wickets * 0.021 : 0), 0.12, 0.89)
  const zone = lengthZone(ball.bounce)
  const isSpin = !!ball.spin
  const advanceChance = zone === 'short' ? 0
    : isSpin
      ? clamp(0.18 + urgency * 0.14 + (level === 2 ? 0.04 : 0), 0.14, 0.36)
      : zone === 'full' ? 0.04 : clamp(0.05 + urgency * 0.07, 0.04, 0.13)
  const advance = random() < advanceChance
  const foot = advance ? 'front' : zone === 'short' ? 'back' : 'front'
  const preferred = clamp(ball.at[0] * 1.55, -1, 1)
  let angle = 0, best = -Infinity
  for (let i = 0; i < 3 + level; i++) {
    const aim = (random() - 0.5) * 3.55
    const fit = foot === 'back' ? Math.abs(aim) * 0.17 : -Math.abs(aim) * 0.12
    const score = gapScore(aim) * 0.6 + fit - Math.abs(aim - preferred) * 0.28 + random() * 0.45
    if (score > best) {
      best = score
      angle = aim
    }
  }
  return {
    t: idealContact + (random() * 2 - 1) * spread,
    angle,
    type: random() < risk ? 1 : 0,
    foot,
    advance,
  }
}
