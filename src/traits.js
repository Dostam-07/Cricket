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
  if (/dhoni|dhenier|maxwell|pandya|russell|pollard|bevan|stokes|buttler|miller|de villiers|villiers|yusuf|klasen|klaasen/.test(n)) {
    return { id: 'finisher', label: 'Finisher', tip: 'Composed under death-over chase pressure.' }
  }
  if (/sehwag|seway|gayle|head|abhishek|warner|jayasuriya|gilly|gilchrist|rohit|rohith|surya|mccullum|afridi/.test(n)) {
    return { id: 'pp', label: 'PP Enforcer', tip: 'Aggressive boundary hitter in the Powerplay.' }
  }
  if (/kohli|koli|tendulkar|tendehar|root|dravid|dravia|williamson|smith|sangakkara|kallis|ponting|punting|cook|amla|babar/.test(n)) {
    return { id: 'anchor', label: 'Anchor', tip: 'Steady timing and builds pressure-resistant innings.' }
  }
  if (/raina|yuvraj|yuvi|iyer|jadeja|lara|hayden|chanderpaul|clarke|pietersen|laxman|gambhir/.test(n)) {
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
  if (/bumrah|malinga|starc|arshdeep|haris|nortje|archer|wasim|akram|waqar|lee|shoaib/.test(n)) {
    return { id: 'yorker', label: 'Yorker Spec.', tip: 'Extra bite on full and death-over lengths.' }
  }
  if (/anderson|boult|swing|bhuvneshwar|bhuvi|steyn|hazlewood|zaheer|khan|pollock|vaas|broad|shaheen/.test(n)) {
    return { id: 'swing', label: 'Swing Master', tip: 'Generates late air movement in humid skies.' }
  }
  if (isSpin || /warne|murali|rashid|ashwin|kuldeep|zampa|lyon|narine|chahal|harbhajan|kumble|jadeja|tah|shamsi/.test(n)) {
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
