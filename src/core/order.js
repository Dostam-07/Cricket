// Pure bowling rotation helper extracted from squads.js so src/core/ has zero external imports.
export const isPace = (p) => ['pf', 'pl'].includes(p.style)

export function bowlOrder(t, over) {
  const list = t.attack.slice(0, 5)
  const quick = list.filter((i) => isPace(t.xi[i]))
  const spin = list.filter((i) => !isPace(t.xi[i]))
  const cycle = [quick[0], spin[0], ...quick.slice(1), ...spin.slice(1)].filter((i) => i !== undefined)
  return cycle[over % cycle.length]
}
