import { done, innings } from './cricket.js'

// A completed pair is followed by another pair only when the scores are
// level. The previous chasing team opens the new round.
export function superOverPlan(match, team, limit) {
  const last = match.at(-1)
  if (match.length < 2 || !done(last, limit, 0) || (match.length > 2 && !last.superOver)) return null
  const chasing = match.length % 2 === 1
  if (!chasing && last.score !== match.at(-2).score) return null
  const side = chasing ? 1 - last.side : last.side
  const prior = match.filter(a => a.superOver && a.side === side)
  const previousBowler = prior.at(-1)?.bowler
  const bowlers = team(1 - side).attack.filter(i => i !== previousBowler)
  const dismissed = new Set(prior.flatMap(a => a.fow.map(f => f.batter)))
  const batters = team(side).xi.map((_, i) => i).filter(i => !dismissed.has(i))
  // Extremely long ties can exhaust a fixed XI. Restore only the earliest
  // dismissals needed to keep three distinct batting slots playable.
  for (const i of dismissed) {
    if (batters.length >= 3) break
    batters.push(i)
  }
  return {
    side, round:Math.floor(match.length / 2), target:chasing ? last.score + 1 : 0,
    regulationLimit:last.regulationLimit ?? limit, previousBowler, batters, bowlers,
    wear:last.wear,
  }
}

export function superInnings(plan, order = plan.batters.slice(0,3), bowler = plan.bowlers[0]) {
  if (order.length !== 3 || new Set(order).size !== 3 || !order.every(i => plan.batters.includes(i)) ||
      !plan.bowlers.includes(bowler)) throw new Error('Invalid Super Over selection')
  return {
    ...innings(plan.side), superOver:plan.round, regulationLimit:plan.regulationLimit,
    reviews:[1,1], wear:plan.wear ?? 0, over:0, previousBowler:plan.previousBowler, bowler,
    striker:order[0], partner:order[1], reserve:order[2],
  }
}
