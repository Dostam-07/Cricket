import keys from './buttons.json' with {type:'json'}
// W3C standard layout. Reuse the supplied port's S/D/A/W and shoulder assignments.
let previous=new Set()
export function pollPads(){
 if(!navigator.getGamepads)return
 let pad
 try{pad=Array.from(navigator.getGamepads()).find(p=>p?.mapping==='standard')}catch{return}
 const down=new Set()
 if(pad){
  for(const k of ['ShiftLeft','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyS','KeyD','KeyA','KeyW','Digit1','Digit3','KeyP'])if(pad.buttons[keys[k]]?.pressed)down.add(k)
  if(pad.buttons[keys.AltLeft]?.pressed)down.add('Digit2')
  if(pad.buttons[10]?.pressed)down.add('Minus')
  if(pad.buttons[11]?.pressed)down.add('Equal')
  const [x,y]=pad.axes
  if(Math.abs(x)>.46)down.add(x>0?'ArrowRight':'ArrowLeft')
  if(Math.abs(y)>.46)down.add(y>0?'ArrowDown':'ArrowUp')
 }
 function send(code,type){
  const event=new KeyboardEvent(type,{code,bubbles:true,shiftKey:down.has('ShiftLeft')})
  event.gamepadInput=true
  window.dispatchEvent(event)
 }
 for(const k of previous)if(!down.has(k))send(k,'keyup')
 for(const k of down)if(!previous.has(k))send(k,'keydown')
 previous=down
}
