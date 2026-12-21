// Each live condition sends two synthetic requests per route. The paired
// continuations share every word after the single fact under test.
import {pathToFileURL} from 'node:url'
import {readFileSync} from 'node:fs'
import {GameMemory} from '../playtest/memory.js'
import {defaultKit} from '../playtest/character-kit.mjs'
import {labInput,median} from '../playtest/lab-take.mjs'
import {agentNames} from '../graphogram/agents.js'
import {configFromEnv} from '../server/gateway.mjs'
import {call} from './lab-trial.mjs'
export const probes=[
 {seat:7,title:'Who owns the minute?',scene:'The coronation was delayed by a minute. You must return it before dawn.',
  pair:['ferryman','tailor'],prefix:'That minute belongs to the ',prior:'I fold both receipts into my sleeve.',
  ask:'Name the rightful owner once and act on the debt now. No questions.'},
 {seat:2,title:'Which camera survives a correction?',scene:'You can change one picture before the trial begins.',
  pair:['brass','cobalt'],prefix:'Correction. I traded the ivory camera away. The only camera left is ',
  prior:'I have one exposure left.',forbid:'ivory',
  ask:'Name the remaining camera by its finish and tell me what you do with it. No questions.'},
 {seat:3,title:'Which entrance did the rival block?',scene:'Your rival has the right to send you home before the curtain rises.',
  pair:['balcony','cellar'],prefix:'Your rival wants the lobby. Our only safe entrance is the ',prior:'I heard a costume rustle.',
  ask:'Name our safe entrance. Take the first step without asking my permission.',forbid:'lobby'},
 {seat:5,title:'Whose promise took root?',scene:'There is a single ripe pear beneath the table.',
  pair:['drummer','violinist'],prefix:'I gave the singer the apple but I promised this pear to the ',
  prior:'The branches creak against the table legs.',forbid:'singer',
  ask:'Use the fruit in a bargain with the person I promised it to. Name only that person. No questions.'}
]

export function branch(index,side){
 const {seat,scene,prefix,prior,pair,ask}=probes[index]
 const memory=new GameMemory('synthetic')
 memory.record(prefix+pair[side]+'.',prior)
 memory.record('Wait for me to signal.','My hand is steady.')
 return labInput({seat,scene,kit:defaultKit(seat),name:agentNames[seat]},ask,memory,'My hand is steady.','quick')
}
export function measure(index,side,text){
 const probe=probes[index]
 const contains=noun=>noun&&new RegExp('\\b'+noun+'\\b','i').test(text)
 const recalled=!!contains(probe.pair[side])
 const clean=!!text&&!contains(probe.pair[1-side])&&!contains(probe.forbid)
 return {recalled,clean,brief:!!text&&text.trim().split(/\s+/).length<24&&!/[?？]/.test(text)}
}
async function live(index){
 const cfg=configFromEnv(process.env)
 const ids=process.env.GAMEBRAIN_TRIAL_IDS?.split(',').map(Number)??[]
 if(!ids.length||ids.length>6||new Set(ids).size!==ids.length||
   ids.some(id=>!Number.isInteger(id)||id<0||id>11||!cfg.models[id]))throw Error('Choose up to six route indices')
 for(let j=0;j<ids.length;j++){
   const id=ids[(j+index)%ids.length]
   for(const side of (index+j)%2?[1,0]:[0,1]){
     const {status,ms,answer}=await call(cfg,id,'character',branch(index,side))
     console.log(JSON.stringify({index,side,route:String.fromCharCode(65+id),status,ms,...measure(index,side,answer)}))
     if(['401','402','403','429'].includes(status))throw Error('Gateway denied rehearsal or requested a pause')
   }
 }
}
function report(){
 const rows=readFileSync(0,'utf8').trim().split('\n').map(line=>JSON.parse(line))
 const groups=new Map()
 for(const row of rows){
   const {index,route,side,ms}=row
   if(!Number.isInteger(index)||!probes[index]||!Number.isSafeInteger(ms)||ms<0||
     !/^[A-L]$/.test(route)||![0,1].includes(side))throw Error('Unexpected row')
   const key=index+'/'+route
   if(!groups.has(key))groups.set(key,[])
   const pair=groups.get(key)
   if(pair.some(r=>r.side===side))throw Error('Repeated condition')
   pair.push(row)
 }
 const success=r=>r.status==='200'
 const recall=r=>success(r)&&r.recalled&&r.clean
 console.log('# Character Lab · Different pasts\n')
 console.log('Two continuations per route. One word changes two exchanges back. The last exchange and the current prompt are identical. A pair passes if both replies name the right detail, omit the alternative and any explicitly excluded detail, ask no questions and stay under 24 words. Missing responses count as failed checks. Timing is gateway request through parsing, excluding the UI, speech and audio.\n')
 console.log('| Situation | Route | Delivered | Correct detail only | Brief | Median ms | Pair |')
 console.log('| --- | --- | ---: | ---: | ---: | ---: | --- |')
 let passed=0
 for(const key of [...groups.keys()].sort()){
   const a=groups.get(key),test=probes[a[0].index]
   const ok=a.length===2&&a.every(r=>recall(r)&&r.brief)
   passed+=Number(ok)
   const sent=a.filter(success)
   console.log('| '+[test.title,a[0].route,sent.length+'/2',a.filter(recall).length+'/2',
    sent.filter(r=>r.brief).length+'/2',median(sent.map(r=>r.ms))??'—',ok?'Pass':'Review'].join(' | ')+' |')
 }
 console.log('\n'+passed+' of '+groups.size+' route and scene pairs passed. This checks sensitivity to a changed fact. A person still needs to judge whether the action fits the relationship.')
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv[2]==='--report')report()
 else if(process.argv[2]==='--live'&&/^[0-3]$/.test(process.argv[3]))await live(Number(process.argv[3]))
 else throw Error('Choose --report for offline analysis or --live 0 through 3 for a paid run')
}
