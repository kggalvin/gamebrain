// Read synthetic scripts/rehearse.mjs JSONL from stdin. Normal output omits
// lines and credentials. --blind emits text for independent review only.
import {readFileSync} from 'node:fs'
const turns=readFileSync(0,'utf8').trim().split('\n').filter(Boolean).map(x=>JSON.parse(x))
const scenes=new Map()
for(const t of turns){
  const id=[t.model,t.case,t.variant,t.rep].join('/')
  if(!scenes.has(id))scenes.set(id,[])
  const row=scenes.get(id)
  if(t.index!==row.length)throw Error('Mixed runs or missing turn in '+id)
  row.push(t)
}
const keys=Array.from(scenes.keys()).sort()
let seed=3869
for(let i=keys.length-1;i>0;i--){
  seed=(1664525*seed+1013904223)>>>0
  const j=Math.floor(seed/4294967296*(i+1))
  ;[keys[i],keys[j]]=[keys[j],keys[i]]
}
const ids=keys.map((_,i)=>String(i+1).padStart(2,'0'))
if(process.argv.includes('--blind')){
  keys.forEach((k,i)=>{
    const rows=scenes.get(k)
    console.log(ids[i],rows[0].case)
    for(const row of rows)console.log(row.index,row.answer||'[no reply]')
    console.log()
  })
}else if(process.argv.includes('--key')){
  console.log(JSON.stringify(Object.fromEntries(ids.map((id,i)=>[id,keys[i]]))))
}else{
  const median=ns=>ns.length?(ns[Math.floor((ns.length-1)/2)]+ns[Math.ceil((ns.length-1)/2)])/2:null
  for(const label of new Set(turns.map(t=>t.model+'/'+t.variant))){
    const rows=turns.filter(t=>label===t.model+'/'+t.variant)
    const ok=rows.filter(r=>r.status==='200')
    const times=ok.map(t=>t.ms).sort((a,b)=>a-b)
    const n=rows.filter(t=>t.index===0).length
    const openings=ok.filter(t=>!t.index).map(t=>t.answer.toLowerCase().replace(/[^\p{L}\p{N}]/gu,''))
    console.log(JSON.stringify({label,n,planned:4*n,requests:rows.length,ok:ok.length,
      median:median(times),p90:times[Math.ceil(.9*times.length)-1],within3s:times.filter(t=>t<=3000).length,
      fresh:new Set(openings).size,short:rows.filter(t=>t.short).length,
      quiet:rows.filter(t=>t.quiet).length,recall:rows.filter(t=>t.recall).length}))
  }
}
