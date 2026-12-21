import {test} from 'node:test'
import assert from 'node:assert/strict'
import {PuppetHands} from '../sherlock-hums/puppet-hands.mjs'
const hand=x=>Array.from({length:21},()=>({x,y:.4}))
test('A rapid crossing, duplicate palm or reversed handedness cannot spawn another actor',()=>{
 const tracker=new PuppetHands()
 tracker.read([hand(.15)],['Left'],0)
 tracker.read([hand(.88)],['Right'],80)
 assert.equal(tracker.read([hand(.87),hand(.84)],['Right','Right'],130).length,1)
 assert.equal(tracker.read([hand(.85),hand(.09)],[],140).length,1)
 const [a,b]=tracker.current(160)
 assert.ok(a&&a[0][0]<.22)
 assert.equal(b,null)
 assert.ok(tracker.current(520)[0])
 assert.deepEqual(tracker.current(660),[null,null])
})
test('Add hand requires a sustained second palm and preserves casting through reordering',()=>{
 const tracker=new PuppetHands()
 tracker.current(0,true)
 tracker.read([hand(.14)],[],0)
 for(let i=1;i<=3;i++){
   assert.equal(tracker.read([hand(.86),hand(.15)],[],60*i).length,i<3?1:2)
   const [a,b]=tracker.current(60*i)
   assert.ok(a[0][0]>.75)
   if(i<3)assert.equal(b,null)
   else assert.ok(b[0][0]<.25)
 }
 tracker.read([hand(.84)],[],300)
 assert.deepEqual(tracker.current(700).map(Boolean),[false,true])
 assert.equal(tracker.current(705,false)[1],null)
})

test('A detector echo cannot recruit a second puppet from later single-hand frames',()=>{
 const tracker=new PuppetHands()
 tracker.current(0,true)
 const frames=[[.10],[.10,.20],[.20],[.20],[.10,.20],[.20],[.10,.20],[.20],[.10,.20]]
 frames.forEach((xs,n)=>{
   const now=n*60
   assert.equal(tracker.read(xs.map(hand),[],now).length,1)
   assert.deepEqual(tracker.current(now).map(Boolean),[true,false])
 })
})

test('Both hands must appear together repeatedly after a gap or an unstable second palm',()=>{
 const tracker=new PuppetHands()
 tracker.current(0,true)
 const frames=[[.1,.9],[.1,.9],[],[.1,.9],[.1,.9],[.1,.45],[.1,.9],[.9,.1],[.1,.9]]
 frames.forEach((xs,n)=>{
   const now=n*60
   assert.equal(tracker.read(xs.map(hand),[],now).length,n===8?2:Math.min(1,xs.length))
   assert.equal(!!tracker.current(now)[1],n===8)
 })
})

test('A remaining hand keeps its own puppet across the stage until its partner is confirmed again',()=>{
 for(const slot of [0,1]){
   const tracker=new PuppetHands()
   tracker.current(0,true)
   for(const now of [0,60,120])tracker.read([hand(.15),hand(.85)],[],now)
   assert.deepEqual(tracker.current(120).map(Boolean),[true,true])
   const x=slot?.85:.15
   for(const [t,u] of [[180,x],[240,1-x],[500,x],[720,1-x]]){
     assert.equal(tracker.read([hand(u)],[],t).length,1)
     const sole=tracker.current(t)
     assert.ok(sole[slot])
     assert.equal(sole[1-slot],null)
   }
   for(const t of [780,840,900]){
     const count=t===900?2:1
     assert.equal(tracker.read([hand(.15),hand(.85)],[],t).length,count)
     assert.equal(tracker.current(t).filter(Boolean).length,count)
   }
   tracker.read([hand(x)],[],960)
   assert.deepEqual(tracker.current(960,false).map(Boolean),[true,false])
 }
})

test('Large overlapping palm duplicates collapse to one, including near the camera',()=>{
 const tracker=new PuppetHands()
 tracker.current(0,true)
 const palm=x=>{
   const points=hand(x)
   points[5]={x:x-.11,y:.4}
   points[17]={x:x+.11,y:.4}
   return points
 }
 for(const now of [0,60,120,180,240]){
   const visible=tracker.read([palm(.45),palm(.55)],['Left','Right'],now)
   assert.equal(visible.length,1)
   assert.equal(tracker.current(now)[1],null)
 }
})
