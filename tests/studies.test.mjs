import {test} from 'node:test'
import assert from 'node:assert/strict'
import {round,random,hz} from '../playtest/experiments/round.mjs'
import social from '../playtest/experiments/social/index.mjs'
import atelier from '../playtest/experiments/atelier/index.mjs'
import signal from '../playtest/experiments/signal/index.mjs'
import {notes} from '../playtest/experiments/catalog.mjs'

const all=[...social,...atelier,...signal]
const ids=Array.from({length:8},(_,i)=>'429496720'+i+'-429496720'+i)
const game=id=>all.find(g=>g.id===id)
function run(s,n){while(n-->0)s.step()}
test('every new title supports both solo and room play from start to finish',()=>{
 assert.equal(all.length,24)
 assert.deepEqual(all.map(g=>g.id).sort(),Object.keys(notes).sort())
 for(const g of all)for(const count of [1,2,8]){
   const humans=ids.slice(0,count)
   const r=round(g,humans,66),rng=random(92)
   assert.equal(r.env.players.length,count===1?(g.bots??1)+1:count)
   for(let i=0;i<g.duration*hz;i++){
     for(const id of humans)r.input(id,{x:rng(),y:rng(),tap:rng()<.12,down:rng()<.25,action:rng()<.12?Math.floor(rng()*g.buttons.length):-1})
     r.step()
     if(i%29)continue
     const f=r.frame(humans.at(-1),'playing')
     const serialized=JSON.stringify(f)
     assert.ok(serialized.length<9000,g.id)
     assert.ok(!/NaN|Infinity/.test(g.status(f.state,{...r.env,me:count-1})),g.id)
     assert.equal(JSON.parse(serialized).players.length,r.env.players.length)
   }
   assert.ok(r.done,g.id)
   r.step()
   assert.equal(r.env.t,g.duration)
 }
})
test('clamp inputs, reject phantom seats and latch a guest tap through a newer move',()=>{
 const r=round(game('night-council'),ids,101)
 r.input(ids[1],{x:7,y:-3,action:500,tap:true})
 r.input(ids[1],{x:.8,y:.2})
 r.input('someone else',{action:1})
 assert.equal(r.env.players[1].tap,true)
 r.step()
 assert.equal(r.state.votes[0],-1)
 assert.equal(r.state.votes[1],1)
 assert.equal(r.env.players[1].tap,false)
})
test('pilot lacks chart, crew supplies a bearing and a successful dive changes pilots',()=>{
 const r=round(game('borrowed-eyes'),ids,405,1,99)
 const pilot=r.frame(ids[0],'playing')
 assert.equal(pilot.seed,99)
 assert.ok(!('goal' in pilot.state))
 assert.ok(r.frame(ids[1],'playing').state.goal)
 assert.ok(!('goal' in r.frame('visitor','playing').state))
 const [x,y]=r.state.goal
 r.input(ids[1],{action:0});r.input(ids[0],{x:x/1000,y:y/625})
 r.step()
 assert.ok(r.state.bearing>=0)
 run(r,50)
 assert.equal(r.state.count,1)
 assert.equal(r.state.pilot,1)
})
test('sealed choices are separate until the reveal, including the pointer',()=>{
 for(const g of social.filter(g=>['life-raft','face-value','velvet-rope'].includes(g.id))){
   const r=round(g,ids,101)
   r.input(ids[1],{action:1,x:.25})
   r.step()
   const read=id=>r.frame(id,'playing')
   assert.notEqual(read(ids[1]).state.choice[1],-1)
   assert.equal(read(ids[0]).state.choice[1],-1)
   assert.ok(!('x' in read(ids[0]).players[1]))
   run(r,117)
   assert.ok(read(ids[0]).state.outcome)
   assert.notEqual(read(ids[0]).state.choice[1],-1)
 }
})
test('eight adjacent exchanges conserve inventory, even on a filled order',()=>{
 const r=round(game('horse-trade'),ids,570)
 r.state.order[1]=0
 r.input(ids[0],{action:0})
 r.input(ids[1],{action:1})
 run(r,80)
 assert.equal(r.state.pts[1],1)
 for(const hand of r.state.stock)assert.equal(hand.reduce((a,b)=>a+b),3)
})
test('inkblot secrecy, reveal and replay use a fresh ballot',()=>{
 const r=round(game('blot-test'),ids,10)
 const read=()=>r.frame(ids[0],'playing').state
 assert.deepEqual(read().clues,ids.map(()=>''))
 assert.equal(read().result,-1)
 assert.ok(!('odd' in read())&&!('blots' in read()))
 r.input(ids[0],{tap:true,x:(r.state.odd+.5)/8})
 run(r,184)
 assert.equal(read().result,r.state.odd)
 assert.equal(read().pts[0],1)
 run(r,57)
 assert.equal(read().mine,-1)
})
