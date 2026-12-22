import test from 'node:test'
import assert from 'node:assert/strict'
import {create,add,change,view,tick} from './engine.mjs'
import {beats,chosen,exhibits,skins} from './overture.mjs'
import {props} from './room-objects.js'
import {board} from './playbill.js'
import {rooms,objects} from './scenes.mjs'
import {publicMurder} from './murder.mjs'

const make=(solo=true)=>create('ABC','Alex',solo,100,'murder',true,true)
const act=(r,p,op,now,data={})=>change(r,p,{op,turn:r.current,...data},now)
const take=(r,p,item,now=400,rev=r.props[item].rev)=>act(r,p,'prop',now,{item,action:'wear',wearer:p.id,rev})
const afterWelcome=r=>r.intro.start+beats.wait
const openingEnd=r=>r.intro.scare+beats.case

test('the overture is scoped to opted-in table mysteries and uses real room objects',()=>{
  const ordinary=create('ABC','Alex',true,100,'murder',true)
  assert.equal(ordinary.r.phase,'alibi')
  assert.equal(ordinary.r.intro,undefined)
  assert.equal(create('ABC','Alex',true,100,'ants',true,true).r.intro,undefined)
  const {r,p}=make()
  assert.equal(r.phase,'lobby')
  assert.equal(r.players.length,4)
  assert.match(board(view(r,p,200),false),/Start the show/)
  for(const [i,tray] of skins.entries()){
    assert.equal(new Set(tray).size,8)
    for(const id of tray){
      assert.ok(objects.includes(id)&&props[id].art&&exhibits[id].length===3)
    }
    act(r,p,'setRoom',220,{setting:i})
    assert.equal(r.intro.skin,i)
  }
  act(r,p,'setRoom',250,{setting:4})
  assert.equal(r.intro,undefined)
  act(r,p,'start',300)
  assert.equal(r.phase,'alibi')
})

test('one object per player, including simultaneous choices, switches and a set change',()=>{
  const {r,p}=make(false),q=add(r,'Robin',300)
  const [a,b]=skins[r.setting]
  const rev=r.props[a].rev
  take(r,p,a,330)
  assert.throws(()=>take(r,q,a,335,rev),/moved/)
  assert.throws(()=>take(r,q,a,337),/another player/)
  assert.throws(()=>act(r,q,'start',338),/host/)
  take(r,p,b)
  assert.equal(r.props[a].wearer,null)
  assert.equal(chosen(r,p.id),b)
  take(r,q,a)
  act(r,p,'setRoom',440,{setting:r.setting})
  assert.equal(chosen(r,q.id),a)
  act(r,p,'setRoom',500,{setting:-1})
  assert.ok(Object.values(r.props).every(item=>item.wearer===null))
})

