import { coreRandom } from './rng.js'
// Cricket 07 style text commentary. Lines are chosen from pools so repeat viewings stay fresh.
const pick = (list) => list[Math.floor(coreRandom() * list.length)]

// Where did the ball go? Angles are radians: 0 is straight, positive is the off side for a right-hander.
export function direction(angle = 0, hand = 1) {
  const a = angle * hand
  const m = Math.abs(a)
  if (m < 0.3) return 'straight down the ground'
  if (a > 0) {
    if (m < 0.72) return 'through the covers'
    if (m < 1.25) return 'through point'
    return 'down towards third man'
  }
  if (m < 0.72) return 'through mid-wicket'
  if (m < 1.25) return 'square on the leg side'
  return 'down towards fine leg'
}

const PRAISE = {
  Perfect: ['Perfect timing.', 'Right out of the middle.', 'Beautifully timed.', 'Absolute textbook!'],
  Good: ['Good contact.', 'Well played.', 'Solid strike.', 'Clean bat speed.'],
  Early: ['Through the shot a touch early.', 'A little early on that one.'],
  Late: ['A fraction late.', 'Late on the stroke.'],
  'Left alone': ['Shoulders arms.'],
}

function timing(res) {
  const p = PRAISE[res.feedback] || []
  return p.length && coreRandom() < 0.55 ? pick(p) + ' ' : ''
}

