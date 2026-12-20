import test from 'node:test'
import assert from 'node:assert/strict'
import {makeTrail,encounters} from './ant-trail.mjs'
import {startTrail,trailView} from './colony.mjs'
import {stories} from './scenes.mjs'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)

test('The whole cast shares a single geometry seed and pause preserves orientation',()=>{
 const r={setting:Number(Object.keys(stories).find(i=>stories[i].set==='nest')),format:'murder',
   take:{murder:true},players:[{id:'a'},{id:'b'}]}
 startTrail(r,1000)
 const a=trailView(r,r.players[0],1150).trail
 const b=trailView(r,r.players[1],1150).trail
 assert.ok(Number.isInteger(a[0].seed))
 assert.deepEqual(a,b)
 r.paused=1150
 const paused=trailView(r,r.players[1],4200).trail
 assert.deepEqual(paused,a.map(q=>({...q,v:0})))
 assert.deepEqual(encounters(makeTrail(b[0].seed),paused,330),encounters(makeTrail(a[0].seed),a,0))
})

test('Distinct full-field loops are repeatable, continuous and arc-length parametrized',()=>{
 const gardens=new Set()
 for(let seed=0;seed<16;seed++){
   const r=makeTrail(seed)
   assert.deepEqual(r.at(.243),makeTrail(seed).at(.243))
   gardens.add(JSON.stringify(r.at(.243)))
   assert.deepEqual(r.at(0),r.at(1))
   const points=Array.from({length:480},(_,i)=>r.at(i/480))
   const xs=points.map(q=>q.x),ys=points.map(q=>q.y)
   assert.ok(Math.min(...xs)<115&&Math.max(...xs)>885)
   assert.ok(Math.min(...ys)<105&&Math.max(...ys)>535)
   for(const [i,p] of points.entries()){
     const d=distance(p,points[(i+1)%points.length])
     assert.ok(Math.abs(d-r.length/points.length)<.08)
   }
 }
 assert.equal(gardens.size,16)
})

test('A head-on exchange probes at the lap crossing, then clears the opposite lane',()=>{
 const r=makeTrail(77129)
 const pair=[{x:1,v:1/22000},{x:0,v:-1/22000}]
 const [a,b]=encounters(r,pair,0)
 assert.equal(a.attention,1)
 assert.equal(b.attention,1)
 assert.ok(distance(a,b)>=77&&distance(a,b)<105)
 const [c,d]=encounters(r,pair,920)
 assert.ok(c.attention<.01)
 assert.ok(distance(c,d)>145)
})

test('Eight workers stay inside the frame and leave space for other faces',()=>{
 const route=makeTrail(355)
 const ants=Array.from({length:8},(_,i)=>({x:i/8,v:(i%2?-1:1)*(1+.071*i)/22000}))
 for(let t=0;t<22000;t+=80){
   const walkers=encounters(route,ants,t)
   for(const [i,p] of walkers.entries()){
     assert.ok(p.x>=44&&p.x<=956&&p.y>=44&&p.y<=596)
     for(const q of walkers.slice(i+1))assert.ok(distance(p,q)>62)
   }
 }
})
