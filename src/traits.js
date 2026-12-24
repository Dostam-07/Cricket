// Deterministic player traits, live bowling pressure labels, and DLS par target helper.

function nameHash(str = '') {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return Math.abs(h >>> 0)
}

export function batterTrait(name = '', index = 0) {
  const n = String(name).toLowerCase()
  if (/dhoni|dhenier|maxwell|maxwel|pandya|pandyah|russell|rusel|pollard|polard|bevan|stokes|stoakes|buttler|butlar|miller|de villiers|villiers|villers|yusuf|klasen|klaasen/.test(n)) {
    return { id: 'finisher', label: 'Finisher', tip: 'Composed under death-over chase pressure.' }
  }
  if (/sehwag|seway|gayle|gale|head|hedd|abhishek|warner|wornar|jayasuriya|gilly|gilchrist|gilkrist|rohit|rohith|sharma|sharm|surya|mccullum|mccalum|afridi|afreedi/.test(n)) {
    return { id: 'pp', label: 'PP Enforcer', tip: 'Aggressive boundary hitter in the Powerplay.' }
  }
  if (/kohli|koli|tendulkar|tendehar|root|rute|dravid|dravia|williamson|wiliamson|smith|smyth|sangakkara|sangakara|kallis|callis|ponting|punting|cook|kook|amla|amlah|babar|baabar/.test(n)) {
    return { id: 'anchor', label: 'Anchor', tip: 'Steady timing and builds pressure-resistant innings.' }
  }
  if (/raina|raine|yuvraj|yuvaraj|yuvi|iyer|jadeja|jadejah|lara|lera|hayden|chanderpaul|clarke|klark|pietersen|petersan|laxman|lakshman|gambhir|gambeer/.test(n)) {
    return { id: 'spin', label: 'Spin Basher', tip: 'Reads flight cleanly against spin bowling.' }
  }
  if (index <= 1) return { id: 'pp', label: 'PP Enforcer', tip: 'Sets the tempo during Powerplay overs.' }
  if (index >= 5) return { id: 'finisher', label: 'Finisher', tip: 'Strong closing-over strike rate.' }
  const h = nameHash(name) % 3
  return h === 0
    ? { id: 'anchor', label: 'Anchor', tip: 'Reliable rotation and shot selection.' }
    : h === 1
      ? { id: 'spin', label: 'Spin Basher', tip: 'Reads turn and uses feet well.' }
      : { id: 'pace', label: 'Pace Hunter', tip: 'Quick onto short and fast deliveries.' }
}

export function bowlerTrait(name = '', style = 'pf') {
  const n = String(name).toLowerCase()
  const isSpin = style === 'ob' || style === 'leg' || style === 'sla' || style === 'lws'
  if (/bumrah|boomrah|malinga|malingah|starc|stark|arshdeep|haris|nortje|archer|archar|wasim|akram|ekram|waqar|lee|lea|shoaib|aktar/.test(n)) {
    return { id: 'yorker', label: 'Yorker Spec.', tip: 'Extra bite on full and death-over lengths.' }
  }
  if (/anderson|andersan|boult|bolt|swing|bhuvneshwar|bhuvi|steyn|styne|hazlewood|hazelwood|zaheer|zahir|khan|khann|pollock|vaas|broad|brode|shaheen/.test(n)) {
    return { id: 'swing', label: 'Swing Master', tip: 'Generates late air movement in humid skies.' }
  }
  if (isSpin || /warne|worn|murali|murli|rashid|rashed|ashwin|ashvin|kuldeep|zampa|lyon|narine|chahal|harbhajan|harbajan|kumble|kumblay|jadeja|jadejah|tah|shamsi/.test(n)) {
    return { id: 'spinwiz', label: 'Spin Wizard', tip: 'Extracts extra dip and sharp turn.' }
  }
  return nameHash(name) % 2 === 0
    ? { id: 'death', label: 'Death Bowler', tip: 'Holds tight lines under late-innings pressure.' }
    : { id: 'enforcer', label: 'Enforcer', tip: 'Builds dots quickly with hard lengths.' }
}

export function pressureLabel(pressure = 0) {
  const p = Math.max(0, Math.min(100, Math.round(pressure)))
  if (p >= 75) return 'ON EDGE'
  if (p >= 50) return 'SQUEEZED'
  if (p >= 25) return 'TIGHT'
  return ''
}

// D/L-inspired resource curve for optional rain-shortened limited-overs target revisions.
export function dlsResourcePct(ballsLeft, wicketsLost = 0) {
  const b = Math.max(0, ballsLeft)
  const w = Math.max(0, Math.min(10, wicketsLost))
  const wFactor = Math.max(0.08, 1 - Math.pow(w / 10, 1.38))
  const bFactor = 1 - Math.exp(-b / 78)
  return Math.round(Math.min(100, wFactor * (bFactor / (1 - Math.exp(-300 / 78))) * 100) * 10) / 10
}

export function dlsParTarget(firstScore, origBalls, reducedBalls, wicketsLost = 0) {
  const orig = Math.max(6, origBalls)
  const red = Math.max(6, Math.min(orig, reducedBalls))
  const rOrig = Math.max(1, dlsResourcePct(orig, 0))
  const rRed = dlsResourcePct(red, wicketsLost)
  return Math.max(1, Math.floor((Math.max(0, firstScore) * rRed) / rOrig) + 1)
}
