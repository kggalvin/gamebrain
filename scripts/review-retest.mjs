// A separate reviewer check. Use only a saved synthetic dial run with
// GAMEBRAIN_TRIAL_TEXT=1. No player messages or imported conversation files.
import {readFileSync} from 'node:fs'
import {configFromEnv,chatRequest} from '../server/gateway.mjs'
import {prepare,textFor} from '../server/prompts.mjs'
import {defaultKit} from '../playtest/character-kit.mjs'
import {cases} from './lab-trial.mjs'
if(process.argv[2]!=='--synthetic')throw Error('A paid run requires --synthetic')
const cfg=configFromEnv(process.env)
const groups=new Map()
for(const row of readFileSync(0,'utf8').trim().split('\n').map(l=>JSON.parse(l))){
  const {batch,model,variant,index}=row
  if(![0,1,2].includes(batch)||!['base','changed'].includes(variant)||!/^[A-L]$/.test(model)||
    row.judge!=='A'||(index<3&&(typeof row.answer!=='string'||row.answer.length>192)))throw Error('Expected synthetic dial run')
  const key=[batch,model,variant].join('/')
  const group=groups.get(key)??[]
  if(index!==group.length||index>3)throw Error('One complete run per batch required')
  group.push(row)
  groups.set(key,group)
}
if(groups.size>36)throw Error('Limit 36 critic calls')
for(const group of groups.values()){
  if(group.length!==4)throw Error('Incomplete records')
  if(!group.slice(0,3).every(t=>t.status==='200'&&t.answer))continue
  const {batch,model,variant}=group[0],test=cases[batch]
  const {motive,voice}=defaultKit(test.seat)
  const exchange=['Actor: '+group[0].answer,'Partner: '+test.move,'Actor: '+group[1].answer,
    'Partner: '+test.check,'Actor: '+group[2].answer].join('\n')
  const payload=prepare({task:'review',input:{motive,voice,exchange}})
  if(!payload)throw Error('Unexpected fixture')
  const request=chatRequest(cfg,cfg.models[0],payload)
  const start=performance.now(), signal=AbortSignal.timeout(7700)
  let score=null,status='error'
  try{
    const r=await fetch(cfg.base+'/chat/completions',{method:'POST',redirect:'error',signal,
      headers:{Authorization:'Bearer '+cfg.key,'Content-Type':'application/json'},body:JSON.stringify(request)})
    status=String(r.status)
    if(r.ok){
      const data=await r.json()
      const result=textFor('review',data.choices?.[0]?.message?.content)
      if(!result)status='invalid'
      else {
        const {humor,mystery,intelligence}=JSON.parse(result)
        score={humor,mystery,intelligence}
      }
    }else await r.body?.cancel()
  }catch{status=signal.aborted?'timeout':'error'}
  console.log(JSON.stringify({model,batch,variant,ms:Math.round(performance.now()-start),before:group[3].status,status,score}))
  if(['401','402','403','429'].includes(status)){process.exitCode=1;break}
}
