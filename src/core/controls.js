// Logical slots follow the original layout. Context-sensitive shortcuts
// (drive / release / catch, for example) move together.
export const groups = {
  Batting: {
    KeyS:'Drive / release / catch', Space:'Time shot / dive', KeyQ:'Footwork',
    Minus:'Less power', Equal:'More power', KeyL:'Loft', KeyW:'Defend / review',
    KeyB:'Defend (alternate)', KeyZ:'Shuffle left', KeyX:'Shuffle right',
    KeyE:'Scoop', KeyT:'Helicopter', KeyY:'Reverse sweep', KeyU:'Uppercut',
  },
  'Movement and fielding': {
    ArrowLeft:'Aim left', ArrowRight:'Aim right', ArrowUp:'Aim up / keeper',
    ArrowDown:'Aim down / bowler', KeyD:'Advance / run', KeyA:'Cancel run',
    KeyJ:'Stride', KeyF:'Choose bowler', KeyO:'Switch side', KeyV:'Field preset', KeyG:'Edit field',
  },
  'Shot and delivery presets': Object.fromEntries(
    ['Drive','Loft','Defend','Advance','Scoop','Helicopter','Reverse','Uppercut']
      .map((name,i) => ['Digit' + (i+1), name + ' / ball ' + (i+1)])),
  Match: {Enter:'Start / continue', KeyR:'Replay / review', KeyP:'Pause', KeyC:'Camera', KeyM:'Sound', KeyN:'Commentary'},
}
const slots = Object.keys(Object.assign({}, ...Object.values(groups)))
export const defaults = () => Object.fromEntries(slots.map(code => [code,code]))
const names = {
  ArrowLeft:'←', ArrowRight:'→', ArrowUp:'↑', ArrowDown:'↓', Minus:'−', Equal:'=',
  BracketLeft:'[', BracketRight:']', Backslash:'\\', Comma:',', Period:'.', Slash:'/',
  Semicolon:';', Quote:"'", Backquote:'`', Space:'Space', Enter:'Enter',
}
export const allowed = code => typeof code === 'string' && (Object.hasOwn(names,code) || /^(Key[A-Z]|Digit\d|Numpad\d)$/.test(code))
export const keyName = code => names[code] ?? code.replace(/^(Key|Digit)/,'').replace('Numpad','Num ')
export function bindings(saved) {
  if (!saved || slots.some(k => !allowed(saved[k])) || new Set(slots.map(k => saved[k])).size !== slots.length) return defaults()
  return Object.fromEntries(slots.map(k => [k,saved[k]]))
}
export function remap(keys,slot,code) {
  if (!slots.includes(slot) || !allowed(code)) return keys
  const other = slots.find(k => keys[k] === code)
  const next = {...keys}
  if (other) next[other] = keys[slot]
  next[slot] = code
  return next
}
export function logicalKey(keys,code) {
  if (!allowed(code)) return code
  return slots.find(k => keys[k] === code) || ''
}
export function hint(keys, text) {
  if (text === '1-8') return slots.some(k => k.startsWith('Digit') && keys[k] !== k) ? 'Presets' : text
  return String(text).replace(/\b(?:[A-Z1-8]|Space|Enter)\b/g, label => {
    const slot = /^[1-8]$/.test(label) ? 'Digit'+label : label.length===1 ? 'Key'+label : label
    return keys[slot] ? keyName(keys[slot]) : label
  })
}

export function footChoice(foot, purist) {
  return foot === 'front' ? 'back' : foot === 'back' && !purist ? 'auto' : 'front'
}

export function flightDuration(seconds, batting, level, purist) {
  return seconds * (batting ? purist ? 1 : [2.22,1.72,1.27][level] : 1.4)
}
