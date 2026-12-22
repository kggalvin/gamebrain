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

test('a pending player has no seat, hand data or media until the host approves',async t=>{
  const host=player(t),guest=player(t),waiting=player(t)
  join(host,guest)
  let admit
  host.ui.admit=id=>new Promise(resolve=>{
    assert.equal(id,waiting.id)
    admit=resolve
  })
  join(host,waiting)
  host.sendHands(hands,false)
  assert.deepEqual(waiting.log.inputs,[])
  assert.equal(host.mesh.peers.size,1)
  assert.equal(waiting.mesh.peers.size,0)
  admit(true)
  await Promise.resolve()
  assert.deepEqual(waiting.ids,[host.id,guest.id,waiting.id])
  assert.equal(host.mesh.peers.size,2)
  waiting.link.close()
  assert.deepEqual(guest.ids,[host.id,guest.id])
  guest.link.close()
  assert.deepEqual(host.ids,[host.id])
})

test('leaving, reconnecting with the same id and closing the host retire delayed admissions',async t=>{
  const host=player(t),a=player(t),b=player(t),duplicate=player(t)
  const queue=[],dismissed=[]
  host.ui.admit=id=>new Promise(resolve=>queue.push(resolve))
  host.ui.dismiss=id=>dismissed.push(id)
  join(host,a)
  duplicate.id=b.id=a.id
  join(host,duplicate)
  assert.equal(duplicate.closed,true)
  assert.equal(queue.length,1)
  a.link.close()
  join(host,b)
  queue[0](true)
  await Promise.resolve()
  assert.equal(host.ids.length,1)
  assert.deepEqual([...host.pending.keys()],[b.id])
  host.close()
  queue[1](true)
  await Promise.resolve()
  assert.equal(b.closed,true)
  assert.deepEqual(dismissed,[a.id,b.id])
  assert.equal(host.pending.size,0)
  assert.equal(host.mesh.peers.size,0)
})

test('failed prompts deny admission and only one approval can claim the last seat',async t=>{
  const host=player(t)
  for(const admit of [()=>{throw Error()},async()=>{throw Error()},async()=>false]){
    host.ui.admit=admit
    const refused=player(t)
    join(host,refused)
    await Promise.resolve()
    assert.equal(refused.closed,true)
    assert.equal(host.pending.size,0)
  }
  const a=player(t),b=player(t),answers=[],dismissed=[]
  host.capacity=2
  host.ui.admit=()=>new Promise(resolve=>answers.push(resolve))
  host.ui.dismiss=id=>dismissed.push(id)
  join(host,a)
  join(host,b)
  answers[1](true)
  answers[0](true)
  await Promise.resolve()
  assert.deepEqual(host.ids,[host.id,b.id])
  assert.deepEqual(dismissed,[a.id])
  assert.equal(a.closed,true)
  assert.equal(host.pending.size,0)
})

test('mask changes keep the live track and guest joins stop both preview and pending devices',async t=>{
  const room=player(t),preview=room.mesh
  const modes=[],stopped=[]
  const source=name=>({stop:()=>stopped.push(name)})
  assert.equal(room.mask,'person')
  preview.tracks.video=source('masked')
  preview.camera={source:source('camera'),feed:{setMode:mode=>modes.push(mode),close(){}}}
  room.setMask('hands')
  room.setMask('raw')
  room.setMask('person')
  assert.deepEqual(modes,['hands','person'])
  assert.deepEqual(stopped,[])

  let grant
  const old=Object.getOwnPropertyDescriptor(globalThis,'navigator')
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{
    mediaDevices:{getUserMedia:()=>new Promise(resolve=>{grant=resolve})}
  }})
  t.after(()=>old?Object.defineProperty(globalThis,'navigator',old):delete globalThis.navigator)
  preview.local={}
  const pending=room.toggleMic()
  // Close before PeerJS loads. No signaling service is used by this test.
  const opening=room.open('ABC')
  assert.equal(preview.closed,true)
  assert.deepEqual(stopped,['camera','masked'])
  assert.notEqual(room.mesh,preview)
  assert.equal(room.toggleCam(),undefined)
  assert.equal(room.toggleMic(),undefined)
  grant({getTracks:()=>[source('mic')]})
  room.close()
  await Promise.all([opening,pending])
  assert.deepEqual(stopped,['camera','masked','mic'])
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

test('seven concurrent ICE negotiations cannot starve video state or hand updates on either end',t=>{
  const host=player(t)
  const group=[host,...Array.from({length:7},()=>player(t))]
  for(const guest of group.slice(1))join(host,guest)
  const last=group.at(-1),others=group.slice(0,-1)
  const events=new Map()
  for(const p of group){
    const received=[]
    events.set(p,received)
    p.mesh.signal=(from,data)=>received.push([from,data.kind])
  }
  for(const p of others){
    for(let i=0;i<60;i++){
      const data={kind:'ice',candidate:{candidate:'candidate '+i}}
      last.emit('signal',data,p.id)
      p.emit('signal',data,last.id)
    }
  }
  for(const p of others){
    last.emit('signal',{kind:'media',rev:2,cam:true},p.id)
    p.emit('signal',{kind:'media',rev:2,cam:true},last.id)
    assert.equal(events.get(p).length,61)
    assert.deepEqual(events.get(p).at(-1),[last.id,'media'])
  }
  assert.equal(events.get(last).length,7*61)
  assert.deepEqual(events.get(last).slice(-7),others.map(p=>[p.id,'media']))
  last.sendHands(hands,false)
  for(const p of others)assert.deepEqual(p.log.inputs.at(-1),[last.id,hands,false])
  for(let i=0;i<100;i++)last.emit('signal',{kind:'ice'},host.id)
  assert.equal(events.get(host).filter(([,kind])=>kind==='ice').length,128)
})
