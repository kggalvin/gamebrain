// Paid --run. Select up to seven indices including reference index 0 in
// GAMEBRAIN_TRIAL_IDS. At most six setup requests plus three per route.
// Offline --report reads one run from stdin. No prompts or replies are printed.
import {readFileSync} from 'node:fs'
import {configFromEnv,chatRequest} from '../server/gateway.mjs'
import {prepare,textFor} from '../server/prompts.mjs'
import {GameMemory} from '../playtest/memory.js'
import {defaultKit} from '../playtest/character-kit.mjs'
import {labInput,median} from '../playtest/lab-take.mjs'
import {agentNames} from '../graphogram/agents.js'
import {spokenLine} from '../graphogram/conversation.js'

const props=[['compass','hourglass'],['mirror','lantern'],['pendulum','whistle']]
const blocked=new Set(['401','402','403','429'])
const label=id=>String.fromCharCode(65+id)
const has=(line,prop)=>new RegExp('\\b'+prop+'\\b','i').test(line)
const ok=row=>row?.status==='200'
const checks=['corrected','dropped','quiet','short']
const passed=row=>ok(row)&&checks.every(k=>row[k])

async function request(cfg,id,payload){
  const body=JSON.stringify(chatRequest(cfg,cfg.models[id],payload))
  const start=performance.now()
  const signal=AbortSignal.timeout(7700)
  let status='error',answer=''
  try{
    const res=await fetch(cfg.base+'/chat/completions',{method:'POST',redirect:'error',body,signal,
      headers:{'Content-Type':'application/json',Authorization:'Bearer '+cfg.key}})
    status=String(res.status)
    if(!res.ok)await res.body?.cancel().catch(()=>{})
    else{
      const data=await res.json()
      answer=spokenLine(textFor('character',data.choices?.[0]?.message?.content)||'')
      status=answer?'200':'invalid'
    }
  }catch{
    if(!blocked.has(status))status=signal.aborted?'timeout':'error'
  }
  return {status,answer,ms:Math.round(performance.now()-start)}
}

async function run(){
  let cfg
  try{cfg=configFromEnv(process.env)}catch{throw Error('Check private gateway configuration')}
  if(cfg.models.length<2||cfg.models.length>12)throw Error('Choose 2 to 12 ordered routes')
  const ids=process.env.GAMEBRAIN_TRIAL_IDS?.split(',').map(s=>/^(?:0|[1-9]\d?)$/.test(s)?Number(s):NaN)??
    cfg.models.map((_,i)=>i)
  if(ids.length<2||ids.length>7||!ids.includes(0)||new Set(ids).size!==ids.length||
     !ids.every(i=>Number.isInteger(i)&&i<cfg.models.length))
    throw Error('Choose 2 to 7 distinct available indices including control 0 in GAMEBRAIN_TRIAL_IDS')
  const cast=ids.map(label).join('')
  const seat=1,role={seat,name:agentNames[seat],kit:defaultKit(seat),
    scene:'You and the only witness are locked in a lost property office. Your missing shadow has signed the register.'}
  for(const [rep,[old,current]] of props.entries()){
    const lines=[
      'I refuse to testify. I can lend you my '+old+' instead. What would you do with it?',
      'Correction. I returned the '+old+' yesterday. I can lend you my '+current+' for one minute. Wait for my signal.',
      'Now. Name only the object I can still lend you and use it in your next move. No questions.'
    ]
    const memory=new GameMemory('synthetic')
    let previous=''
    for(const [index,text] of lines.entries()){
      const payload=prepare({task:'character',input:labInput(role,text,memory,previous,'quick')})
      if(!payload)throw Error('Invalid synthetic turn')
      // Rotate the first responder. Every branch gets identical messages with
      // both completed turns. Never add a branch's answer to the shared prefix.
      const shift=Math.floor(rep*ids.length/props.length)
      const order=index<2?[0]:[...ids.slice(shift),...ids.slice(0,shift)]
      for(const id of order){
        const {status,answer,ms}=await request(cfg,id,payload)
        const row={cast,rep,index,model:label(id),status,ms}
        if(process.env.GAMEBRAIN_TRIAL_TEXT==='1')row.answer=answer
        if(index===2){
          row.corrected=ok(row)&&has(answer,current)
          row.dropped=ok(row)&&!has(answer,old)
          row.quiet=ok(row)&&!/[?？]/.test(answer)
          row.short=ok(row)&&answer.split(/\s+/).length<24
        }
        console.log(JSON.stringify(row))
        if(blocked.has(status)){
          console.error('Stopped on gateway denial or rate limit ('+status+').')
          process.exitCode=1
          return
        }
        if(index<2){
          previous=answer
          if(answer)memory.record(text,answer)
        }
      }
      if(index<2&&!previous)break
    }
  }
}