test('the game waits for the final human, locks the tray and deals the actual props after the scream',()=>{
  for(const skin of skins.keys()){
    const {r,p}=make()
    act(r,p,'setRoom',200,{setting:skin})
    act(r,p,'start',300)
    assert.equal(r.phase,'welcome')
    assert.throws(()=>add(r,'Late',360),/started/)
    const ready=afterWelcome(r)
    tick(r,ready-1)
    assert.equal(r.phase,'welcome')
    assert.equal(r.take,undefined)
    tick(r,ready)
    assert.equal(r.phase,'objects')
    tick(r,ready+6000)
    assert.equal(r.intro.scare,null)
    const item=skins[skin].find(key=>!r.props[key].wearer)
    take(r,p,item,ready+7000)
    assert.equal(r.phase,'scream')
    assert.equal(view(r,p,r.intro.scare+beats.cry).show,null)
    const end=openingEnd(r)
    assert.throws(()=>take(r,p,item,end-1),/locked/)
    assert.throws(()=>act(r,p,'resetProps',end-1))
    assert.throws(()=>act(r,p,'setRoom',end-1,{setting:-1}))
    assert.equal(tick(r,end-1),false)
    assert.equal(tick(r,end),true)
    const s=view(r,p,end)
    assert.equal(s.phase,'alibi')
    assert.equal(s.show.mine.killer,false)
    assert.equal(s.show.snapshots,true)
    assert.equal(s.show.mine.object,item)
    assert.equal(s.show.mine.choices.length,1)
    assert.deepEqual(s.show.records,[])
    assert.equal(s.show.scene,rooms[skin][1])
    assert.equal(publicMurder(s.show).mine,undefined)
    assert.equal(s.show.killer,undefined)
    assert.ok(Object.values(s.props).every(v=>v.wearer===null))
    act(r,p,'submit',end+25,{choice:0})
    tick(r,end+3500)
    assert.equal(r.phase,'market')
    act(r,p,'submit',end+3600,{choice:0})
    tick(r,end+7100)
    assert.equal(r.phase,'backstage')
    act(r,p,'submit',end+7200,{choice:1})
    tick(r,end+11300)
    const vote=view(r,p,end+11400)
    assert.equal(vote.phase,'accuse')
    const {objects,records}=vote.show
    assert.equal(records.length,2)
    const answer=objects.findIndex((key,i)=>records.every(row=>row.answers[i]!==row.photos.includes(key)))
    assert.ok(answer>0)
    act(r,p,'submit',end+11500,{choice:answer})
    tick(r,end+13300)
    assert.equal(r.phase,'verdict')
    assert.equal(view(r,p,end+13400).show.caught,true)
    assert.deepEqual(view(r,p,end+13400).show.solvers,[p.name])
    act(r,p,'cut',end+13500)
    assert.equal(r.phase,'lobby')
    assert.notEqual(r.intro.skin,skin)
    assert.equal(r.intro.start,null)
    assert.equal(r.intro.scare,null)
  }
})

test('eight guests can choose early, pause twice and resume at the same cue',()=>{
  const {r,p}=make(false)
  const tray=skins[r.setting]
  for(let i=1;i<8;i++)add(r,'Guest '+i,200)
  r.players.forEach((q,i)=>take(r,q,tray[i]))
  act(r,p,'start',700)
  act(r,p,'pause',4000)
  assert.equal(tick(r,26000),false)
  assert.equal(26000-view(r,p,26000).intro.start,4000-r.intro.start)
  act(r,p,'pause',26000)
  const t=afterWelcome(r)
  tick(r,t-1)
  assert.equal(r.intro.scare,null)
  tick(r,t)
  assert.equal(r.phase,'scream')
  const cry=r.intro.scare+beats.cry
  act(r,p,'pause',cry)
  assert.equal(cry+9000-view(r,p,cry+9000).intro.scare,beats.cry)
  act(r,p,'pause',cry+9000)
  assert.equal(tick(r,openingEnd(r)-1),false)
  assert.ok(tick(r,openingEnd(r)))
  const deal=r.players.map(q=>view(r,q,openingEnd(r)).show.mine)
  assert.equal(deal.filter(c=>c.killer).length,1)
  deal.forEach((card,i)=>{
    assert.equal(card.object,tray[i])
    assert.equal(card.choices.length,card.killer?21:1)
  })
})

test('host can fill empty hands, and a departing guest cancels the pending reveal',()=>{
  const {r,p}=make(false),q=add(r,'Robin',200)
  act(r,p,'start',500)
  const ready=afterWelcome(r)
  tick(r,ready)
  assert.throws(()=>act(r,q,'fillObjects',ready+1),/host/)
  act(r,p,'fillObjects',ready+2)
  assert.equal(new Set(r.players.map(x=>chosen(r,x.id))).size,3)
  const end=openingEnd(r)
  act(r,q,'leave',ready+50)
  tick(r,end)
  assert.equal(r.phase,'lobby')
  assert.equal(r.intro.start,null)
  assert.ok(!r.take)
})
