import { groups, allowed, defaults, keyName, remap } from './core/controls.js'

export function controlMenu(modal, keys, purist, inPlay, commit, back) {
  const rows = Object.entries(groups).map(([group,items]) =>
    '<h3>' + group + '</h3><div class="bind-grid">' +
    Object.entries(items).map(([code,label]) =>
      '<button type="button" data-bind="' + code + '"><span>' + label + '</span><kbd></kbd></button>').join('') +
    '</div>').join('')
  let waiting = null
  const done = () => {
    window.removeEventListener('keydown', listen, true)
    back()
  }
  modal('Controls',
    '<section id="controls-menu"><label class="purist-toggle"><span><b>Purist mode</b>' +
    '<small>Real-time batting, manual footwork and no timing or shot guides. Bowling uses the stride animation.' +
    (inPlay ? ' Mode changes apply next ball.' : '') + '</small></span>' +
    '<input type="checkbox" id="purist" ' + (purist ? 'checked' : '') + '></label>' +
    '<p>Set power before contact. A softer stroke gives you more time. Above 100%, mistiming is more likely to produce an edge.</p>' +
    '<div class="bind-info" role="status"></div>' + rows +
    '<div class="bind-actions"><button class="secondary" id="reset-keys">Reset keys</button>' +
    '<button class="primary" id="save-keys">Save controls</button></div></section>', done)
  const root = document.getElementById('controls-menu')
  const buttons = root.querySelectorAll('[data-bind]')
  const status = root.querySelector('.bind-info')
  function paint(message) {
    for (const b of buttons) {
      b.classList.toggle('listening', b === waiting)
      b.querySelector('kbd').textContent = b === waiting ? 'Press key' : keyName(keys[b.dataset.bind])
    }
    status.textContent = message || 'Choose an action, then press a key. Occupied keys swap. Esc cancels.'
  }
  function listen(e) {
    if (!waiting) {
      if (e.code === 'Escape') { e.stopImmediatePropagation(); done() }
      else if (e.target.tagName !== 'BUTTON' || !['Enter','Space'].includes(e.code)) e.stopImmediatePropagation()
      return
    }
    e.stopImmediatePropagation()
    e.preventDefault()
    if (e.repeat) return
    if (e.code === 'Escape') { waiting = null; paint(); return }
    if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey || !allowed(e.code)) {
      paint('Use a single letter, number, arrow, punctuation key, Space or Enter.')
      return
    }
    const slot = waiting.dataset.bind
    const other = [...buttons].find(b => b !== waiting && keys[b.dataset.bind] === e.code)
    keys = remap(keys,slot,e.code)
    waiting = null
    paint(other ? 'Swapped with ' + other.firstElementChild.textContent + '. Save to apply.' : 'Key assigned. Save to apply.')
  }
  for (const b of buttons) b.onclick = () => {
    waiting = b === waiting ? null : b
    paint(waiting ? 'Listening for ' + waiting.firstElementChild.textContent + '. Esc cancels.' : '')
  }
  root.querySelector('#reset-keys').onclick = () => { keys = defaults(); waiting = null; paint('Default keys restored. Save to apply.') }
  root.querySelector('#save-keys').onclick = () => {
    commit(keys,root.querySelector('#purist').checked)
    done()
  }
  paint()
  window.addEventListener('keydown', listen, true)
}
