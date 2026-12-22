import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {setImmediate as tick,setTimeout as wait} from 'node:timers/promises'
import {JamRoom} from '../playtest/loop-parade/room.mjs'

function stream(audio={},video){
  return {getAudioTracks:()=>[audio],getVideoTracks:()=>video?[video]:[]}
}
function network(t){
  const peers=new Map(),offers=[]
  class Endpoint extends EventEmitter {
    constructor(peer,options){
      super()
      Object.assign(this,{peer,...options})
    }
    close(){
      if(this.closed)return
      this.open=false
      this.closed=true
      this.emit('close')
      this.other?.close()
    }
    send(data){
      assert.ok(this.open)
      const wire=JSON.stringify(data)
      queueMicrotask(()=>{if(this.other.open)this.other.emit('data',JSON.parse(wire))})
    }
    answer(media){
      assert.ok(!media.getVideoTracks().length||this.other.media.getVideoTracks().length,
        'the video sender must initiate an asymmetric call')
      queueMicrotask(()=>{
        if(this.closed)return
        this.open=this.other.open=true
        this.other.emit('stream',media)
        this.emit('stream',this.other.media)
      })
    }
  }
  class PeerClass extends EventEmitter {
    constructor(id){
      super()
      this.id=id
      this.edges=[]
      peers.set(id,this)
      queueMicrotask(()=>{if(!this.destroyed){this.open=true;this.emit('open',id)}})
    }
    endpoint(id,options){
      const out=new Endpoint(id,options)
      const incoming=new Endpoint(this.id,options)
      out.other=incoming
      incoming.other=out
      this.edges.push(out)
      peers.get(id)?.edges.push(incoming)
      return out
    }
    connect(id,options){
      const out=this.endpoint(id,options),to=peers.get(id)
      queueMicrotask(()=>{
        if(!to)return this.emit('error',{type:'peer-unavailable'})
        to.emit('connection',out.other)
        if(!out.closed)for(const end of [out.other,out]){end.open=true;end.emit('open')}
      })
      return out
    }
    call(id,media,options){
      const out=this.endpoint(id,options),to=peers.get(id)
      out.media=media
      offers.push(out)
      queueMicrotask(()=>{if(!out.closed)to?.emit('call',out.other)})
      return out
    }
    reconnect(){this.disconnected=false;this.open=true;this.emit('open',this.id)}
    destroy(){
      this.destroyed=true
      peers.delete(this.id)
      for(const edge of this.edges)edge.close()
      this.emit('close')
    }
  }
  const room=(extra={})=>{
    const streams=new Map(),games=[],actions=[],errors=[]
    const r=new JamRoom({PeerClass,onError:msg=>errors.push(msg),onAction:(...a)=>actions.push(a),
      onGame:m=>games.push(m),onStream:(id,s)=>s?streams.set(id,s):streams.delete(id),...extra})
    t.after(()=>r.leave())
    return Object.assign(r,{streams,games,actions,errors})
  }
  return {room,offers,peers}
}

test('six seats share one call per pair, reject a seventh and free a seat on leave',async t=>{
  const {room,offers}=network(t)
  const all=Array.from({length:7},()=>room()),[host,second,,,,,last]=all
  const audio=all.map(()=>stream())
  host.host('A',audio[0])
  const {code}=host.state
  assert.match(code,/^[A-Z]{6}$/)
  assert.equal(host.state.phase,'connecting')
  await tick()
  for(let i=1;i<7;i++)all[i].join(code.toLowerCase(),'Guest '+i,audio[i])
  await tick()
  for(const r of all.slice(0,6)){
    assert.equal(r.state.phase,'live')
    assert.equal(r.state.players.length,6)
    assert.equal(r.state.host,r===host)
    assert.equal(r.streams.size,5)
    assert.ok(!r.streams.has(r.state.me))
    assert.equal(r.streams.get(second.state.me),r===second?undefined:audio[1])
  }
  assert.equal(offers.length,15)
  assert.equal(last.state.phase,'offline')
  assert.match(last.errors[0],/six/)
  const old=second.state.me
  second.leave()
  await tick()
  assert.equal(host.streams.has(old),false)
  last.join(code,'Replacement',audio[6])
  await tick()
  assert.equal(last.streams.size,5)
  assert.equal(host.state.players.length,6)
  assert.ok(!host.state.players.some(p=>p.id===old))
  host.leave()
  await tick()
  assert.ok(all.every(r=>r.state.phase==='offline'&&!r.streams.size))
})

