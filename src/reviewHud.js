import { challengeSeconds, evidenceSeconds, evidenceRows } from './core/review.js'

const verdict = out => '<strong class="' + (out ? 'out' : 'safe') + '">' + (out ? 'OUT' : 'NOT OUT') + '</strong>'

export function drawReview(panel, r, code, remaining, button) {
  const offer = r.stage === 'offer', evidence = r.stage === 'evidence'
  const team = r.automatic ? 'Third umpire' : code + (offer ? ' · Player review' : ' · Review')
  const title = '<header><b>DRS</b><span>' + team + '</span><em>' + r.name + '</em></header>'
  const left = r.practice ? 'Unlimited reviews' : remaining + (remaining === 1 ? ' review left' : ' reviews left')
  const fraction = r.elapsed / (offer ? challengeSeconds : evidenceSeconds)
  const seconds = Math.max(0, Math.ceil(challengeSeconds - r.elapsed))
  const revealed = r.elapsed < 1.5 ? 0 : r.elapsed < 2.2 ? 1 : r.elapsed < 3.48 ? 2 : 3
  const key = r.stage + (evidence ? revealed : '')
  if (panel.hidden || panel.dataset.key !== key) {
    panel.hidden = false
    panel.dataset.key = key
    panel.dataset.stage = r.stage
    let body
    if (offer) {
      body = '<div class="drs-row"><div><small>On-field decision</small>' + verdict(r.field) +
        '</div><div class="drs-clock"><b></b><small>' + left + '</small></div></div>' +
        '<div class="drs-buttons">' + button('accept','Accept','Enter') + button('review','Review','R','primary') + '</div>'
    } else if (evidence) {
      body = '<div class="drs-checks">' + evidenceRows(r).map(([label,value],i) =>
        '<div><small>' + label + '</small><b class="' + (i < revealed ? 'known' : '') + '">' +
        (i < revealed ? value : i === revealed ? 'Checking…' : '—') + '</b></div>').join('') +
        '</div><div class="drs-foot"><span>' + (r.automatic ? 'Crease check' : 'On field · ' + (r.field ? 'Out' : 'Not out')) +
        '</span>' + button('skip','Show decision','Enter') + '</div>'
    } else {
      const note = r.automatic ? 'Umpire referral' : r.marginal ? 'Umpire’s Call' :
        r.changed ? 'Decision overturned' : 'Decision upheld'
      body = '<div class="drs-row"><div aria-live="polite"><small>' + note + '</small>' + verdict(r.final) +
        '</div>' + button('continue','Continue','Enter','primary') + '</div>' +
        (r.automatic ? '' : '<div class="drs-note">' + (r.practice ? left :
          (r.lost ? 'Review lost' : 'Review retained') + ' · ' + left) + '</div>')
    }
    panel.innerHTML = title + body + (offer || evidence ? '<i></i>' : '')
  }
  if (offer) panel.querySelector('.drs-clock b').textContent = seconds + 's'
  if (offer || evidence) panel.style.setProperty('--progress', Math.max(0,Math.min(1,offer ? 1-fraction : fraction)))
}
