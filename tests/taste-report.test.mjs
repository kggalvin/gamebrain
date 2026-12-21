import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {cases} from '../scripts/lab-trial.mjs'

function pair(n,batch=0){
  const run=String(n).padStart(36,'0')
  return ['changed','base'].flatMap(variant=>[0,1,2,3].map(index=>({
    run,batch,model:'L',judge:'C',variant,index,ms:50,
    task:index===3?'review':'character',status:index===3?'timeout':'200',
    answer:'PRIVATE synthetic speech',reason:'PRIVATE observation'
  })))
}
const asTrial=rows=>rows.map(row=>JSON.stringify(row)).join('\n')+'\n'
function run(name,input,args=[]){
  const script=fileURLToPath(new URL('../scripts/'+name+'.mjs',import.meta.url))
  return spawnSync(process.execPath,[script,...args],{encoding:'utf8',input})
}

// Generate the actual reader to catch drift in pair IDs and eligibility.
function reader(rows){
  const result=run('reading-room',asTrial(rows))
  assert.equal(result.status,0,result.stderr)
  return JSON.parse(result.stdout.match(/^const pairs=(.+)$/m)[1])
}
function report(rows,ballots,repeatFirst=false){
  const dir=mkdtempSync(join(tmpdir(),'PRIVATE-taste-'))
  try{
    const files=ballots.map((ballot,i)=>{
      const path=join(dir,i+'.json')
      writeFileSync(path,typeof ballot==='string'?ballot:JSON.stringify(ballot))
      return path
    })
    if(repeatFirst)files.push(files[0])
    const result=run('taste-report',typeof rows==='string'?rows:asTrial(rows),files)
    assert.doesNotMatch(result.stdout+result.stderr,/PRIVATE|synthetic speech|observation/)
    return result
  }finally{rmSync(dir,{recursive:true,force:true})}
}
const vote=({id,factor},choice)=>({id,factor,choice})

test('the real reader and report agree on every current factor, even without critic ratings',()=>{
  const rows=cases.flatMap((_,batch)=>pair(batch+1,batch))
  const pairs=reader(rows)
  assert.equal(pairs.length,cases.length)
  const result=report(rows,[pairs.map(p=>vote(p,p.takes[0].condition))])
  assert.equal(result.status,0,result.stderr)
  for(const p of pairs){
    const counts=p.takes[0].condition==='base'?'1 | 0':'0 | 1'
    assert.ok(result.stdout.includes('| '+p.factor+' | 1/1 | '+counts+' | 0 | 0 |'))
    assert.ok(!result.stdout.includes(p.id))
  }
  assert.doesNotMatch(result.stdout,/0000000000|\bmodel\b/i)
})

test('distinguishes raw votes, pair leads, split opinions, non-directional votes and unread pairs',()=>{
  const rows=[1,2,3,4,5].flatMap(i=>pair(i))
  const [a,b,c,d]=reader(rows)
  const result=report(rows,[
    [vote(a,'changed'),vote(b,'both'),vote(c,'changed'),vote(d,'base')],
    [vote(a,'base'),vote(b,'neither'),vote(c,'changed')],
    [vote(a,'both'),vote(c,'base')]
  ])
  assert.equal(result.status,0,result.stderr)
  assert.match(result.stdout,/Exports 3 · Choices 9 · Complete pairs 5/)
  assert.match(result.stdout,/\| Humor \| 4\/5 \| 3 \| 3 \| 2 \| 1 \| 3\/6 \(50%\) \|/)
  assert.match(result.stdout,/\| Humor \| 1 \| 1 \| 1 \| 1 \| 1 \|/)
})

test('incomplete pairs are excluded, and zero direct votes have no percentage',()=>{
  const good=pair(1),bad=pair(2)
  const [other]=reader(bad)
  bad[1].status='timeout'
  const rows=[...good,...bad]
  const [p]=reader(rows)
  const result=report(rows,[[vote(p,'neither')]])
  assert.equal(result.status,0,result.stderr)
  assert.match(result.stdout,/Complete pairs 1 · Incomplete pairs excluded 1/)
  assert.match(result.stdout,/\| Humor \| 1\/1 \| 0 \| 0 \| 0 \| 1 \| — \|/)
  assert.match(report(rows,[[vote(other,'changed')]]).stderr,/Unmatched/)
  assert.match(report(bad,[[vote(other,'changed')]]).stderr,/No complete comparisons/)
  assert.match(report(good.map(r=>({...r,answer:undefined})),[[vote(p,'base')]]).stderr,/No complete comparisons/)
})

test('duplicate input is detected without silently removing genuine agreement',()=>{
  const rows=[...pair(1),...pair(2)]
  const [a,b]=reader(rows)
  const ballot=[vote(a,'base'),vote(b,'changed')]
  const same=report(rows,[ballot,ballot.toReversed()])
  assert.equal(same.status,0)
  assert.match(same.stdout,/Identical ballots/)
  assert.match(same.stdout,/Choices 4/)
  assert.match(report(rows,[ballot],true).stderr,/Duplicate file/)
  assert.match(report(rows,[[...ballot,vote(a,'changed')]]).stderr,/Duplicate pair/)
  assert.match(report([...rows,...rows],[ballot]).stderr,/Duplicate or unordered/)
})

test('unrelated exports, mismatched factors and corrupt data fail without printing inputs',()=>{
  const rows=pair(1),[a]=reader(rows)
  const v=vote(a,'base')
  for(const [input,files] of [
    [rows,[]],[rows,[[]]],[rows,['PRIVATE invalid JSON']],['PRIVATE invalid row',[[v]]],
    [rows,[[{...v,factor:'PRIVATE'}]]],[rows,[[{...v,choice:'PRIVATE'}]]],
    [rows,[[v,{...v,id:'PRIVATE'}]]],[rows.map(r=>({...r,model:'PRIVATE'})),[[v]]]
  ]){
    const result=report(input,files)
    assert.equal(result.status,1)
    assert.equal(result.stdout,'')
    assert.ok(result.stderr)
  }
})
