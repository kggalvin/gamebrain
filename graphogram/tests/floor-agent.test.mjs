import test from 'node:test'
import assert from 'node:assert/strict'
import {EventEmitter} from 'node:events'
import {Room,Roster} from '../room.js'

// Exercise the real host/guest handlers over in-memory DataConnections.
// PeerJS returns ArrayBuffers for small packets, typed arrays after chunking.
function channel(){
  const conn=new EventEmitter()
  Object.assign(conn,{open:true,label:'graphogram-v1',serialization:'binary',sent:[]})
  conn.close=()=>{conn.open=false}
  conn.send=raw=>{
    conn.sent.push(raw)
    const copy=structuredClone(raw)
    if(copy.audio?.byteLength>16300){
      const chunk=new Uint8Array(copy.audio.byteLength+6)
      chunk.set(new Uint8Array(copy.audio),3)
      copy.audio=chunk.subarray(3,-3)
    }
    conn.other?.emit('data',copy)
  }
  return conn
}

function table(t){
  globalThis.window={}
  const questions=[],turns=[[],[],[]]
  const [host,guest,third]=turns.map(list=>new Room({
    onAgentTurn:reply=>list.push(reply),
    onAgentQuestion:q=>questions.push(q)
  }))
  host.board=new Roster('Host',1)
  host._broadcast()
  for(const member of [guest,third]){
    const a=channel(),b=channel()
    a.other=b
    b.other=a
    host._incoming(a)
    member._outgoing(b)
    b.emit('open')
  }
  t.after(()=>{host.close();guest.close();third.close();delete globalThis.window})
  const agent=host.board.seats[1].id
  const ask={from:guest.state.me,agent,text:'Anyone there?'}
  const reply={from:ask.from,agent,question:ask.text,text:'I hear everyone.',audio:null}
  return {host,guest,third,questions,turns,agent,ask,reply}
}

test('Everyone delivers a single host-rendered MP3 to each current member, never to unadmitted links',t=>{
  const {host,guest,third,questions,turns,agent,ask,reply}=table(t)
  guest.floor('all')
  const waiting=channel()
  host._incoming(waiting)
  assert.equal(guest.askAgent(agent,'  Anyone there? '),true)
  assert.deepEqual(questions,[ask])
  assert.equal(guest.answerAgent(reply),false)
  const mp3=new Uint8Array(66000).fill(17)
  mp3.set([73,68,51])
  reply.audio=mp3.buffer
  assert.equal(host.answerAgent(reply),true)
  assert.equal(host.answerAgent(reply),false)
  assert.equal(waiting.sent.length,0)
  for(const member of [guest,third]){
    const sent=member.conn.other.sent.filter(packet=>packet.type==='agentTurn')
    assert.equal(sent.length,1)
    member.conn.emit('data',sent[0]) // a replay cannot play twice
  }
  for(const list of turns)assert.deepEqual(list,[reply])
  assert.ok(!JSON.stringify(host.state).includes(ask.text))
})

test('private chat and Talk to all never publish an agent exchange',t=>{
  const {host,guest,third,agent,questions,turns,reply}=table(t)
  host.connect(agent)
  const line=host.line
  for(const mode of ['one','off']){
    third.floor(mode)
    assert.equal(guest.askAgent(agent,'Hello?'),false)
    assert.equal(host.askAgent(agent,'Hello?'),false)
    assert.equal(host.answerAgent(reply),false)
    assert.equal(host.line,line)
  }
  assert.deepEqual(questions,[])
  assert.ok(turns.every(list=>!list.length))
  host.floor('all')
  assert.equal(host.askAgent(agent,reply.question),true)
  reply.from=host.board.host
  assert.equal(host.answerAgent(reply),true)
  assert.deepEqual(questions,[{from:host.board.host,agent,text:reply.question}])
  for(const list of turns)assert.deepEqual(list,[reply])
  assert.equal(host.line,line)
})

test('host binds sender to the current link, rate limits each guest and never trusts a guest answer',t=>{
  const {host,guest,third,agent,questions,turns,ask,reply}=table(t)
  host.floor('all')
  const send=data=>guest.conn.send(JSON.stringify(data))
  const request={type:'agentQuestion',from:third.state.me,agent,key:host.state.floor.key,text:ask.text}
  send({...reply,type:'agentTurn',key:request.key,serial:1})
  for(const bad of [{key:'old'},{agent:third.state.me},{agent:'unknown'},{text:' '},{text:1},{text:'a'.repeat(241)}])
    send({...request,...bad})
  assert.equal(questions.length,0)
  for(let i=0;i<9;i++)send(request)
  assert.deepEqual(questions,[ask,ask,ask])
  assert.equal(third.askAgent(agent,'Is anyone listening?'),true)
  assert.equal(questions.length,4)
  assert.ok(turns.every(list=>!list.length))
})

test('answers need a matching question, live seats and bounded audio and text',t=>{
  const {host,guest,agent,ask,reply}=table(t)
  host.floor('all')
  assert.equal(host.answerAgent(reply),false)
  for(const text of ['',null,'x'.repeat(241)])assert.equal(guest.askAgent(agent,text),false)
  assert.equal(guest.askAgent(agent,ask.text),true)
  for(const bad of [{text:''},{text:'x'.repeat(521)},{from:agent},{question:'other'},{audio:[]},
    {audio:new ArrayBuffer(8)},{audio:new Uint8Array(1000001).fill(255).buffer}])
    assert.equal(host.answerAgent({...reply,...bad}),false)
  host.removeBot(agent)
  assert.equal(host.answerAgent(reply),false)
  assert.equal(guest.askAgent(agent,ask.text),false)
})

test('leaving Everyone cancels unanswered questions and invalidates delayed packets across reentry',t=>{
  const {host,guest,agent,ask,reply,questions,turns}=table(t)
  host.floor('all')
  guest.askAgent(agent,ask.text)
  const packet=guest.conn.sent.at(-1)
  const stale={type:'agentTurn',serial:1,key:host.state.floor.key,...reply}
  host.floor('off')
  guest.conn.emit('data',stale)
  host.floor('all')
  guest.conn.emit('data',stale)
  guest.conn.send(packet)
  assert.equal(host.answerAgent(reply),false)
  assert.deepEqual(questions,[ask])
  assert.ok(turns.every(list=>!list.length))
})
