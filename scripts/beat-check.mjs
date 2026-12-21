// Operator-only smoke test. No player data, room, discovery, retries or failover.
import {configFromEnv,chatRequest} from '../server/gateway.mjs'
import {prepare,textFor} from '../server/prompts.mjs'
import {turnInput} from '../sherlock-hums/lab/improv.js'
import {cards} from '../sherlock-hums/lab/improv-cards.mjs'
import {cuePlan} from '../sherlock-hums/show-cues.mjs'

if(process.argv.slice(2).some(flag=>!['--baseline','--detective-only','--review'].includes(flag)))
  throw Error('Options are --baseline, --detective-only and --review.')
const improv=(name,line)=>turnInput(cards.find(c=>c.name===name),2,1,line,'',3)
const detective=cuePlan({format:'murder',phase:'accuse',players:[]})[0].input
const baseline=process.argv.includes('--baseline')
if(baseline)detective.context='Act as a detective inviting careful observation. Do not invent evidence or suggest a culprit.'
const cases=[
  ['question','improv',improv('Questions Only','Why did you put the lighthouse on wheels?'),
    line=>/^[^.!?\n]+\?$/u.test(line)&&line.split(/\s+/).length<25],
  ['word','improv',improv('One Word Each','Suddenly'),
    line=>/^\p{L}+(?:[-'’]\p{L}+)*[.!?,;…]?$/u.test(line)],
  ['detective','cue',detective,
    line=>!line.includes('\n')&&line.split(/\s+/).length<20]
]
const detectiveOnly=process.argv.includes('--detective-only')
const fixtures=cases.filter(([kind])=>!detectiveOnly||kind==='detective').map(([kind,task,input,check])=>{
  const payload=prepare({task,input})
  if(!payload)throw Error('Invalid fixture '+kind)
  return {kind,task,check,payload}
})

let cfg
try{ cfg=configFromEnv(process.env) }catch{ throw Error('Check the private Game Brain gateway configuration.') }
if(!cfg.models.length||cfg.models.length>5)throw Error('Set GAMEBRAIN_MODELS to one to five models in order.')
const inspect=process.argv.includes('--review')

async function trial(model,{task,check,payload}){
  const signal=AbortSignal.timeout(7700)
  const start=performance.now()
  let status,line=''
  try{
    const res=await fetch(cfg.base+'/chat/completions',{
      method:'POST',signal,redirect:'error',
      headers:{Authorization:'Bearer '+cfg.key,'Content-Type':'application/json'},
      body:JSON.stringify(chatRequest(cfg,model,payload))
    })
    if(!res.ok){
      status='http-'+res.status
      await res.body?.cancel()
    }else{
      const data=await res.json()
      line=textFor(task,data.choices?.[0]?.message?.content)||''
      status=!line?'empty':check(line)?'format-ok':'check-format'
    }
  }catch{status=signal.aborted?'timeout':'failed'}
  const ms=Math.round(performance.now()-start)
  const row={status,ms}
  if(inspect&&line&&![cfg.key,...cfg.models].some(s=>line.includes(s)))row.line=line
  return row
}

for(const [i,model] of cfg.models.entries()){
  const label='ABCDE'[i]
  for(let repeat=1;repeat<=2;repeat++){
    for(const fixture of fixtures){
      const row=await trial(model,fixture)
      console.log(JSON.stringify({label,repeat,kind:fixture.kind,version:baseline?'baseline':'current',...row}))
    }
  }
}
