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

import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'

test('private reading room includes only complete synthetic pairs with inert dialogue',()=>{
 const run='1'.repeat(36)
 const make=(batch,variant,index)=>({
   run,model:'B',variant,index,batch,ms:1200,task:index===3?'review':'character',
   status:batch&&index===2?'timeout':'200',
   answer:batch?'partial response':'</script><b>stage & room</b>',unused:'excluded value'
 })
 const input=[0,1].flatMap(b=>['base','changed'].flatMap(v=>[0,1,2,3].map(i=>JSON.stringify(make(b,v,i))))).join('\n')
 const page=execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/reading-room.mjs',import.meta.url))],{input,encoding:'utf8'})
 assert.match(page,/complete pairs out of 2/)
 assert.match(page,/stage & room/)
 assert.doesNotMatch(page,/partial response|excluded value|<\/script><b>|1111111111111111/)
})
