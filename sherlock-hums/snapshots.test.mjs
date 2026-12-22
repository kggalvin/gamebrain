import test from 'node:test'
import assert from 'node:assert/strict'
import {create,add,change,view,tick} from './engine.mjs'
import {beats,skins} from './overture.mjs'
import {publicMurder} from './murder.mjs'
import {memoryStore} from './storage.mjs'
import {handle} from './service.mjs'

const act=(r,p,op,choice)=>change(r,p,{op,turn:r.current,choice},r.since+5000)
const see=(r,p)=>view(r,p,r.since+10).show
function open(r){
  change(r,r.players[0],{op:'start'},(r.since??100)+100)
  tick(r,r.intro.start+beats.wait)
  act(r,r.players[0],'fillObjects')
  tick(r,r.intro.scare+beats.case)
  assert.equal(r.phase,'alibi')
}
function room(size,solo=false){
  const {r}=create('XYZ','Host',solo,100,'murder',true,true)
  for(let i=r.players.length;i<size;i++)add(r,'Guest '+i,120)
  open(r)
  return r
}
function shared(r){
  const screen=publicMurder(see(r,r.players[0]))
  for(const p of r.players)assert.deepEqual(publicMurder(see(r,p)),screen)
  for(const key of ['mine','cards','claims','clue','ballots','killer','responses','votes','accused','caught',
      'photos','fakeIndex','needed','solvers','framed'])assert.ok(!Object.hasOwn(screen,key),key)
  return screen
}
const pairId=pair=>pair.slice().sort().join(':')
const contradictions=({objects},row)=>objects.filter((key,i)=>row.answers[i]!==row.photos.includes(key))
const suspects=show=>show.objects.filter((key,i)=>show.records.every(row=>row.answers[i]!==row.photos.includes(key)))

test('quick answers register immediately and wait for each cue, even after the bots finish',()=>{
  for(const solo of [false,true]){
    const r=room(4,solo)
    for(const [phase,ms] of Object.entries({alibi:3500,market:3600,backstage:4200,accuse:2000})){
      assert.equal(r.phase,phase)
      const start=r.since
      for(const [i,p] of r.players.entries()){
        if(p.bot)continue
        const choice=phase==='accuse'?(i+1)%4:0
        change(r,p,{op:'submit',turn:r.current,choice},start+5)
        assert.equal(see(r,p).mine.submitted,true)
      }
      assert.equal(tick(r,start+950),solo)
      assert.equal(shared(r).submittedCount,4)
      assert.equal(tick(r,start+ms-1),false)
      assert.equal(r.phase,phase)
      assert.equal(tick(r,start+ms),true)
      assert.equal(r.since,start+ms)
    }
    assert.equal(r.phase,'verdict')
  }
})

test('an explicit host cut skips each cue',()=>{
  const r=room(4)
  for(const phase of ['market','backstage','accuse','verdict']){
    change(r,r.players[0],{op:'cut',turn:r.current},r.since+1)
    assert.equal(r.phase,phase)
  }
})

test('every decoy pair at 3–8 seats produces exactly one suspect, without leaking private roles or answers',()=>{
  for(let n=3;n<=8;n++){
    const base=room(n)
    const start=shared(base)
    assert.deepEqual(start.records,[])
    assert.equal(start.submittedCount,0)
    assert.equal(new Set(start.objects).size,n)
    const deals=base.players.map(p=>see(base,p).mine)
    assert.equal(deals.filter(x=>x.killer).length,1)
    const killer=deals.findIndex(x=>x.killer),prop=start.objects[killer]
    const options=deals[killer].choices
    assert.equal(new Set(options.map(pairId)).size,(n-1)*(n-2)/2)
    for(const [i,card] of deals.entries()){
      assert.equal(card.object,start.objects[i])
      assert.equal(card.submitted,false)
      if(!card.killer)assert.deepEqual(card.choices,[[]])
    }
    for(const [choice,pair] of options.entries()){
      assert.equal(pair.length,2)
      assert.notEqual(pair[0],pair[1])
      assert.ok(pair.every(key=>start.objects.includes(key)&&skins[base.setting].includes(key)&&key!==prop))
      const r=structuredClone(base),players=r.players
      for(const [i,p] of players.entries())act(r,p,'submit',i===killer?choice:0)
      const decoys=[]
      for(const [j,phase] of ['market','backstage'].entries()){
        assert.equal(r.phase,phase)
        assert.equal(shared(r).submittedCount,0)
        const answers=players.map((p,i)=>(i+choice+j)%2===0)
        for(const [i,p] of players.entries()){
          assert.deepEqual(see(r,p).mine.choices,[])
          assert.equal(see(r,p).mine.answer,undefined)
          act(r,p,'submit',Number(answers[i]))
          if(i<n-1){
            const own=see(r,p).mine
            assert.equal(own.submitted,true)
            assert.equal(own.answer,answers[i])
            const other=see(r,players[i+1])
            assert.equal(other.submittedCount,i+1)
            assert.equal(other.mine.answer,undefined)
            assert.equal(other.records.length,j)
          }
        }
        const current=shared(r),row=current.records[j]
        assert.equal(current.records.length,j+1)
        assert.deepEqual(Object.keys(row).sort(),['answers','photos'])
        assert.deepEqual(row.answers,answers)
        const wrong=contradictions(current,row)
        assert.equal(wrong.length,2)
        assert.ok(wrong.includes(prop))
        decoys.push(wrong.find(key=>key!==prop))
      }
      assert.equal(pairId(decoys),pairId(pair))
      assert.equal(r.phase,'accuse')
      const vote=shared(r)
      assert.deepEqual(suspects(vote),[prop])
      for(const [i,p] of players.entries()){
        act(r,p,'submit',i===killer?(i+1)%n:killer)
        if(i===0)assert.equal(shared(r).submittedCount,1)
      }
      const verdict=publicMurder(see(r,players[0]))
      assert.equal(r.phase,'verdict')
      assert.equal(verdict.killer,players[killer].name)
      assert.equal(verdict.caught,true)
      assert.equal(verdict.accused,verdict.killer)
      assert.deepEqual(verdict.records,vote.records)
      assert.deepEqual(verdict.solvers,players.filter((p,i)=>i!==killer).map(q=>q.name))
      assert.deepEqual(players.map(p=>p.score),deals.map(q=>Number(!q.killer)))
    }
  }
})

