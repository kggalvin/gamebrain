import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import test from 'node:test'
import {StickyRoom} from '../sherlock-hums/sticky-room.js'
import {Room} from '../sherlock-hums/lab/room.js'
import {defaults} from '../sherlock-hums/routes.mjs'

test.beforeEach(()=>{globalThis.window={}})
test.afterEach(()=>{delete globalThis.window})

function player(t,Type=StickyRoom){
  const log={inputs:[],notes:[],rules:[],rosters:[]}
  const room=new Type({
    media:value=>log.media=value,stream(){},status(){},ready(){},admit:()=>true,
    roster:ids=>log.rosters.push(ids),receiveHands:(...args)=>log.inputs.push(args),
    note:i=>log.notes.push(i),rule:r=>log.rules.push(r),end:msg=>log.end=msg
  })
  t.after(()=>room.close())
  return Object.assign(room,{log})
}

// Only replace the PeerJS data link; exercise both endpoints' real admission,
// roster, relay, mesh membership and cleanup code.
function join(host,guest){
  const a=new EventEmitter(),b=new EventEmitter()
  a.open=b.open=true
  a.send=text=>b.emit('data',text)
  b.send=text=>a.emit('data',text)
  a.close=b.close=()=>{
    if(!a.open)return
    a.open=b.open=false
    a.emit('close')
    b.emit('close')
  }
  host.listen(a)
  guest.host=false
  guest.listen(guest.link=b)
  b.emit('open')
}

const hand=x=>Array.from({length:5},(_,i)=>[x,i/4])
const hands=[hand(.1),hand(.9)]

test('eight seats share sixteen hands and seven mesh peers each, with devices off by default',async t=>{
  const host=player(t)
  await Promise.resolve()
  assert.deepEqual(host.log.media,{mic:false,cam:false,busy:false,error:''})
  assert.equal(host.hands(performance.now()),null)
  const group=[host,...Array.from({length:7},()=>player(t))]
  for(const guest of group.slice(1))join(host,guest)
  const overflow=player(t)
  join(host,overflow)
  assert.equal(overflow.closed,true)
  const ids=group.map(p=>p.id)
  for(const p of group){
    assert.deepEqual(p.log.rosters.at(-1),ids)
    assert.deepEqual([...p.mesh.peers.keys()],ids.filter(id=>id!==p.id))
    p.sendHands(hands,false)
    p.pluck(4)
  }
  for(const p of group){
    assert.deepEqual(p.log.inputs,ids.filter(id=>id!==p.id).map(id=>[id,hands,false]))
    assert.deepEqual(p.log.notes,Array(7).fill(4))
  }
})

test('admission is required and other games retain five seats',t=>{
  const host=player(t,Room)
  host.ui.admit=()=>false
  const refused=player(t,Room)
  join(host,refused)
  assert.equal(refused.closed,true)
  assert.equal(host.mesh.peers.size,0)
  host.ui.admit=()=>true
  for(let i=0;i<5;i++)join(host,player(t,Room))
  assert.equal(host.ids.length,5)
})

test('host checks both hands, relay identity and note range before fan-out',t=>{
  const host=player(t),a=player(t),b=player(t)
  join(host,a)
  join(host,b)
  const send=data=>a.link.send(JSON.stringify({type:'input',from:b.id,data}))
  for(const data of [
    {hands:[hand(.4)],drawing:false},{hands:[hand(1.1),null],drawing:true},
    {hands,drawing:1},{hands,drawing:true,other:'x'},{pluck:5},{pluck:-1},{pluck:.5}
  ])send(data)
  send({hands:[null,hand(.5)],drawing:true})
  send({pluck:0})
  for(const p of [host,b]){
    assert.deepEqual(p.log.inputs,[[a.id,[null,hand(.5)],true]])
    assert.deepEqual(p.log.notes,[0])
  }
})

test('frame budget is per participant, with repeat suppression and no queueing behind slow links',t=>{
  const host=player(t),a=player(t),b=player(t)
  join(host,a)
  join(host,b)
  for(let n=0;n<50;n++)a.emit('input',{hands,drawing:false})
  assert.equal(b.log.inputs.length,26)
  for(let n=0;n<50;n++)b.sendHands(hands,true)
  assert.deepEqual(a.log.inputs,[[b.id,hands,true]])
  host.links.get(a.id).dataChannel={bufferedAmount:50000}
  host.sendHands(hands,false)
  assert.equal(a.log.inputs.length,1)
  assert.equal(b.log.inputs.length,27)
  host.rule({...defaults(),mode:'split'})
  assert.equal(a.log.rules.at(-1).mode,'split')
})

test('host synchronizes rules on entry, on changes and when a player leaves',t=>{
  const host=player(t),a=player(t),b=player(t),c=player(t)
  host.rule({...defaults(),mode:'reverse'})
  join(host,a)
  join(host,b)
  assert.equal(b.log.rules.at(-1).mode,'reverse')
  const rule={mode:'custom',swap:true,picks:['2:6','1:4','off','auto','auto']}
  a.rule(rule)
  join(host,c)
  const before=host.ids
  for(const p of [host,a,b,c])assert.deepEqual(p.log.rules.at(-1),rule)
  a.link.close()
  b.emit('action',{rule:defaults(),order:before})
  c.emit('action',{rule:{...rule,picks:Array(5).fill('1:16')},order:host.ids})
  assert.equal(a.closed,true)
  for(const p of [host,b,c]){
    assert.deepEqual(p.ids,[host.id,b.id,c.id])
    assert.equal(p.mesh.peers.has(a.id),false)
    assert.deepEqual(p.log.rules.at(-1),{...rule,picks:['auto','auto','off','auto','auto']})
  }
})
