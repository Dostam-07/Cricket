import packs from './squads.json' with {type:'json'}
import {teams as original} from './core/data.js'
import { parodyName } from './core/parody.js'

export const bowlingNames={pf:'Right-arm pace',pl:'Left-arm pace',sla:'Left-arm orthodox',leg:'Leg spin',off:'Off spin',lws:'Left-arm wrist spin','-':'—'}
export const roles={bat:'Batter',bowl:'Bowler',ar:'All-rounder',wk:'Keeper'}
export const isPace=p=>['pf','pl'].includes(p.style)
export function xiOrder(squad,captain){
 const choices=new Set()
 const add=(test,n)=>{for(const [i,p] of squad.entries())if(test(p)&&!choices.has(i)&&choices.size<11){choices.add(i);if(!--n)break}}
 add(p=>p.name===captain,1)
 if(![...choices].some(i=>squad[i].role==='wk'))add(p=>p.role==='wk',1)
 add(p=>p.role==='bowl'&&isPace(p),2)
 add(p=>p.role==='bowl'&&!isPace(p),1)
 add(p=>p.role==='ar',1)
 add(p=>p.role==='bowl'&&p.star,1)
 add(p=>true,11)
 const eleven=[...choices].sort((a,b)=>a-b)
 return eleven.concat(squad.map((_,i)=>i).filter(i=>!choices.has(i)))
}
export function orderTeam(t,order){
 t.order=[...order]
 t.xi=order.slice(0,11).map(i=>t.squad[i])
 const surnames=t.xi.map(p=>p.name.split(/[. ]/).at(-1))
 t.players=t.xi.map((p,i)=>surnames.filter(n=>n===surnames[i]).length>1?p.name[0]+'. '+surnames[i]:surnames[i])
 t.keeper=Math.max(0,t.xi.findIndex(p=>p.role==='wk'))
 t.attack=t.xi.map((p,i)=>i).filter(i=>t.xi[i].style!=='-'&&i!==t.keeper)
 const rank=i=>{let p=t.xi[i]; return (p.role==='bowl'?10:p.role==='ar'?5:0)+Number(p.star)*2+Number(isPace(p))}
 t.attack.sort((i,j)=>rank(j)-rank(i))
 return t
}
export const teams=packs.map(p=>{
 const old=original.find(t=>t.name===p.name)
 let kit=parseInt(p.colour.slice(1),16),accent=parseInt(p.trim.slice(1),16)
 if(p.category==='Cup 2011'){
  kit=({IND:0x238de1,SL:0x193d95,AUS:0xf1c327,PAK:0x288f44,NZ:0x222226,ENG:0x163275,SA:0x007050,WI:0x7d1638,BAN:0x006640,IRE:0x83c63e,CAN:0xc1182d,NED:0xf47724,ZIM:0xda2430})[p.code]??kit
 }
 const light=((kit>>16)*.3+((kit>>8)&255)*.6+(kit&255)*.1)>165
 const fallback='<span class="flag badge" style="background:'+p.colour+';border-bottom:3px solid '+p.trim+';color:'+(light?'#101d29':'white')+'">'+p.code+'</span>'
 const crest=p.badge?'<span class="flag crest"><img alt="" src="'+p.badge+'"></span>':null
 const oldCup=p.category==='Cup 2011'
 const parodiedSquad = p.squad.map(pl => ({ ...pl, name: parodyName(pl.name) }))
 const parodiedCaptain = parodyName(p.captain)
 const flag=(oldCup&&old?.flag)||crest||old?.flag||fallback
 return orderTeam({...p,squad:parodiedSquad,captain:parodiedCaptain,kit,flag,accent,pants:kit,skin:old?.skin||[0xb1704c,0x915634,0xdfa17a,0x87502f],helmet:old?.helmet||0x132644,print:light?'#102343':'#ffffff',oldCup},xiOrder(parodiedSquad,parodiedCaptain))
})
export function bowlOrder(t,over){
 const list=t.attack.slice(0,5)
 const quick=list.filter(i=>isPace(t.xi[i]))
 const spin=list.filter(i=>!isPace(t.xi[i]))
 const cycle=[quick[0],spin[0],...quick.slice(1),...spin.slice(1)].filter(i=>i!==undefined)
 return cycle[over%cycle.length]
}
export function selectionScreen(t,modal,close,save){
 let order=[...t.order],marked=-1
 function draw(){
  const top=document.getElementById('panel').scrollTop
  const entries=order.map((i,k)=>{
   const p=t.squad[i]
   return (k===11?'<div class="bench">RESERVES</div>':'')+'<button class="selection '+(k===marked?'marked':'')+'" data-row="'+k+'"><b>'+(k<11?k+1:'–')+'</b><span>'+p.name+(p.name===t.captain?' (c)':'')+'<small>'+roles[p.role]+' · '+(p.hand==='L'?'LHB':'RHB')+(p.style==='-'?'':' · '+bowlingNames[p.style])+'</small></span><i>'+(k===marked?'✓':'⇅')+'</i></button>'
  }).join('')
  modal('Playing XI','<h3>'+t.name+' · '+t.category+'</h3><p>Select two players to swap their places. The first eleven play, in batting order.</p><div class="orders">'+entries+'</div><div class="savebar"><span id="warning"></span><button class="primary" id="commit">Confirm XI</button><button class="text" id="resetXI">Reset order</button></div>',close)
  const panel=document.getElementById('panel')
  panel.scrollTop=top
  panel.querySelectorAll('[data-row]').forEach(b=>b.onclick=()=>{
   let k=+b.dataset.row
   if(marked<0)marked=k
   else{ [order[marked],order[k]]=[order[k],order[marked]];marked=-1 }
   draw()
  })
  document.getElementById('commit').onclick=()=>{
   const xi=order.slice(0,11).map(i=>t.squad[i])
   if(!xi.some(p=>p.role==='wk')||xi.filter(p=>p.style!=='-'&&p.role!=='wk').length<2){
    document.getElementById('warning').textContent='Pick a keeper and at least two bowling options.'
    return
   }
   orderTeam(t,order);save('xi-'+t.id,order);close()
  }
  document.getElementById('resetXI').onclick=()=>{order=xiOrder(t.squad,t.captain);marked=-1;draw()}
 }
 draw()
}
