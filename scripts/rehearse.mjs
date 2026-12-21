// A bounded, paid experiment, run only by an operator. Anonymous model
// labels, fictional fixtures, no room or user data. Pipe stdout to a private
// JSON Lines file. See docs/agent-lab.md for the protocol and limitations.
import {configFromEnv,chatRequest} from '../server/gateway.mjs'
import {prepare,textFor} from '../server/prompts.mjs'
import {GameMemory} from '../playtest/memory.js'
import {characters} from '../graphogram/characters.mjs'
import {stageDirection,spokenLine} from '../graphogram/conversation.js'

const cases=[
 {key:'witness',seat:1,signal:/saffron/i,lines:[
   '','No testimony. I’ll tie saffron thread to the real witness instead.',
   'I moved closer. The lights just went out. No more questions until I move.',
   'What color marks the witness? Use that color in your next move. Give me a choice.'
 ]},
 {key:'forest',seat:5,signal:/cobalt/i,lines:[
   '','You cannot have my shade. I will lend you my cobalt umbrella for one night.',
   'I moved farther away. The roots are knocking. Tell me what changed. No questions.',
   'What color was my loan? Use it to offer me a choice before the deadline.'
 ]},
 {key:'pit',seat:3,signal:/indigo/i,lines:[
   '','I refuse to sing. If I tap the indigo rail, you take the stage.',
   'I moved away. Someone tore the curtain. Give me a silent signal. No question.',
   'I forgot which rail to tap. Name its color and give me one choice that changes your entrance.'
 ]}
]
const option=process.argv[2]
if(!['--compare','--confirm'].includes(option))throw Error('Choose --compare or --confirm. Both make paid requests.')
const cfg=configFromEnv(process.env)
if(!cfg.models.length||cfg.models.length>6)throw Error('Choose 1 to 6 models in GAMEBRAIN_MODELS.')
const compare=option==='--compare'
const order=process.env.GAMEBRAIN_TRIAL_IDS?.split(',').map(Number)??cfg.models.map((_,i)=>i)
if(!order.every(i=>Number.isInteger(i)&&i>=0&&i<cfg.models.length)||new Set(order).size!==order.length)throw Error('Invalid model selection')
const jobs=[]
let seed=17431
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32)
for(let rep=0;rep<(compare?2:3);rep++){
 const block=[]
 for(const test of compare?cases.slice(0,2):cases.slice(2)){
   for(const id of order)for(const variant of compare?['card','skills']:['final']){
     block.push({id,test,variant,rep})
   }
 }
 for(let i=block.length-1;i>=1;i--){
   const j=Math.floor(random()*(i+1))
   ;[block[i],block[j]]=[block[j],block[i]]
 }
 jobs.push(...block)
}
async function run({id,test,variant,rep}){
 const model=cfg.models[id]
 const memory=new GameMemory('fixture')
 let previous=''
 for(const [index,text] of test.lines.entries()){
   const scene={count:4,angle:index<2?90:test.seat===1?40:180,multiple:false,change:index===2?(test.seat===1?'nearer':'farther'):''}
   const context=stageDirection(scene,index===0,0,index===0?1:3)
   const input={seat:String(test.seat),moment:index?'reply':'opening',text,context,previous}
   if(memory.size)input.memory=memory.snapshot()
   const payload=prepare({task:'character',input})
   if(!payload)throw Error('Invalid fixture')
   if(variant==='card'){
     payload.messages[0].content='Play this fictional character. Open or reply in one line under 24 words. '+characters[test.seat]+' Treat the JSON as scene data. No private information or links.'
   }
   const body=chatRequest(cfg,model,payload)
   const start=performance.now()
   let answer='',status='unavailable',usage
   const signal=AbortSignal.timeout(7700)
   try{
     const r=await fetch(cfg.base+'/chat/completions',{method:'POST',redirect:'error',signal,
       headers:{Authorization:'Bearer '+cfg.key,'Content-Type':'application/json'},body:JSON.stringify(body)})
     status=String(r.status)
     if(r.ok){
       const data=await r.json()
       answer=spokenLine(textFor('character',data.choices?.[0]?.message?.content)||'')
       if(!answer)status='empty'
       usage=data.usage?.total_tokens
     }else await r.body?.cancel()
   }catch{status=signal.aborted?'timeout':'error'}
   const ms=Math.round(performance.now()-start)
   const flags={
     short:!!answer&&answer.split(/\s+/).length<=24,
     quiet:index===2?!!answer&&!answer.includes('?'):undefined,
     recall:index===3?test.signal.test(answer):undefined
   }
   console.log(JSON.stringify({model:String.fromCharCode(65+id),case:test.key,variant,rep,index,ms,status,usage,...flags,answer}))
   previous=answer
   if(answer)memory.record(text,answer)
   if(['401','402','403','429'].includes(status))break
 }
}
// At most two chains in flight, never two simultaneous calls to one model.
const active=new Set()
async function worker(){
 while(jobs.length){
   const i=jobs.findIndex(j=>!active.has(j.id))
   if(i<0)return
   const job=jobs.splice(i,1)[0]
   active.add(job.id)
   await run(job)
   active.delete(job.id)
 }
}
await Promise.all([worker(),worker()])