// Build the post-delivery commentary from the live match state.
export function describe({ res, shot, ball, batter, bowler, target, needed }) {
  const hand = shot && shot.angle !== undefined ? Math.sign(shot.angle || 1) : 1
  const dir = shot && shot.angle !== undefined ? direction(shot.angle, hand) : 'into the off side'
  const stroke = res.stroke ? res.stroke.toLowerCase() : ''
  const bowl = ball ? ball.label : ''

  if (res.noBall) {
    return {
      headline: res.runs >= 4 ? 'NO BALL · ' + (res.runs === 6 ? 'SIX!' : 'FOUR!') : 'NO BALL!',
      line: pick([
        bowler + ' oversteps the popping crease! No ball called, and a Free Hit is coming up.',
        'Huge overstep from ' + bowler + '! Siren sounds for a no ball — Free Hit next delivery.',
        'That is a front-foot no ball. Extra run and a Free Hit awarded to ' + batter + '!',
      ]),
    }
  }

  if (res.wide) {
    return {
      headline: 'WIDE',
      line: pick([
        'Sprayed wide down the leg side. The umpire stretches his arms.',
        'Too far outside off, that is called a wide.',
        'The umpire is not happy with that line. Wide ball.',
      ]),
    }
  }

  if (res.out === 'Bowled') {
    return {
      headline: 'BOWLED!',
      line: pick([
        'Timber! ' + bowler + ' knocks over ' + batter + '. The stumps are shattered!',
        'Through the gate! ' + batter + ' swings and misses, and the bails are off.',
        'Clean bowled! What a delivery from ' + bowler + '.',
      ]),
    }
  }

  if (res.keeperAppeal) {
    return res.out
      ? {headline:'CAUGHT BEHIND!',line:batter + ' is given out caught behind off ' + bowler + '.'}
      : {headline:'NOT OUT',line:'The keeper takes it, but the appeal is turned down. No run.'}
  }
  if (res.out === 'Caught') {
    return {
      headline: res.diving ? 'DIVING CATCH!' : 'CAUGHT!',
      line: res.diving
        ? pick([
            'What a screamer! A full-length diving catch ' + dir + ' sends ' + batter + ' packing!',
            'Sensational fielding! Plucked out of thin air on the dive. ' + batter + ' has to go.',
          ])
        : pick([
            'Caught! ' + batter + ' could not keep it down and it is taken ' + dir + '.',
            'Straight to the fielder! A simple catch and ' + batter + ' has to go.',
            'Up in the air... and taken! ' + bowler + ' gets the breakthrough.',
          ]),
    }
  }

  if (res.out === 'Lbw') {
    return {
      headline: 'LBW!',
      line: pick([
        'Howzat! The finger goes up — ' + batter + ' is trapped in front by ' + bowler + '.',
        'Plumb in front! ' + batter + ' missed it and the umpire had no doubt.',
        'Up goes the finger! LBW for ' + bowler + ', and ' + batter + ' has to walk.',
      ]),
    }
  }

  if (res.out === 'Stumped') {
    return {
      headline: 'STUMPED!',
      line: pick([
        'Stumped! ' + batter + ' danced down the track, missed it and the keeper did the rest.',
        'Out of the crease and out of luck! Smart work behind the stumps and ' + batter + ' is gone.',
        'Beaten in flight and stranded! The bails are whipped off. Stumped.',
      ]),
    }
  }

  if (res.stumpMissed) {
    return {
      headline: 'MISSED STUMPING!',
      line: pick([
        'Fumbled behind the stumps! ' + batter + ' scrambles back into the crease with a sigh of relief.',
        'Big reprieve! The keeper could not whip the bails off in time and ' + batter + ' survives.',
        'A missed stumping chance! ' + batter + ' stepped out and somehow gets away with it.',
      ]),
    }
  }

  if (res.out === 'Run out') {
    return {
      headline: 'RUN OUT!',
      line: pick([
        'Run out! A terrible mix-up and ' + batter + ' has to go.',
        'Direct hit! ' + batter + ' is short of the crease. Brilliant fielding.',
        'No way back for ' + batter + '. Run out by a yard.',
      ]),
    }
  }

  if (res.byes && !res.out) {
    return {
      headline: res.runs >= 4 ? 'FOUR BYES!' : res.runs ? res.runs + (res.runs === 1 ? ' BYE' : ' BYES') : 'DOT BALL',
      line: res.runs >= 4
        ? pick([
            'Past the keeper and all the way to the rope! Four byes!',
            'No chance for the keeper there — beats the gloves and races away for four byes!',
          ])
        : pick([
            'Beats the keeper and they sneak ' + (res.runs === 1 ? 'a bye' : res.runs + ' byes') + '!',
            'Misjudged behind the stumps, and the batters run ' + (res.runs === 1 ? 'a bye' : res.runs + ' byes') + '.',
          ]),
    }
  }

  if (res.contact === 'pad') {
    return { headline:'NOT OUT', line:'Off the pad and down in front. No run.' }
  }
  if (res.miss) {
    return {
      headline: 'DOT BALL',
      line: pick([
        'Swing and a miss! ' + batter + ' is beaten all ends up.',
        'Left alone. The ball goes through to the keeper.',
        'Played and missed. ' + bowl + ' from ' + bowler + ' skids past the outside edge.',
      ]),
    }
  }

  const droppedNote = res.dropped ? 'DROPPED! A costly chance goes down. ' : ''
  const overthrowNote = res.overthrow
    ? res.overthrowBoundary
      ? ' Overthrow to the boundary for four more!'
      : ' Wild throw — an overthrow allows an extra run!'
    : ''

  if (res.overthrowBoundary) {
    return {
      headline: 'OVERTHROW · ' + res.runs + '!',
      line: droppedNote + pick([
        'The return misses the stumps and reaches the rope! ' + res.runs + ' runs in total.',
        'Chaos in the field! An overthrow gifts the batters ' + res.runs + ' runs.',
      ]),
    }
  }

  if (res.dropped) {
    return {
      headline: 'DROPPED! ' + res.runs + (res.runs === 1 ? ' RUN' : ' RUNS'),
      line: droppedNote + batter + ' survives and they scamper through for ' + res.runs + (res.runs === 1 ? ' run!' : ' runs!'),
    }
  }

  const q = res.quality || 0
  const timingLine = timing(res)
  const edgeNote = res.edged ? 'Thick outside edge! ' : ''
  const diveNote = (res.diving ? ' Brilliant diving stop saves runs!' : '') + overthrowNote

  if (res.runs === 6) {
    return {
      headline: 'SIX!',
      line:
        timingLine +
        pick([
          'Maximum! ' + batter + ' gets underneath it and sends it sailing ' + dir + ' into the crowd!',
          'Out of the ground! ' + bowler + ' is dispatched over the ropes.',
          'That is enormous! ' + batter + ' launches the ' + stroke + ' for six.',
        ]),
    }
  }

  if (res.runs === 4) {
    return {
      headline: 'FOUR!',
      line:
        edgeNote +
        timingLine +
        pick([
          'Four! ' + batter + ' finds the gap ' + dir + ' and the ball beats the fielder to the rope.',
          'Cracked away! ' + batter + ' pierces the field with a fine ' + (stroke || 'drive') + '.',
          'Races away! A ' + (stroke || 'stroke') + ' ' + dir + ' and it is four runs.',
          'Great shot! ' + batter + ' threads the off side field for four.',
        ]),
    }
  }

  if (res.runs === 3) {
    return {
      headline: 'THREE',
      line: pick([
        'Placed ' + dir + ', and they run hard to come back for three.',
        'Good running! ' + batter + ' picks up three.',
      ]) + diveNote,
    }
  }

  if (res.runs === 2) {
    return {
      headline: 'TWO',
      line: pick([
        'Nudged ' + dir + ' and they come back for two.',
        'Two runs! Good placement from ' + batter + '.',
        'They turn for the second and make it comfortably.',
      ]) + diveNote,
    }
  }

  if (res.runs === 1) {
    return {
      headline: '1 RUN',
      line:
        edgeNote +
        pick([
          'Pushed ' + dir + ' for a single.',
          'Quick single for ' + batter + '.',
          'Just a single. Good fielding keeps it to one.',
          (timingLine || 'Good contact. ') + 'They pick up one.',
        ]) +
        diveNote,
    }
  }

  return {
    headline: 'DOT BALL',
    line:
      edgeNote +
      (q > 0.6
        ? timingLine + 'Straight to the fielder ' + dir + '. No run.' + diveNote
        : pick([
            'No run. ' + bowler + ' keeps it tight.',
            'Straight to the fielder ' + dir + '.',
            'Dot ball. Good pressure from ' + bowler + '.',
            'Defended solidly back to the bowler.',
          ]) + diveNote),
  }
}