test('the camera owner offers video and track changes redial only affected pairs',async t=>{
  const {room,offers}=network(t)
  const host=room(),a=room(),b=room()
  const audio={stop:()=>assert.fail('local capture belongs to the page')}
  const original=stream(audio),camera=stream(audio,{})
  host.host('A',original)
  await tick()
  a.join(host.state.code,'B',stream())
  b.join(host.state.code,'C',stream())
  await tick()
  const id=host.state.me
  host.updateStream(camera)
  await tick()
  assert.equal(a.streams.get(id),camera)
  assert.equal(b.streams.get(id),camera)
  assert.equal(offers.length,5)
  host.updateStream(camera)
  await tick()
  assert.equal(offers.length,5)
  host.updateStream(original)
  await tick()
  assert.equal(offers.length,7)
  assert.equal(a.streams.get(id),original)
  const video=stream(a.stream.getAudioTracks()[0],{})
  a.updateStream(video)
  await wait(110)
  assert.equal(host.streams.get(a.state.me),video)
  assert.equal(b.streams.get(a.state.me),video)
  assert.equal(offers.length,9)
  a.updateStream(stream(video.getAudioTracks()[0]))
  await wait(110)
  assert.equal(a.state.phase,'live')
  assert.equal(host.streams.get(a.state.me).getVideoTracks().length,0)
})

test('a camera offer that beats the roster waits for the matching announcement',async t=>{
  const {room}=network(t)
  const host=room(),a=room(),b=room()
  host.host('Host',stream())
  await tick()
  a.join(host.code,'A',stream())
  b.join(host.code,'B',stream())
  await tick()
  const conn=host.links.get(b.state.me).conn
  const delayed=[],send=conn.send.bind(conn)
  conn.send=m=>delayed.push(m)
  const video=stream(a.stream.getAudioTracks()[0],{})
  a.updateStream(video)
  await tick()
  assert.ok(b.early.has(a.state.me))
  assert.ok(!b.streams.has(a.state.me))
  delayed.forEach(send)
  await tick()
  assert.equal(b.streams.get(a.state.me),video)
  assert.equal(b.early.size,0)
})

test('guest updates are bounded and cannot change identity or another player',async t=>{
  const {room}=network(t),host=room(),a=room()
  host.host('A',stream())
  await tick()
  a.join(host.state.code,' \n<Guest> ',stream())
  await tick()
  const conn=[...a.links.values()][0].conn
  conn.send({type:'update',player:{id:host.state.me,name:'A',host:true,mic:1,loops:9999,
    fx:Array(10).fill('<loud>'),agents:9,pad:-1,strike:'true',level:23,hit:'H'.repeat(200)}})
  await wait(110)
  const [owner,guest]=host.state.players
  assert.equal(owner.loops,0)
  assert.equal(guest.name,'Guest')
  assert.equal(guest.id,a.state.me)
  assert.equal(guest.host,undefined)
  assert.equal(guest.mic,false)
  assert.equal(guest.loops,64)
  assert.equal(guest.level,1)
  assert.equal(guest.hit.length,32)
  assert.deepEqual(guest.fx,Array(8).fill('loud'))
  assert.equal(guest.agents,4)
  assert.deepEqual(guest.faces,[])
  assert.equal(guest.pad,0)
  assert.equal(guest.strike,0)
  a.update({mic:true,loops:2,hit:'Hum',pad:33,strike:1,agents:3,fx:['Echo']})
  await wait(200)
  assert.equal(host.state.players[1].hit,'Hum')
  assert.equal(host.state.players[1].agents,3)
  assert.equal(host.state.players[1].pad,33)
  assert.equal(host.state.players[1].strike,1)
  assert.equal(host.state.players[1].mic,true)
})

