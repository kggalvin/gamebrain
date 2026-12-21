// Offline only. Pipe private, synthetic lab-trial JSONL into this script.
// Write the HTML outside any repository. Treat it like a rehearsal transcript.
import {readFileSync} from 'node:fs'
import {cases} from './lab-trial.mjs'
import {agentNames} from '../graphogram/agents.js'
import {median} from '../playtest/lab-take.mjs'

const groups=new Map()
for(const line of readFileSync(0,'utf8').trim().split('\n')){
 const row=JSON.parse(line)
 const {run,model,batch,index,variant,task}=row
 if(typeof run!=='string'||!/^[\da-f-]{36}$/.test(run)||!/^[A-L]$/.test(model)||
   !Number.isInteger(batch)||!cases[batch]||!['base','changed'].includes(variant)||
   !Number.isInteger(index)||index<0||index>3||task!==(index===3?'review':'character')||
   !Number.isSafeInteger(row.ms)||row.ms<0)throw Error('Expected a synthetic lab batch')
 const id=[run,batch,model].join('/')
 const group=groups.get(id)??{batch,base:[],changed:[]}
 if(group[variant].length!==index)throw Error('Duplicate or unordered turn')
 group[variant].push(row)
 groups.set(id,group)
}
const scene=[]
for(const [key,{batch,base,changed}] of groups){
 const test=cases[batch]
 if([base,changed].some(rows=>rows.length!==4||rows.slice(0,3).some(t=>t.status!=='200'||
   typeof t.answer!=='string'||!t.answer||t.answer.length>200)))continue
 const blind=Array.from(key).reduce((a,b)=>Math.imul(16777619,a^b.charCodeAt(0))>>>0,2166136261)
 const sides=blind%2?[base,changed]:[changed,base]
 const takes=sides.map(rows=>{
   const lines=rows.slice(0,3)
   const score=rows[3]?.score
   return {lines:lines.map(r=>r.answer),time:median(lines.map(r=>r.ms)),
     condition:rows[0].variant,score:score?[score.humor,score.mystery,score.intelligence]:null}
 })
 scene.push({id:blind.toString(36),name:agentNames[test.seat],scene:test.scene,
   move:test.move,check:test.check,factor:test.factor,contrast:test.contrast,takes})
}
if(!scene.length)throw Error('No complete pairs with synthetic dialogue')
scene.sort((a,b)=>a.id.localeCompare(b.id))
const html=readFileSync(new URL('./reading-room.html',import.meta.url),'utf8')
console.log(html.replace('/*PAIR_DATA*/[]',()=>JSON.stringify(scene).replaceAll('<','\\u003c'))
 .replace('<!-- COUNT -->',String(groups.size)))
