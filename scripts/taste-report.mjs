// Offline only. Match Reading Room downloads to the exact synthetic lab run.
// Only fixture labels and counts belong in the report, including on failure.
import {readFileSync,statSync} from 'node:fs'
import {cases,variants} from './lab-trial.mjs'

class InputError extends Error {}
function check(ok,message){
  if(!ok)throw new InputError(message)
}
function parse(text){
  try{return JSON.parse(text)}catch{throw new InputError('Invalid JSON in a trial row or choice export.')}
}

// Same opaque pair identifier as reading-room.mjs. Left/right order has already
// been resolved by the reader. Never infer the chosen variant from its position.
function pairId(key){
  const n=Array.from(key).reduce((a,b)=>Math.imul(16777619,a^b.charCodeAt(0))>>>0,2166136261)
  return n.toString(36)
}

function indexTrial(text){
  const groups=new Map()
  for(const line of text.split(/\r?\n/)){
    if(!line.trim())continue
    const row=parse(line)
    const {run,batch,model,variant,index,task,ms}=row??{}
    check(typeof run==='string'&&/^[\da-f-]{36}$/.test(run)&&typeof model==='string'&&/^[A-L]$/.test(model)&&
      Number.isInteger(batch)&&cases[batch]&&variants.includes(variant)&&
      Number.isInteger(index)&&index>=0&&index<=3&&task===(index===3?'review':'character')&&
      Number.isSafeInteger(ms)&&ms>=0,'Expected a synthetic lab-trial JSONL file.')
    const key=[run,batch,model].join('/')
    if(!groups.has(key))groups.set(key,{batch,base:[],changed:[]})
    const take=groups.get(key)[variant]
    check(take.length===index,'Duplicate or unordered trial turn. Use each original run once.')
    // The reader requires a review row, but a successful critic is optional.
    take.push(index===3||(row.status==='200'&&typeof row.answer==='string'&&row.answer.length>0&&row.answer.length<=200))
  }

  const pairs=new Map()
  for(const [key,group] of groups){
    if(!variants.every(k=>group[k].length===4&&group[k].every(Boolean)))continue
    const id=pairId(key)
    check(!pairs.has(id),'Ambiguous pair ID. Report these runs separately.')
    pairs.set(id,{factor:cases[group.batch].factor,base:0,changed:0,both:0,neither:0})
  }
  check(pairs.size,'No complete comparisons. Supply the original JSONL with saved synthetic replies.')
  return {pairs,excluded:groups.size-pairs.size}
}

function countChoices(files,pairs){
  const sources=new Set(),ballots=new Set()
  let repeated=0,votes=0
  for(const file of files){
    const {dev,ino}=statSync(file)
    const source=dev+'/'+ino
    check(!sources.has(source),'Duplicate file. Supply one final export per reader.')
    sources.add(source)
    const entries=parse(readFileSync(file,'utf8'))
    check(Array.isArray(entries)&&entries.length,'Expected at least one choice per Reading Room export.')
    const seen=new Set()
    for(const entry of entries){
      const {id,factor,choice}=entry??{}
      const pair=pairs.get(id)
      check(pair,'Unmatched or incomplete pair. Use choices and trial data from the same Reading Room.')
      check(factor===pair.factor,'Factor mismatch. Check the original trial and fixture version.')
      check(['base','changed','both','neither'].includes(choice),'Unknown Reading Room choice.')
      check(!seen.has(id),'Duplicate pair in one export. Use the original download.')
      seen.add(id)
      pair[choice]++
      votes++
    }
    // Separate readers may genuinely agree. The anonymous format cannot
    // distinguish that from copied files, so flag identical ballots visibly.
    const signature=JSON.stringify(entries.map(({id,choice})=>[id,choice]).sort())
    if(ballots.has(signature))repeated++
    ballots.add(signature)
  }
  return {votes,repeated}
}

function report(files){
  check(files.length,'Run node scripts/taste-report.mjs reader.json [more.json ...] < trial.jsonl')
  const {pairs,excluded}=indexTrial(readFileSync(0,'utf8'))
  const {votes,repeated}=countChoices(files,pairs)
  const factors=new Map()
  for(const p of pairs.values()){
    if(!factors.has(p.factor))factors.set(p.factor,{eligible:0,read:0,base:0,changed:0,both:0,neither:0,
      baseLead:0,changedLead:0,split:0,neutral:0})
    const f=factors.get(p.factor)
    f.eligible++
    if(!p.base&&!p.changed&&!p.both&&!p.neither)continue
    f.read++
    for(const key of ['base','changed','both','neither'])f[key]+=p[key]
    if(p.base>p.changed)f.baseLead++
    else if(p.changed>p.base)f.changedLead++
    else if(p.base)f.split++
    else f.neutral++
  }

  console.log('# Character Lab · Reader choices\n')
  console.log('Exports '+files.length+' · Choices '+votes+' · Complete pairs '+pairs.size+' · Incomplete pairs excluded '+excluded+'\n')
  if(repeated)console.log('**Check for copied downloads.** Identical ballots beyond the first in each set total '+repeated+'. All were counted. Confirm they came from different readers.\n')
  console.log('A reader chose which take listened and gave them a reason to continue. Both and Neither stay separate. The changed share counts only direct preferences.\n')
  console.log('| Factor | Pairs read | Base | Changed | Both | Neither | Changed share |')
  console.log('| --- | ---: | ---: | ---: | ---: | ---: | ---: |')
  for(const [name,f] of factors){
    const n=f.base+f.changed
    const share=n?f.changed+'/'+n+' ('+Math.round(100*f.changed/n)+'%)':'—'
    console.log('| '+[name,f.read+'/'+f.eligible,f.base,f.changed,f.both,f.neither,share].join(' | ')+' |')
  }
  console.log('\n## Count each pair once\n')
  console.log('A lead means more direct votes for that setting. Split means the settings tied with votes on both sides. No preference means all choices were Both or Neither. Unread pairs had no votes.\n')
  console.log('| Factor | Base leads | Changed leads | Split | No preference | Unread |')
  console.log('| --- | ---: | ---: | ---: | ---: | ---: |')
  for(const [name,f] of factors)
    console.log('| '+[name,f.baseLead,f.changedLead,f.split,f.neutral,f.eligible-f.read].join(' | ')+' |')
  console.log('\nThese are preferences for the takes people read. Exports are anonymous and may overlap. Repeat promising changes with other scenes and readers before changing a game.')
}

try{report(process.argv.slice(2))}
catch(error){
  console.error(error instanceof InputError?error.message:'Could not read trial or choices. Check each input file.')
  process.exitCode=1
}
