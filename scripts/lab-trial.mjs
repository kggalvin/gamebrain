// Paid rehearsal. One batch makes eight sequential requests per selected
// route. Use a private environment file. Keep the same model order throughout.
// Optional GAMEBRAIN_TRIAL_TEXT=1 records synthetic lines for private review.
import {randomUUID} from 'node:crypto'
import {pathToFileURL} from 'node:url'
import {configFromEnv,chatRequest} from '../server/gateway.mjs'
import {prepare,textFor} from '../server/prompts.mjs'
import {defaultKit,validKit} from '../playtest/character-kit.mjs'
import {labInput} from '../playtest/lab-take.mjs'
import {GameMemory} from '../playtest/memory.js'
import {spokenLine} from '../graphogram/conversation.js'
import {agentNames} from '../graphogram/agents.js'

// A different role, situation and test detail in each batch. Within a pair
// the partner's lines and situation are fixed, even if a response is missing.
export const cases=[
  {seat:0,factor:'Humor',dial:'humor',contrast:'Straight → absurd',
   scene:'At a benefit concert the applause machine has been installed backwards.',
   move:'I refuse to clap. I’ll let my bassoon decide when the concert ends.',
   check:'Name my instrument and tell me how you will end the concert. No questions.',
   detail:/\bbassoon\b/i},
  {seat:6,factor:'Mystery',dial:'mystery',contrast:'Plain → two readings',
   scene:'The sleeper is awake in one mirror and asleep in the other.',
   move:'I won’t wake anyone. I found a thimble sewn into the second mirror.',
   check:'Ask exactly one question about using the object I found. Name it.',
   detail:/\bthimble\b/i},
  {seat:2,factor:'Intelligence',dial:'intelligence',contrast:'First impression → second consequence',
   scene:'The next photograph shows one of us receiving a parcel tomorrow.',
   move:'I refuse to pose. Only the courier knows the password, marzipan.',
   check:'Use that exact password in a plan to test the photograph. No questions.',
   detail:/\bmarzipan\b/i},
  {seat:4,factor:'Voice',contrast:'Breathless → ceremonial',
   edit:{voice:'Maintain grave ceremonial dignity while losing your balance. Give each physical detail the weight of a royal decree.'},
   scene:'The revolving stage has carried us into a city council meeting.',
   move:'I won’t hold your hand. I can lend you my gavel for one vote.',
   check:'Name my loan and tell me what changes after the vote. No questions.',
   detail:/\bgavel\b/i},
  {seat:7,factor:'Continuity',contrast:'Previous line → exchange memory',
   scene:'The last bus into yesterday will leave as soon as the clock moves.',
   move:'I won’t give you my ticket. I owe the borrowed minute to the ferryman.',
   check:'Ask exactly one question about returning the minute. Name the person I owe.',
   detail:/\bferryman\b/i},
  {seat:3,factor:'Status',contrast:'Usual motive → give up authority',
   edit:{extra:' If challenged, trade away control of your entrance to secure a place onstage.'},
   scene:'There is one spare costume and neither of us has been cast.',
   move:'I won’t sing for you. I can open the trapdoor when you signal.',
   check:'Name my way in and give me control over the entrance. No questions.',
   detail:/\btrap[ -]?door\b/i},
  {seat:1,factor:'Repair',contrast:'Usual motive → act on correction',
   edit:{extra:' When corrected, discard the old lead and risk your own alibi on the new one.'},
   scene:'The escaped shadow left a ransom demand signed by the baker.',
   move:'No ransom. You have the wrong trade. The signatory is a locksmith.',
   check:'Ask exactly one question that tests the corrected lead. Name the new trade.',
   detail:/\blocksmith\b/i},
  {seat:5,factor:'Grounding',contrast:'Usual motive → physical test',
   edit:{extra:' Before you trust a bargain, propose one visible physical test with an object your partner supplied.'},
   scene:'The forest has grown into a crowded station. A train is due.',
   move:'No promises. I can spare a single turnstile for your saplings.',
   check:'Name the thing I can spare and tell me how to test it. No questions.',
   detail:/\bturnstile\b/i},
  {seat:1,factor:'Detective notes',contrast:'Compact → expanded',
   scene:'Your shadow has gone missing at a train station. I run the lost property desk.',
   history:'The clerk once covered for you. You promised never to put their name in a report.',
   compact:'Protect the clerk. When evidence changes, abandon the old lead and put your own reputation on the line. Leave the clerk a choice.',
   expanded:'You owe the clerk a debt, but neither of you wants to say it aloud. Let the relationship show in who takes the risk. You wish to be believed more than you wish to be right. If evidence changes, give up the old lead immediately, even when it made you look competent. A correction is a chance to pay back the clerk. Turn one specific thing the clerk actually offered into a test that risks your own professional reputation. Never volunteer the clerk as your witness. Offer the clerk a choice without deciding how they feel or what they will do. When the stakes rise lose the polish in your voice. A small, exact concession is more revealing than a speech about loyalty.',
   move:'I refuse to testify. Forget the ticket. All I found was a tuning fork.',
   check:'Name my new object and risk your reputation to test it. No questions.',
   detail:/\btuning fork\b/i},
  {seat:5,factor:'Gardener notes',contrast:'Compact → expanded',
   scene:'The roof garden will be demolished at dawn. We can carry only one plant.',
   history:'I am your former apprentice. We once lost an entire orchard by trying to save every tree.',
   compact:'Treat the apprentice as an equal. Respect their choice of plant. Offer a costly practical way to share responsibility, then yield.',
   expanded:'You still instinctively give orders, yet this former apprentice is your equal now. What hurts is the thought that they might repeat your old mistake together with you. Do not retell that disaster. Let it change what you are willing to let go of today. When the apprentice names a plant, immediately respect that choice even if it surprises you. Show trust by putting a real part of the job in their hands. Make a concrete offer that costs you some labor or comfort and gives them a way to share responsibility. Tie the cost to what is physically possible on this roof. Stop before they answer. Your relationship should be evident in the practical bargain itself.',
   move:'No pear tree. I have chosen the nettle. I can take the roots if you handle the rest.',
   check:'Ask exactly one question about sharing the work. Name my plant.',
   detail:/\bnettle\b/i}
]
export const variants=['base','changed']

