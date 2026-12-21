// Offline. Combine unchanged-order runs with a single reviewer on stdin.
// Only fixed labels and computed numbers can enter the public report.
import {readFileSync} from 'node:fs'
import {cases,variants,followsDirection} from './lab-trial.mjs'
import {median,dimensions} from '../playtest/lab-take.mjs'

const pairs=new Map(),judges=new Set()
function check(ok){if(!ok)throw Error('Invalid or duplicate trial row. Use unmodified JSONL from one route list and reviewer.')}
for(const line of readFileSync(0,'utf8').split(/\r?\n/)){
  if(!line.trim())continue
  let t
  try{t=JSON.parse(line)}catch{check(false)}
  const label=s=>typeof s==='string'&&/^[A-L]$/.test(s)
  check(t&&label(t.model)&&label(t.judge)&&Number.isInteger(t.batch)&&cases[t.batch]&&
    typeof t.run==='string'&&/^[\da-f-]{36}$/.test(t.run)&&variants.includes(t.variant)&&
    Number.isInteger(t.index)&&t.index>=0&&t.index<=3&&Number.isSafeInteger(t.ms)&&t.ms>=0&&
    typeof t.status==='string'&&/^(?:[1-5]\d\d|timeout|error|invalid)$/.test(t.status))
  check(t.task===(t.index===3?'review':'character'))
  if(t.index===3&&t.status==='200'){
    check(t.score&&dimensions.every(k=>Number.isInteger(t.score[k])&&t.score[k]>=1&&t.score[k]<=5))
  }
  if(t.index<3)check(typeof t.short==='boolean')
  if(t.index===2){
    check(typeof t.rule==='boolean'&&typeof t.recall==='boolean')
    // The first continuity run incorrectly rewarded the absence of a question.
    // Re-evaluate saved lines in memory, preserving the original records.
    if(typeof t.answer==='string')t.rule=followsDirection(cases[t.batch],t.answer)
    else if(t.status==='200'&&cases[t.batch].factor==='Continuity'&&t.ruleVersion!==2){
      throw Error('Legacy continuity scores require saved replies for offline rescoring.')
    }
  }
  judges.add(t.judge)
  const key=[t.run,t.batch,t.model].join('/')
  if(!pairs.has(key))pairs.set(key,{batch:t.batch,model:t.model,base:[],changed:[]})
  const take=pairs.get(key)[t.variant]
  check(!take[t.index])
  take[t.index]=t
}
check(pairs.size&&judges.size===1)
const all=[...pairs.values()]
const models=[...new Set(all.map(p=>p.model))].sort()
const batches=[...new Set(all.map(p=>p.batch))].sort()
const ok=t=>t?.status==='200'
const full=take=>[0,1,2,3].every(i=>ok(take[i]))
const paired=p=>variants.every(k=>full(p[k]))
const mean=xs=>xs.length?(xs.reduce((n,x)=>n+x,0)/xs.length).toFixed(2):'—'
const row=values=>console.log('| '+values.join(' | ')+' |')
function table(headers){
  row(headers)
  row(headers.map((_,i)=>i?'---:':'---'))
}
function totals(group){
  const takes=group.flatMap(p=>variants.map(k=>p[k]))
  const turns=takes.flatMap(t=>t.slice(0,3).filter(Boolean))
  const planned=takes.length*3
  const times=turns.filter(ok).map(t=>t.ms).sort((a,b)=>a-b)
  const ratio=(n,total)=>n+'/'+total
  const last=flag=>ratio(takes.filter(t=>ok(t[2])&&t[2][flag]).length,takes.length)
  return [ratio(times.length,planned),median(times)??'—',times[Math.ceil(.9*times.length)-1]??'—',
    ratio(times.filter(t=>t<=3000).length,planned),ratio(turns.filter(t=>ok(t)&&t.short).length,planned),
    last('recall'),last('rule'),ratio(group.filter(paired).length,group.length)]
}
const summarize=(label,group)=>row([label,...totals(group)])
const header=['Replies','Median ms','P90 ms','≤3 s','Short','Detail','Rule','Scored pairs']
const compare=(name,group)=>{
  const complete=group.filter(paired)
  const shifts=dimensions.map(d=>variants.map(v=>mean(complete.map(p=>p[v][3].score[d]))).join(' → '))
  row([name,complete.length+'/'+group.length,...shifts])
}
const ratingHeader=['Scored pairs','Humor','Mystery','Intelligence']
const byBatch=b=>all.filter(p=>p.batch===b)
const byModel=(group,m)=>group.filter(p=>p.model===m)
const title=b=>b+' · '+cases[b].factor
const rows=all.flatMap(p=>variants.flatMap(k=>p[k].filter(Boolean)))
const reviews=rows.filter(t=>t.index===3)
const actor=rows.filter(t=>t.index!==3)
const missing=all.length*8-rows.length
const count=(group,status)=>group.filter(t=>t.status===status).length
const units=(n,name)=>n+' '+name+(n===1?'':'s')

