// Instant CPU-vs-CPU matches for tournament rounds the player is not involved in.
import { innings, record, done, delivery, computerShot, resolve } from './cricket.js'
import { bowlOrder } from './squads.js'

export function simulateInnings(batTeam, bowlTeam, limit, target, level = 1) {
  const s = innings(0)
  let over = -1,
    bowler = 0,
    guard = 0
  while (!done(s, limit, target) && guard++ < limit * 3 + 120) {
    const o = Math.floor(s.balls / 6)
    if (o !== over) {
      over = o
      bowler = bowlOrder(bowlTeam, o)
    }
    const batter = batTeam.xi[s.striker]
    const d = delivery({
      mode: Math.floor(Math.random() * 3),
      line: (Math.random() - 0.5) * 0.61,
      length: 2 + Math.random() * 6,
      side: Math.random() > 0.5 ? 1 : -1,
      bowler: bowlTeam.xi[bowler],
      batter,
      conf: s.batters[s.striker].conf,
    })
    const error = (Math.random() * 2 - 1) * 0.62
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

// Returns the winning team object. Ties go to the first side (a coin toss in effect).
export function simulateMatch(a, b, balls, level = 1) {
  const first = simulateInnings(a, b, balls, 0, level)
  const second = simulateInnings(b, a, balls, first.score + 1, level)
  return { first, second, winner: second.score > first.score ? b : a }
}