test('yes/no answers remain free even when a photograph contains no objects or every object',()=>{
  const r=room(5),host=r.players[0]
  act(r,host,'cut')
  for(const full of [false,true]){
    const frame=r.take.claims[r.take.killer][r.take.records.length]
    for(const p of r.players){
      const flipped=p.id===r.take.killer||see(r,p).mine.object===frame
      act(r,p,'submit',Number(full!==flipped))
    }
    const show=shared(r)
    assert.deepEqual(show.records.at(-1).photos,full?show.objects:[])
  }
  assert.equal(suspects(shared(r)).length,1)
})

test('invalid, duplicate and stale answers are rejected. Host skip preserves submitted no answers and tied votes',()=>{
  const r=room(4),[host,q]=r.players
  for(const choice of [-1,0.5,'0',see(r,q).mine.choices.length])assert.throws(()=>act(r,q,'submit',choice),/valid evidence/)
  act(r,q,'pass')
  assert.throws(()=>act(r,q,'submit',0),/sealed/)
  assert.throws(()=>act(r,q,'cut'),/host/)
  act(r,host,'cut')
  for(const phase of ['market','backstage']){
    assert.equal(r.phase,phase)
    const turn=r.current
    for(const choice of [-1,'1',2,false,undefined])assert.throws(()=>act(r,q,'submit',choice),/Yes or No/)
    act(r,q,'submit',0)
    assert.throws(()=>act(r,q,'submit',1),/answered/)
    act(r,host,'pass')
    act(r,host,'cut')
    assert.equal(shared(r).records.at(-1).answers[1],false)
    assert.throws(()=>change(r,q,{op:'submit',turn,choice:0},r.since+1),/ended/)
  }
  assert.equal(r.phase,'accuse')
  assert.throws(()=>act(r,q,'submit',1),/another/)
  act(r,q,'submit',0)
  assert.throws(()=>act(r,q,'pass'),/voted/)
  act(r,host,'submit',1)
  act(r,host,'cut')
  assert.equal(see(r,q).accused,null)
  assert.equal(see(r,q).caught,false)
})

test('the solo investigator decides, then the same human secretly frames two others',()=>{
  const r=room(4,true),p=r.players[0]
  function send(choice){
    act(r,p,'submit',choice)
    tick(r,r.since+5000)
  }
  assert.equal(see(r,p).mine.killer,false)
  send(0);send(1);send(0)
  const vote=see(r,p)
  const innocent=vote.objects.findIndex((key,i)=>i!==0&&!suspects(vote).includes(key))
  tick(r,r.since+1100)
  assert.equal(see(r,p).submittedCount,3)
  act(r,p,'submit',innocent)
  assert.equal(see(r,p).caught,false)
  assert.equal(see(r,p).accused,r.players[innocent].name)
  assert.ok(see(r,p).votes.slice(1).every(q=>q.vote==='Pass'))
  assert.deepEqual(see(r,p).solvers,[])
  act(r,p,'cut')
  open(r)
  const second=see(r,p)
  assert.equal(second.mine.killer,true)
  assert.equal(second.mine.choices.length,3)
  assert.deepEqual(second.records,[])
  send(2);send(0);send(1)
  act(r,p,'pass')
  tick(r,r.since+5000)
  const verdict=see(r,p)
  assert.equal(verdict.finished,true)
  const plausible=verdict.records.flatMap(row=>contradictions(verdict,row))
  for(const q of verdict.votes.slice(1)){
    assert.ok(q.vote!==q.name&&q.vote!=='Pass')
    assert.ok(plausible.includes(verdict.objects[r.players.findIndex(p=>p.name===q.vote)]))
  }
})

test('concurrent service requests publish each location once and count all eight ballots',async t=>{
  const r=room(8),db=memoryStore()
  let now=r.since
  t.mock.method(Date,'now',()=>now)
  await db.put(r.code,r,null)
  const killer=r.players.findIndex(p=>p.id===r.take.killer)
  for(const phase of ['alibi','market','backstage','accuse']){
    now+=5000
    const {room:current}=await db.get(r.code)
    assert.equal(current.phase,phase)
    await Promise.all(r.players.map(async(p,i)=>{
      const choice=phase==='accuse'?(killer===i?(i+1)%8:killer):0
      const response=await handle(new Request('https://example.test/',{
        method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({turn:current.current,op:'submit',token:p.token,code:r.code,choice})
      }),db)
      assert.equal(response.status,200)
    }))
  }
  const {room:done}=await db.get(r.code)
  const show=see(done,done.players[0])
  assert.equal(done.phase,'verdict')
  assert.equal(show.records.length,2)
  assert.equal(show.votes.length,8)
  assert.equal(show.solvers.length,7)
})
