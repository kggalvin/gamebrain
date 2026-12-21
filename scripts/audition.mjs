// Explicit operator-run rehearsal. Only fictional fixtures go to the gateway.
// No browser connection, player data, real rooms or recorded conversations.
import {configFromEnv,chatRequest} from '../server/gateway.mjs'
import {prepare,textFor} from '../server/prompts.mjs'
import {GameMemory} from '../playtest/memory.js'
import {turnInput} from '../sherlock-hums/lab/improv.js'
import {cards} from '../sherlock-hums/lab/improv-cards.mjs'

const cfg=configFromEnv(process.env)
if(!cfg.models.length)throw Error('Supply a shortlist in GAMEBRAIN_MODELS')
const labels=cfg.models.map((_,i)=>String.fromCharCode(65+i))
const results=[]
async function run(i,kind,task,input){
 const model=cfg.models[i]
 const signal=AbortSignal.timeout(task==='semantic'?14000:7700)
 const before=performance.now()
 let status='unavailable',answer=''
 try{
   const payload=prepare({task,input})
   if(!payload)throw Error('Fixture failed validation')
   const res=await fetch(cfg.base+'/chat/completions',{method:'POST',redirect:'error',signal,
     headers:{Authorization:'Bearer '+cfg.key,'Content-Type':'application/json'},
     body:JSON.stringify(chatRequest(cfg,model,payload))})
   status=String(res.status)
   if(res.ok){
     const data=await res.json()
     answer=textFor(task,data.choices?.[0]?.message?.content,input.text)||''
     if(!answer)status='empty'
     else if(task==='semantic'&&!JSON.parse(answer).evidence)status='tags only'
     else if(kind==='callback'&&!/peach/i.test(answer))status='check callback'
     else if(kind==='question'&&!answer.endsWith('?'))status='check rule'
   }else await res.body?.cancel()
 }catch{status=signal.aborted?'timeout':'failed'}
 const row={model:labels[i],kind,ms:Math.round(performance.now()-before),status,answer}
 results.push(row)
 console.log(JSON.stringify(row))
 return answer
}

async function audition(i){
 const scene=new GameMemory('trial')
 const parts=[
   ['entry','', 'Four seats. Opposite. First contact. Get a decision by trading something tangible.'],
   ['refusal','No deals. I’ll hide the witness inside a peach.','Your seats moved closer. Honor the refusal.'],
   ['interruption','The lights went out. Stand still.','The other seats have disconnected.'],
   ['callback','What did I say I would hide the witness in?','A light returns. Answer before moving.']
 ]
 let previous=''
 for(const [kind,text,context] of parts){
   const input={seat:'1',moment:text?'reply':'opening',text,context,previous}
   if(scene.size)input.memory=scene.snapshot()
   previous=await run(i,kind,'character',input)
   if(!previous)return
   scene.record(text,previous,context)
 }
 const exercise=cards.find(c=>c.name==='Questions Only')
 await run(i,'question','improv',turnInput(exercise,2,1,'','',2))
 await run(i,'reading','semantic',{text:'If you are only staying for tea, why did you bring a suitcase?'})
}
for(let i=0;i<cfg.models.length;i+=2)await Promise.all(cfg.models.slice(i,i+2).map((_,j)=>audition(i+j)))
for(const id of labels){
 const rows=results.filter(row=>row.model===id)
 const times=rows.filter(row=>row.kind!=='reading').map(row=>row.ms).sort((a,b)=>a-b)
 console.log(JSON.stringify({model:id,trials:rows.length,passed:rows.filter(r=>r.status==='200').length,medianSpeechMs:times[Math.floor(times.length/2)]}))
}