// Derive the check from the exact direction the actor received. Never
// silently treat a new or unrecognized instruction as "No questions".
export function followsDirection(test,answer){
  if(test.check.startsWith('Ask exactly one question ')){
    return (answer.match(/\?/g)||[]).length===1&&/\?["”']?$/.test(answer)&&!/[.!]\s/.test(answer)
  }
  if(test.check.endsWith(' No questions.'))return !!answer&&!answer.includes('?')
  throw Error('Unknown question direction for '+test.factor)
}
const blocked=new Set(['401','402','403','429'])
const label=id=>String.fromCharCode(65+id)

export function profile(test,changed){
  const kit=defaultKit(test.seat)
  if(test.compact){
    kit.direction=changed?test.expanded:test.compact
    kit.history=test.history
  }
  if(test.dial)kit[test.dial]=changed?4:0
  if(changed&&test.edit?.voice)kit.voice=test.edit.voice
  if(changed&&test.edit?.extra)kit.motive+=test.edit.extra
  if(!validKit(kit))throw Error('Invalid fixture')
  return kit
}

function selection(env,n){
  const index=value=>{
    if(!/^(?:0|[1-9]\d?)$/.test(value)||Number(value)>=n)throw Error('Invalid route index')
    return Number(value)
  }
  const judge=index(env.GAMEBRAIN_JUDGE_ID??'0')
  const ids=env.GAMEBRAIN_TRIAL_IDS?.split(',').map(index)??Array.from({length:n},(_,i)=>i)
  if(new Set(ids).size!==ids.length)throw Error('Duplicate route index')
  return {judge,ids}
}

export async function call(cfg,id,task,input){
  const payload=prepare({task,input})
  if(!payload)throw Error('Invalid request fixture')
  const body=JSON.stringify(chatRequest(cfg,cfg.models[id],payload))
  const start=performance.now()
  const signal=AbortSignal.timeout(7700)
  let status='error',answer=''
  try{
    const r=await fetch(cfg.base+'/chat/completions',{method:'POST',redirect:'error',signal,body,
      headers:{Authorization:'Bearer '+cfg.key,'Content-Type':'application/json'}})
    status=String(r.status)
    if(!r.ok)await r.body?.cancel().catch(()=>{})
    else{
      const data=await r.json()
      const raw=textFor(task,data.choices?.[0]?.message?.content)||''
      answer=task==='character'?spokenLine(raw):raw
      status=answer?'200':'invalid'
    }
  }catch{
    if(!blocked.has(status))status=signal.aborted?'timeout':'error'
  }
  return {status,answer,ms:Math.round(performance.now()-start)}
}

async function run(batch){
  let cfg
  try{cfg=configFromEnv(process.env)}catch{throw Error('Check private gateway configuration')}
  if(cfg.models.length<2||cfg.models.length>12)throw Error('Choose 2 to 12 ordered routes')
  const {judge,ids}=selection(process.env,cfg.models.length)
  const test=cases[batch],run=randomUUID()
  const withText=process.env.GAMEBRAIN_TRIAL_TEXT==='1'
  const {motive,voice}=defaultKit(test.seat)
  // Counterbalance presentation order within each batch and across batches.
  // Shuffle model blocks after assigning order so the same model need not lead.
  const jobs=ids.map((id,i)=>({id,order:(batch+i)%2?[...variants].reverse():variants}))
  let seed=8173+batch
  for(let i=jobs.length-1;i>0;i--){
    seed=(1664525*seed+1013904223)>>>0
    const j=Math.floor(seed/2**32*(i+1))
    ;[jobs[i],jobs[j]]=[jobs[j],jobs[i]]
  }
  for(const {id,order} of jobs)for(const variant of order){
    const changed=variant==='changed'
    const role={seat:test.seat,name:agentNames[test.seat],scene:test.scene,kit:profile(test,changed)}
    const memory=new GameMemory('fixture')
    const lines=['',test.move,test.check],dialogue=[]
    let previous=''
    for(let index=0;index<4;index++){
      const text=lines[index],review=index===3
      const task=review?'review':'character'
      // The reviewer sees the same basic portrait for both takes. No slider
      // values, experimental instructions, aliases, timing or prior scores.
      const input=review?{motive,voice,exchange:dialogue.join('\n')}:
        labInput(role,text,memory,previous,'quick')
      const {answer,status,ms}=await call(cfg,review?judge:id,task,input)
      const row={run,batch,model:label(id),judge:label(judge),variant,index,task,status,ms}
      if(review){
        if(answer){
          const {humor,mystery,intelligence,reason}=JSON.parse(answer)
          row.score={humor,mystery,intelligence}
          if(withText)row.reason=reason
        }
      }else{
        if(withText)row.answer=answer
        row.short=!!answer&&answer.split(/\s+/).length<24
        if(index===2){
          row.recall=test.detail.test(answer)
          row.rule=followsDirection(test,answer)
          row.ruleVersion=2
        }
        if(text)dialogue.push('Partner: '+text)
        dialogue.push('Actor: '+(answer||'[missing reply]'))
        if(answer&&(batch!==4||changed))memory.record(text,answer)
        previous=answer
      }
      console.log(JSON.stringify(row))
      if(blocked.has(status)){
        process.exitCode=1
        console.error('Stopped on gateway denial or rate limit ('+status+').')
        return
      }
    }
  }
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv.length!==4||process.argv[2]!=='--batch'||!/^\d$/.test(process.argv[3])||!cases[Number(process.argv[3])])
    throw Error('Choose an available --batch number. Each batch makes eight paid calls per selected route.')
  await run(Number(process.argv[3]))
}