test('the host bounds four singer timelines, clears muted samples and strips guest fields',async t=>{
  const {room}=network(t),host=room(),a=room()
  t.mock.method(Date,'now',()=>10000)
  host.host('Host',stream())
  a.join(host.code,'A',stream())
  await tick()
  const conn=[...a.links.values()][0].conn
  conn.send({type:'update',player:{agents:3,faces:[
    {sound:'Scream',fx:'Flutter',phrase:1e10,offset:9999,levels:'af'.repeat(100),secret:'x'},
    {sound:'Huff',fx:'Echo',phrase:5.8,muted:true,levels:'deadbeef',offset:23.7},
    {sound:'<img>',fx:'Other',phrase:-5,muted:1,levels:'f?0',offset:-1},
    {sound:'Sigh',fx:'Chorus',levels:[],phrase:'9',offset:'400'},
    {sound:'Hum',fx:'Echo',levels:'abc'}
  ]}})
  await tick()
  const guest=host.state.players[1]
  assert.equal(guest.agents,3)
  assert.deepEqual(guest.faces,[
    {sound:'Scream',fx:'Flutter',muted:false,phrase:1e9,levels:'af'.repeat(48),offset:3200},
    {sound:'Huff',fx:'Echo',muted:true,phrase:5,levels:'',offset:23},
    {sound:'Listening',fx:'—',muted:false,phrase:0,levels:'',offset:0},
    {sound:'Sigh',fx:'Chorus',muted:false,phrase:0,levels:'',offset:0}
  ])
  guest.faces[0].sound='Other'
  assert.equal(host.state.players[1].faces[0].sound,'Scream')
  conn.send({type:'update',player:{agents:2}})
  await tick()
  assert.equal(host.state.players[1].agents,2)
  assert.deepEqual(host.state.players[1].faces,[])
})

test('late arrivals receive the elapsed offset of a singer phrase through the roster',async t=>{
  const {room,offers}=network(t),host=room(),a=room(),b=room()
  let now=10000
  t.mock.method(Date,'now',()=>now)
  host.host('Host',stream())
  await tick()
  a.join(host.code,'A',stream())
  await tick()
  const phrase={sound:'Ooh',fx:'Slapback',muted:false,phrase:19,levels:'0123456789abcdef'.repeat(6),offset:40}
  a.update({agents:1,faces:[phrase]})
  now+=80
  await wait(110)
  assert.deepEqual(host.state.players[1].faces,[{...phrase,offset:120}])
  now+=500
  a.update({hit:'Hum'})
  await wait(110)
  now+=200
  b.join(host.code,'B',stream())
  await tick()
  assert.deepEqual(b.state.players[1].faces,[{...phrase,offset:820}])
  assert.equal(b.state.players[1].agents,1)
  now+=3000
  assert.equal(b.state.players[1].faces[0].offset,3200)
  a.update({faces:[{...phrase,sound:'Ahh',phrase:20,offset:0}]})
  await wait(200)
  assert.deepEqual(b.state.players[1].faces,[{...phrase,sound:'Ahh',phrase:20,offset:0}])
  assert.equal(offers.length,3)
  assert.deepEqual(b.games,[])
  assert.deepEqual(host.actions,[])
})

test('actions reach only the host and broadcasts only guests, including a new arrival',async t=>{
  const {room}=network(t)
  let count=0
  const host=room({onState:s=>{
    if(s.players.length>count&&s.phase==='live'){
      count=s.players.length
      host.broadcast({round:count})
    }
  }}),a=room(),b=room()
  host.host('Host',stream())
  await tick()
  a.join(host.state.code,'A',stream())
  b.join(host.state.code,'B',stream())
  await tick()
  assert.deepEqual(a.games,[{round:2},{round:3}])
  assert.deepEqual(b.games,[{round:3}])
  assert.equal(a.send({note:1}),true)
  assert.equal(host.send({note:2}),false)
  assert.equal(a.broadcast({round:4}),false)
  assert.equal(a.send('x'.repeat(2046)),true)
  for(const bad of ['x'.repeat(2047),'星'.repeat(700),NaN,undefined,()=>{},1n]){
    assert.equal(a.send(bad),false)
    assert.equal(host.broadcast(bad),false)
  }
  await tick()
  assert.deepEqual(host.actions,[[a.state.me,{note:1}],[a.state.me,'x'.repeat(2046)]])
  assert.deepEqual(host.games,[])
  assert.deepEqual(b.actions,[])
  assert.deepEqual(a.actions,[])
})

test('strangers get no media and old callbacks cannot affect a replacement room',async t=>{
  const {room}=network(t)
  const host=room(),guest=room()
  guest.join('?', 'Guest',stream())
  assert.equal(guest.state.phase,'offline')
  host.host('Host',stream())
  const first=host.peer
  host.leave()
  host.host('New',stream())
  await tick()
  const current=host.state
  first.emit('close')
  first.emit('error',{type:'peer-unavailable'})
  assert.deepEqual(host.state,current)
  let refused=false
  host.peer.emit('call',{peer:'stranger',close:()=>refused=true,answer:()=>assert.fail()})
  assert.ok(refused)
  guest.join(current.code,'Guest',stream())
  await tick()
  guest.peer.disconnected=true
  guest.peer.open=false
  guest._tick()
  await tick()
  assert.equal(guest.state.phase,'live')
  assert.equal(host.state.players.length,2)
  assert.equal(guest.links.size,1)
})
