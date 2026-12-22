import test from 'node:test'
import assert from 'node:assert/strict'
import {create,add,change,view,tick} from './engine.mjs'
import {beats,skins} from './overture.mjs'
import {publicMurder} from './murder.mjs'

const act=(r,p,op,choice)=>change(r,p,{op,turn:r.current,choice},r.since+5)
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
  for(const key of ['mine','cards','claims','clue','ballots','killer','fakeIndex','votes','accused','caught'])
    assert.ok(!Object.hasOwn(screen,key),key)
  return screen
}
const hits=(show,obj)=>show.photos.filter(pair=>pair.includes(obj)).length
const pairId=pair=>pair.slice().sort().join(':')

test('every forgery from three through eight seats gives one answer with no private data on TV',()=>{
  for(let n=3;n<=8;n++){
    const base=room(n)
    const start=shared(base)
    assert.deepEqual(start.photos,[])
    assert.equal(start.submittedCount,0)
    assert.equal(start.needed,n===3?4:n-1)
    assert.equal(new Set(start.objects).size,n)
    const deals=base.players.map(p=>see(base,p).mine)
    assert.equal(deals.filter(x=>x.killer).length,1)
    const killer=deals.findIndex(x=>x.killer),prop=start.objects[killer]
    const fakes=deals[killer].choices
    assert.equal(new Set(fakes.map(pairId)).size,(n-1)*(n-2)/2)
    const decoys=[]
    for(const [i,card] of deals.entries()){
      assert.equal(card.object,start.objects[i])
      assert.equal(card.submitted,false)
      if(!card.killer)assert.equal(card.choices.length,1)
      for(const pair of card.choices){
        assert.equal(pair.length,2)
        assert.notEqual(pair[0],pair[1])
        assert.ok(pair.every(key=>start.objects.includes(key)&&skins[base.setting].includes(key)))
        assert.ok(!pair.includes(card.object))
        if(!card.killer){
          assert.ok(pair.includes(prop))
          decoys.push(pair.find(key=>key!==prop))
        }
      }
    }
    assert.equal(new Set(decoys).size,n-1)
    for(const [choice,fake] of fakes.entries()){
      // Simulate the room service round trip. No identity-based lookup of arrays.
      const r=JSON.parse(JSON.stringify(base)),players=r.players
      for(const [i,p] of players.entries()){
        act(r,p,'submit',i===killer?choice:0)
        if(i<n-1){
          assert.equal(see(r,p).submittedCount,i+1)
          assert.equal(see(r,p).mine.submitted,true)
          assert.deepEqual(see(r,p).photos,[])
        }
      }
      assert.equal(r.phase,'accuse')
      const vote=shared(r)
      assert.equal(vote.submittedCount,0)
      assert.equal(vote.photos.length,vote.needed+1)
      assert.deepEqual(vote.objects.filter(obj=>hits(vote,obj)===vote.needed),[prop])
      assert.ok(vote.photos.some(pair=>pairId(pair)===pairId(fake)))
      for(const [i,p] of players.entries()){
        assert.deepEqual(see(r,p).mine.choices,[])
        act(r,p,'submit',i===killer?(i+1)%n:killer)
        if(i===0)assert.equal(shared(r).submittedCount,1)
      }
      const verdict=see(r,players[0])
      assert.equal(r.phase,'verdict')
      assert.equal(verdict.killer,players[killer].name)
      assert.equal(verdict.caught,true)
      assert.equal(verdict.accused,verdict.killer)
      assert.deepEqual(verdict.photos,vote.photos)
      assert.equal(pairId(verdict.photos[verdict.fakeIndex]),pairId(fake))
      assert.equal(verdict.votes.length,n)
    }
  }
})

test('invalid and duplicate photos, self-votes and stale actions are rejected. Host skip preserves a tie',()=>{
  const r=room(4),[host,q]=r.players
  const turn=r.current
  for(const choice of [-1,0.5,'0',see(r,q).mine.choices.length])assert.throws(()=>act(r,q,'submit',choice),/photograph/)
  act(r,q,'pass')
  assert.throws(()=>act(r,q,'submit',0),/sealed/)
  assert.throws(()=>act(r,q,'cut'),/host/)
  act(r,host,'cut')
  assert.equal(r.phase,'accuse')
  assert.throws(()=>change(r,q,{op:'submit',turn,choice:0},r.since+1),/ended/)
  assert.throws(()=>act(r,q,'submit',1),/another/)
  act(r,q,'submit',0)
  assert.throws(()=>act(r,q,'pass'),/voted/)
  act(r,host,'submit',1)
  act(r,host,'cut')
  assert.equal(see(r,q).accused,null)
  assert.equal(see(r,q).caught,false)
})

test('the solo investigator decides, then the same human secretly makes the second forgery',()=>{
  const r=room(4,true),p=r.players[0]
  assert.equal(see(r,p).mine.killer,false)
  act(r,p,'submit',0)
  tick(r,r.since+1100)
  const vote=see(r,p)
  const innocent=vote.objects.findIndex((key,i)=>i!==0&&hits(vote,key)<vote.needed)
  tick(r,r.since+1100)
  assert.equal(see(r,p).submittedCount,3)
  act(r,p,'submit',innocent)
  assert.equal(see(r,p).caught,false)
  assert.equal(see(r,p).accused,r.players[innocent].name)
  assert.ok(see(r,p).votes.slice(1).every(q=>q.vote==='Pass'))
  act(r,p,'cut')
  open(r)
  const second=see(r,p)
  assert.equal(second.mine.killer,true)
  assert.equal(second.mine.choices.length,3)
  assert.deepEqual(second.photos,[])
  assert.equal(second.fakeIndex,undefined)
  act(r,p,'submit',2)
  tick(r,r.since+1100)
  act(r,p,'pass')
  tick(r,r.since+1100)
  const verdict=see(r,p)
  assert.equal(verdict.finished,true)
  assert.deepEqual(verdict.photos[verdict.fakeIndex],second.mine.choices[2])
  for(const q of verdict.votes.slice(1))assert.ok(q.vote!==q.name&&q.vote!=='Pass')
})
