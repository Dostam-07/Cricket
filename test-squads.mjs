import test from 'node:test'
import assert from 'node:assert/strict'
import {teams,bowlOrder,orderTeam,bowlingNames} from './src/squads.js'
import {delivery} from './src/core/cricket.js'
test('the 47 archive teams have complete rosters, a keeper, bowling options and a kit',()=>{
 assert.equal(teams.length,47)
 assert.equal(teams.reduce((sum,t)=>sum+t.squad.length,0),843)
 for(const t of teams){
  assert.equal(t.xi.length,11,t.name)
  assert.equal(t.xi[t.keeper].role,'wk',t.name)
  assert.ok(t.xi.some(p=>p.name===t.captain),t.name)
  assert.ok(t.attack.length>=2)
  assert.match(t.shirt,/^data:image\/(png|webp);base64,/)
  for(const p of t.squad){
   assert.ok(['L','R'].includes(p.hand))
   assert.ok(bowlingNames[p.style])
  }
  for(let over=1;over<20;over++){
   let i=bowlOrder(t,over)
   assert.notEqual(i,bowlOrder(t,over-1))
   assert.notEqual(i,t.keeper)
  }
 }
})
test('swapping bench and XI changes the actual match participants',()=>{
 const t=structuredClone(teams[0]),reserve=t.squad[t.order[11]]
 ;[t.order[0],t.order[11]]=[t.order[11],t.order[0]]
 orderTeam(t,t.order)
 assert.equal(t.xi[0],reserve)
})
test('left-arm pace uses a mirrored release point and spinners turn both ways',()=>{
 const bowl=(style,mode)=>delivery({line:0,length:4.3,mode,bowler:{style,role:'bowl'}})
 assert.equal(bowl('pl',0).pos(0)[0],-bowl('pf',0).pos(0)[0])
 assert.ok(bowl('leg',0).at[0]>bowl('leg',2).at[0])
 assert.ok(bowl('off',0).at[0]<bowl('off',2).at[0])
 assert.ok(bowl('off',0).flight>bowl('pf',0).flight)
})