// Short pre-delivery line reacting dynamically to live match progress.
export function buildUp({
  batter,
  bowler,
  overs,
  score,
  target,
  needed,
  ballsLeft,
  freeHit,
  balls = 0,
  wickets = 0,
  batterRuns = 0,
  history = [],
  ruleLabel = '',
  ruleChanged = false,
  newOver = false,
  venue = '',
  teamName = '',
}) {
  if (freeHit) {
    return `FREE HIT! ${batter} has a license to swing against ${bowler}!`
  }
  const lastTwo = history.slice(-2)
  if (lastTwo.length === 2 && lastTwo[0] === 'W' && lastTwo[1] === 'W') {
    return `Hat-trick ball! ${bowler} is on a hat-trick against ${batter}.`
  }
  if (balls === 0 && !target) {
    return venue && teamName
      ? `Welcome to ${venue}. ${teamName} start their innings with ${batter} facing ${bowler}.`
      : `First ball of the match! ${bowler} runs in to ${batter}.`
  }
  if (ruleChanged && ruleLabel) {
    return `${ruleLabel} begins now! Field adjusts as ${bowler} prepares to bowl to ${batter}.`
  }
  if (batterRuns >= 44 && batterRuns < 50) {
    return `${batter} is on ${batterRuns}, just ${50 - batterRuns} away from a half-century!`
  }
  if (batterRuns >= 94 && batterRuns < 100) {
    return `${batter} moves to ${batterRuns}, closing in on a brilliant century!`
  }
  if (lastTwo.length === 2 && lastTwo.every((x) => x === 4 || x === 6)) {
    return `Back-to-back boundaries! ${batter} has ${bowler} under real pressure.`
  }
  if (target && needed === 1) {
    return `Scores are level! Just one run needed to win, ${batter} on strike.`
  }
  if (target && ballsLeft <= 12 && needed > 0) {
    return `Down to the wire! ${needed} needed from ${ballsLeft} balls. ${bowler} to ${batter}.`
  }
  if (target) {
    return pick([
      `${batter} on strike. ${needed} needed from ${ballsLeft}.`,
      `${bowler} runs in to ${batter}. ${needed} to win from ${ballsLeft} balls.`,
      `Pressure ball. ${bowler} to ${batter}.`,
    ])
  }
  if (wickets >= 3 && history.at(-1) === 'W') {
    return `Another wicket falls! ${teamName || 'The batting side'} ${score}, new batter ${batter} walks in.`
  }
  if (newOver) {
    return `New over coming up. ${bowler} into the attack to ${batter}, score ${score} after ${overs}.`
  }
  return pick([
    `${bowler} to ${batter}. ${score} after ${overs}.`,
    `${batter} facing ${bowler}.`,
    `Here comes ${bowler} to ${batter}.`,
  ])
}

// Match-progress announcements for toss, over summaries, innings break, and finish.
export function announceToss({ venue, winner, decision, battingTeam }) {
  return `Welcome to ${venue}. ${winner} won the toss and chose to ${decision} first. ${battingTeam} will bat.`
}

export function announceBreak({ battingTeam, score, wickets, chasingTeam, target, balls }) {
  return `End of the innings. ${battingTeam} finish on ${score} for ${wickets}. ${chasingTeam} need ${target} runs from ${balls} balls to win.`
}

export function announceResult({ line, potm }) {
  return potm
    ? `${line} Player of the match is ${potm.name}, scoring ${potm.runs} off ${potm.balls} balls.`
    : line
}

// Milestone call out (50 / 100).
export function milestone(name, runs) {
  return runs >= 100
    ? `CENTURY! What an innings from ${name}. Three figures at last!`
    : `FIFTY! A superb half-century for ${name}.`
}
