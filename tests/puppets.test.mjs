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
