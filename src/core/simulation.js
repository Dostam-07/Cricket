import { coreRandom } from './rng.js'
// Instant CPU-vs-CPU matches for tournament rounds the player is not involved in.
import { innings, record, done, delivery, computerShot, resolve } from './cricket.js'
import { bowlOrder } from '../squads.js'
import { superOverPlan, superInnings } from './superOver.js'

export function simulateInnings(batTeam, bowlTeam, limit, target, level = 1, s = innings(0)) {
  let over = -1,
    bowler = 0,
    guard = 0
  while (!done(s, limit, target) && guard++ < limit * 3 + 120) {
    const o = Math.floor(s.balls / 6)
    if (o !== over) {
      over = o
      bowler = s.superOver ? s.bowler : bowlOrder(bowlTeam, o)
      s.bowler = bowler
    }
    const batter = batTeam.xi[s.striker]
    const d = delivery({
      mode: Math.floor(coreRandom() * 3),
      line: (coreRandom() - 0.5) * 0.61,
      length: 2 + coreRandom() * 6,
      side: coreRandom() > 0.5 ? 1 : -1,
      bowler: bowlTeam.xi[bowler],
      batter,
      conf: s.batters[s.striker].conf,
      wear: s.wear,
      freeHit: s.freeHit,
    })
    const error = (coreRandom() * 2 - 1) * 0.62
    const shot = computerShot(
      d,
      error,
      level,
      0,
      target ? ((target - s.score) * 6) / Math.max(1, limit - s.balls) : 7,
    )
    record(s, resolve(d, shot, level))
  }
  return s
}

export function simulateMatch(a, b, balls, level = 1) {
  const first = simulateInnings(a, b, balls, 0, level)
  const second = simulateInnings(b, a, balls, first.score + 1, level, innings(1))
  const match = [first, second], team = side => side ? b : a
  for (let plan; (plan = superOverPlan(match, team, balls));) {
    match.push(simulateInnings(team(plan.side), team(1 - plan.side), 6, plan.target, level, superInnings(plan)))
  }
  const chase = match.at(-1)
  const winner = team(chase.score > match.at(-2).score ? chase.side : 1 - chase.side)
  return { first, second, winner, superOvers:match.slice(2) }
}