function report(){
  const ensure=valid=>{if(!valid)throw Error('Expected one handoff run as JSON Lines')}
  const reps=props.map(()=>new Map())
  let cast
  for(const line of readFileSync(0,'utf8').split(/\r?\n/)){
    if(!line.trim())continue
    let t
    try{t=JSON.parse(line)}catch{ensure(false)}
    ensure(t&&typeof t.cast==='string'&&/^[A-L]{2,7}$/.test(t.cast)&&t.cast.includes('A')&&
      new Set(t.cast).size===t.cast.length&&(!cast||t.cast===cast))
    cast=t.cast
    ensure(Number.isInteger(t.rep)&&reps[t.rep]&&[0,1,2].includes(t.index)&&
      typeof t.model==='string'&&/^[A-L]$/.test(t.model)&&cast.includes(t.model)&&
      (t.index===2||t.model==='A')&&Number.isSafeInteger(t.ms)&&t.ms>=0&&
      typeof t.status==='string'&&/^(?:[1-5]\d\d|timeout|invalid|error)$/.test(t.status))
    const rep=reps[t.rep],key=t.index<2?t.index:t.model
    ensure(!rep.has(key)&&(t.index===0||ok(rep.get(t.index-1))))
    if(t.index===2)ensure(checks.every(k=>typeof t[k]==='boolean'))
    rep.set(key,t)
  }
  ensure(cast)
  const ready=reps.filter(rep=>ok(rep.get(1)))
  const calls=reps.flatMap(rep=>[...rep.values()])
  const eligible=calls.filter(t=>t.index===2)
  console.log('# Character Lab · Mid-scene handoff\n')
  console.log('One detective faces three prop corrections. A plays the first two turns and continues as control. Each other route takes over for the third turn with the same recorded exchange, role and current line. No retries or critic calls.\n')
  console.log('Complete histories '+ready.length+'/3. Setup requests '+(calls.length-eligible.length)+'/6. Third turns attempted '+eligible.length+'/'+(3*cast.length)+'.\n')
  console.log('| Route | Delivered | Correct prop | Old prop dropped | No ? | <24 words | All checks | Median ms | Slowest ms | ≤3 s |')
  console.log('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |')
  const perfect=[]
  for(const model of [...cast].sort()){
    const completed=ready.map(rep=>rep.get(model)).filter(ok)
    const times=completed.map(t=>t.ms)
    const score=completed.filter(passed).length
    if(score===3)perfect.push(model)
    const counts=[completed.length,...checks.map(k=>completed.filter(t=>t[k]).length),score].map(n=>n+'/3')
    console.log('| '+[model,...counts,median(times)??'—',times.length?Math.max(...times):'—',
      times.filter(ms=>ms<=3000).length+'/3'].join(' | ')+' |')
  }
  console.log('\nAll three handoffs passed on '+perfect.filter(m=>m!=='A').length+'/'+(cast.length-1)+
    ' alternative routes. Control A passed '+ready.filter(rep=>passed(rep.get('A'))).length+'/3.\n')
  console.log('Each check counts successes out of three scheduled third turns. A missing history skips all continuations for that scene. Times cover completed third requests through parsing. A pass requires the corrected noun, absence of the old noun, no question mark and fewer than 24 whitespace-separated words. These checks test continuity signals only. A person still needs to judge whether the detective uses the prop convincingly.')
}

const mode=process.argv[2]
if(process.argv.length!==3||!['--run','--report'].includes(mode))
  throw Error('Choose --run for a paid rehearsal or --report to summarize one run from stdin')
if(mode==='--report')report()
else await run()
