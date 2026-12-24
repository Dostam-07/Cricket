// Keep the original XI indices for scoring. Selecting a player already
// nominated for another slot swaps the two, just like the XI editor.
export function superOverHud(plan, match, team, mode, modal, start) {
  const bat = team(plan.side), bowl = team(1 - plan.side)
  const canPick = side => mode === 'local' || (mode === 'cpu' && side === 0)
  const order = plan.batters.slice(0,3)
  const chase = plan.target > 0
  const title = 'Super Over ' + plan.round
  const previous = match.at(-1)
  const score = a => '<span>' + team(a.side).code + ' <b>' + a.score + '/' + a.wickets + '</b></span>'
  const line = chase
    ? score(previous) + '<em>Target</em><span>' + bat.code + ' <b>' + plan.target + '</b></span>'
    : score(match.at(-2)) + '<em>Scores level</em>' + score(previous)
  const pick = (label, t, ids, selected, id, enabled) =>
    '<label><span>' + label + '</span>' + (enabled
      ? '<select id="' + id + '">' + ids.map(i => '<option value="' + i + '"' +
        (i === selected ? ' selected' : '') + '>' + t.xi[i].name + '</option>').join('') + '</select>'
      : '<strong>' + t.xi[selected].name + '</strong>') + '</label>'
  const summary = chase
    ? bat.name + ' need ' + plan.target + (plan.target === 1 ? ' run' : ' runs') + ' to win.'
    : bat.name + ' bat first. ' + bowl.name + ' will chase.'
  modal(title + (chase ? ' · Chase' : ''),
    '<section class="super-setup"><div class="super-line">' + line + '</div><p>' + summary + '</p>' +
    '<div class="super-rules"><span>6 legal balls</span><span>2 wickets</span>' +
    (mode === 'online' ? '' : '<span>1 review per side</span>') + '</div>' +
    '<h3>' + bat.code + ' batting order</h3><div class="super-picks">' +
    order.map((i,k) => pick(['Striker','Non-striker','Next in'][k], bat, plan.batters, i, 'so-bat-' + k, canPick(plan.side))).join('') +
    '</div><h3>' + bowl.code + ' bowling</h3>' +
    pick('Bowler', bowl, plan.bowlers, plan.bowlers[0], 'so-bowler', canPick(1 - plan.side)) +
    (plan.round > 1 ? '<p>Dismissed batters sit out. The last Super Over bowler must change.</p>' : '') +
    (mode === 'local' ? '<p>Pass the controls to Player ' + (plan.side + 1) + '.</p>' : '') +
    '<button class="primary" id="continue">' + (chase ? 'Start chase' : 'Start Super Over') + '</button></section>', null)
  const slot = i => document.getElementById('so-bat-' + i)
  if (canPick(plan.side)) order.forEach((_,i) => {
    slot(i).onchange = () => {
      const next = Number(slot(i).value), j = order.indexOf(next)
      if (j >= 0) {
        order[j] = order[i]
        slot(j).value = order[i]
      }
      order[i] = next
    }
  })
  document.getElementById('continue').onclick = () => {
    const select = document.getElementById('so-bowler')
    start(order, select ? Number(select.value) : plan.bowlers[0])
  }
}
