import test from 'node:test'
import assert from 'node:assert/strict'
import {branch,measure,probes} from '../scripts/branch-trial.mjs'
import {prepare} from '../server/prompts.mjs'

test('a memory branch changes only an earlier noun in the actual prompt',()=>{
 for(const [i,{pair}] of probes.entries()){
   const both=pair.map((noun,side)=>{
     const input=branch(i,side)
     assert.equal(JSON.parse(input.memory).turns.length,2)
     const request=prepare({task:'character',input})
     const payload=JSON.stringify(request)
     assert.ok(payload.includes(noun))
     assert.ok(!payload.includes(pair[1-side]))
     return payload.replaceAll(noun,'PLACEHOLDER')
   })
   assert.equal(both[0],both[1])
 }
})
test('branch checks reject absent answers, both options, earlier corrections and questions',()=>{
 assert.deepEqual(measure(0,0,''),{recalled:false,clean:false,brief:false})
 assert.equal(measure(0,0,'I found the ferryman and the tailor.').clean,false)
 assert.equal(measure(1,1,'Cobalt instead of ivory.').clean,false)
 assert.equal(measure(0,1,'Is the tailor here?').brief,false)
 assert.deepEqual(measure(0,0,'The ferryman gets a longer lunch.'),{recalled:true,clean:true,brief:true})
})