console.log('# Character Lab · Paired rehearsals\n')
console.log(units(all.length,'pair')+' across '+units(models.length,'route')+' and '+units(batches.length,'situation')+'. Each variant includes an opening, a refusal with a surprise, a consequence and a separate review. Each batch changes one factor. Letters are local to this run.\n')
console.log('## Delivery and last-turn checks\n')
table(['Route',...header])
for(const m of models)summarize(m,byModel(all,m))
summarize('All',all)
console.log()
table(['Batch',...header])
for(const b of batches)summarize(title(b),byBatch(b))
console.log('\n## Can the last line do all three things in time?\n')
console.log('A line must name the requested detail, follow the question format and use fewer than 24 words. The last column also requires a reply within three seconds. Missing answers fail. These checks cannot judge whether the actor understood the scene.\n')
table(['Route or condition','All three','All three within 3 s'])
function combined(label,takes){
  const passed=takes.map(t=>t[2]).filter(t=>ok(t)&&t.recall&&t.rule&&t.short)
  row([label,passed.length+'/'+takes.length,passed.filter(t=>t.ms<=3000).length+'/'+takes.length])
}
const both=group=>group.flatMap(p=>variants.map(v=>p[v]))
for(const m of models)combined(m,both(byModel(all,m)))
for(const v of variants)combined(v,all.map(p=>p[v]))
combined('All',both(all))
console.log('\n'+units(actor.filter(t=>!ok(t)).length,'actor request')+' failed, including '+units(count(actor,'timeout'),'timeout')+'. Valid reviews '+reviews.filter(ok).length+'/'+reviews.length+'. Missing requests in started pairs '+missing+'.\n')
console.log('Latency covers completed chat requests through response parsing, excluding the critic, voice and browser rendering. P90 uses nearest rank. Short counts lines below 24 words. Detail checks the named object or fact on turn three. Rule checks punctuation for one question or none. Missing lines fail these checks. Inspect the take before treating punctuation as proof of intent.\n')
console.log('## What changed\n')
for(const b of batches)console.log('- '+title(b)+' · '+cases[b].contrast)
console.log('\nScores run from 1 (absent) through 3 (clear) to 5 (distinctive). Each cell shows the base mean → changed mean, restricted to pairs with all six actor replies and two valid reviews. The same automated reviewer saw each take separately, without the route, treatment or dial settings. Low scores may be intentional. Intelligence measures a fictional change of tactics. These small samples cannot establish a general ranking.\n')
table(['Batch',...ratingHeader])
for(const b of batches)compare(title(b),byBatch(b))
console.log('\n## Effects by route\n')
table(['Batch · route',...ratingHeader])
for(const b of batches)for(const m of models){
  const group=byModel(byBatch(b),m)
  if(group.length)compare(title(b)+' · '+m,group)
}
console.log('\n## Checks to revisit\n')
console.log('Each count is a missed check. Missing lines appear under delivery only. A dial result that stayed level or moved down warrants another take.\n')
let findings=0
for(const b of batches)for(const m of models){
  const group=byModel(byBatch(b),m)
  if(!group.length)continue
  const issues=[]
  for(const v of variants){
    const takes=group.map(p=>p[v])
    const counts=[
      ['missing replies',takes.reduce((n,t)=>n+3-t.slice(0,3).filter(ok).length,0)],
      ['missing reviews',takes.filter(t=>!ok(t[3])).length],
      ['over 3 s',takes.flatMap(t=>t.slice(0,3)).filter(t=>ok(t)&&t.ms>3000).length],
      ['over length',takes.flatMap(t=>t.slice(0,3)).filter(t=>ok(t)&&!t.short).length],
      ['missed detail',takes.filter(t=>ok(t[2])&&!t[2].recall).length],
      ['question rule',takes.filter(t=>ok(t[2])&&!t[2].rule).length]
    ]
    const misses=counts.filter(([,n])=>n).map(([k,n])=>k+' ×'+n)
    if(misses.length)issues.push(v+' · '+misses.join(', '))
  }
  const dial=cases[b].dial
  const flat=dial&&group.filter(p=>paired(p)&&p.changed[3].score[dial]<=p.base[3].score[dial]).length
  if(flat)issues.push('no rise in '+dial+' ×'+flat)
  if(issues.length){
    console.log('- '+title(b)+' · '+m+' — '+issues.join(' / '))
    findings++
  }
}
if(!findings)console.log('No misses on these checks.')
