import { ballRadius, halfWidth, inLine } from './physics.js'

export const challengeSeconds = 8
export const evidenceSeconds = 4.2
const names = { Lbw:'LBW', Caught:'Caught behind', 'Run out':'Run out', Stumped:'Stumping' }

// The umpire has an imperfect view. Only the initial judgement uses this
// estimate. The third umpire always consults the recorded delivery.
export function appealFor(ball, shot, result, runner) {
  if (result.out === 'Run out' || result.closeReturn) {
    if (!runner || Math.min(runner.fraction, 1-runner.fraction) > 0.1) return null
    const short = result.out === 'Run out'
    return {kind:'Run out', automatic:true, field:short, actual:short}
  }
  if (!shot || ball.noBall || ball.freeHit || result.wide || result.byes || result.dropped) return null
  if (result.out === 'Stumped') return {kind:result.out, automatic:true, field:true, actual:true}
  const h = result.hawkEye
  const sight = Math.sin(shot.t*157 + ball.bounce*31 + ball.x*83)
  if (result.contact === 'pad' && h) {
    const impact = inLine(h.impactX)
    const actual = h.inLine && impact && h.hitting
    const marginal = actual && (Math.abs(h.impactX) > halfWidth ||
      Math.abs(h.stumpsX) > halfWidth || h.stumpsY > 0.75)
    const projected = Math.max(Math.abs(h.stumpsX)-halfWidth, h.stumpsY-0.75)
    const field = h.inLine && Math.abs(h.impactX) < halfWidth + ballRadius + 0.051*sight &&
      projected < ballRadius + 0.05*sight
    return {kind:'Lbw', field, actual, marginal, impact, h}
  }
  const edge = result.out === 'Caught' && result.fielder === 0 && result.edged
  const beaten = result.miss && !result.out && result.keeperTime && Math.abs(ball.at[0]) < 0.7 &&
    Math.abs(shot.t - 0.915) < 0.36
  if (!edge && !beaten) return null
  return {kind:'Caught', actual:edge, field:edge ? sight > -0.8 : sight > 0.96}
}

export function startReview(call, innings, human, local, practice) {
  const side = call.field ? innings.side : 1-innings.side
  const remaining = innings.reviews[side]
  const player = practice || local || side === human
  const available = practice || remaining > 0
  const cpu = !player && !call.automatic && available &&
    (call.kind === 'Caught' ? call.actual !== call.field : call.h.inLine && call.impact &&
      Math.abs(call.h.stumpsX) < 0.18 && call.h.stumpsY < 0.81)
  const stage = call.automatic || cpu ? 'evidence' : player && available ? 'offer' : 'accept'
  return {...call, side, stage, elapsed:0, name:names[call.kind], practice}
}

// The only debit point. On a stand, the field decision remains binding.
export function decideReview(review, innings, result) {
  if (review.decided) return
  review.decided = true
  const challenged = review.stage === 'evidence'
  const final = challenged && !review.marginal ? review.actual : review.field
  review.changed = final !== review.field
  review.lost = challenged && !review.automatic && !review.changed && !review.marginal
  if (review.lost && !review.practice) innings.reviews[review.side] = Math.max(0, innings.reviews[review.side]-1)
  result.out = final ? review.kind : ''
  if (review.kind === 'Caught') result.keeperAppeal = true
  review.final = final
  if (challenged) {
    review.stage = 'verdict'
    review.elapsed = 0
    result.review = review.automatic ? 'Third umpire' : review.marginal ? "Umpire’s Call" :
      review.changed ? 'Decision overturned' : 'Decision upheld'
  }
}

// Read a second playhead against the existing transform tape without
// advancing the live delivery, catch inputs, runners, score or sound.
export function reviewFrame(g) {
  const r = g.review
  if (!r || r.stage === 'offer') return g
  const t = r.stage === 'verdict' ? evidenceSeconds : r.elapsed
  const end = g.res.wicketTime ?? g.res.duration
  const crease = r.automatic
  const flight = !crease && t < 2.1
  const progress = flight ? 0.22 + 0.78*t/2.1 : 1
  const post = crease ? Math.max(0,end - 0.64 + Math.min(1,t/3.45)*0.70) :
    Math.max(0,t-2.1) * (r.kind === 'Lbw' ? 0.32 : 0.16)
  return {...g, phase:flight ? 'flight' : 'hit', replay:true, progress, post:Math.min(post,g.res.duration), actionTime:post,
    bounced:!flight || g.delivery.pos(progress)[2] >= g.delivery.bounce,
    reviewing:r.kind, time:g.time, shot:g.savedShot}
}

export function evidenceRows(r) {
  if (r.kind === 'Lbw') return [
    ['Pitching', r.h.inLine ? Math.abs(r.h.pitchX) <= halfWidth ? 'In line' : 'Outside off' : 'Outside leg'],
    ['Impact', !r.impact ? 'Outside' : Math.abs(r.h.impactX)>halfWidth ? 'Clipping' : 'In line'],
    ['Wickets', !r.h.hitting ? 'Missing' : Math.abs(r.h.stumpsX)>halfWidth || r.h.stumpsY>0.75 ? 'Clipping' : 'Hitting'],
  ]
  if (r.kind === 'Caught') return [['Delivery','Legal'],['Bat contact',r.actual ? 'Edge' : 'No edge'],['Keeper','Collected']]
  return [['Replay','Side on'],['Wicket','Broken'],['Batter', r.actual ? 'Short' : 'Safe']]
}
