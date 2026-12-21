import test from 'node:test'
import assert from 'node:assert/strict'
import {scribeSession} from '../playtest/lab-scribe.mjs'

function mock(t,key,value){
  const old=Object.getOwnPropertyDescriptor(globalThis,key)
  Object.defineProperty(globalThis,key,{configurable:true,value})
  t.after(()=>{if(old)Object.defineProperty(globalThis,key,old);else delete globalThis[key]})
}
const tick=()=>new Promise(resolve=>setImmediate(resolve))
function setup(t){
  const link={url:'https://adapter.test/',code:'synthetic-pairing',until:Date.now()+30000}
  const calls=[],sockets=[],nodes=[],events=[],contexts=[],captures=[]
  const track={addEventListener(){},stop(){this.stopped=true}}
  const capture={getTracks:()=>[track]}
  mock(t,'sessionStorage',{getItem:()=>JSON.stringify(link)})
  mock(t,'localStorage',{getItem:()=>''})
  mock(t,'navigator',{mediaDevices:{async getUserMedia(options){
    captures.push(options)
    return capture
  }}})
  mock(t,'fetch',async(url,options)=>{
    calls.push({url,options})
    return {ok:true,json:async()=>({token:'temporary/token',model:'scribe_live'})}
  })
  mock(t,'AudioContext',class{
    constructor({sampleRate}){
      this.sampleRate=sampleRate
      this.audioWorklet={addModule:async()=>{}}
      contexts.push(this)
    }
    async resume(){}
    async close(){this.closed=true}
    createMediaStreamSource(){return {connect(){},disconnect(){}}}
  })
  mock(t,'AudioWorkletNode',class{
    constructor(){this.port={};nodes.push(this)}
    connect(){}
    disconnect(){this.disconnected=true}
  })
  mock(t,'WebSocket',class{
    constructor(url){this.url=new URL(url);this.sent=[];this.readyState=1;sockets.push(this)}
    send(json){this.sent.push(JSON.parse(json))}
    close(){this.closed=true;this.onclose()}
    emit(message_type,text){this.onmessage({data:JSON.stringify({message_type,text})})}
  })
  const session=scribeSession({
    state:()=>{},preview:s=>events.push(['partial',s]),
    final:s=>events.push(['final',s]),finish:s=>events.push(['finish',s])
  })
  t.after(()=>session.stop())
  return {calls,sockets,nodes,contexts,events,session,track,captures,capture,link}
}

test('a single-use token authenticates a VAD stream without sending credentials to the speech provider',async t=>{
  const {calls,sockets,nodes,events,contexts,session,track,captures}=setup(t)
  assert.equal(calls.length,0)
  await session.start()
  const [{url,options}]=calls
  assert.equal(url,'https://adapter.test/scribe')
  assert.equal(options.headers.Authorization,'Bearer synthetic-pairing')
  assert.equal(options.body,'{}')
  assert.equal(options.credentials,'omit')
  assert.equal(options.redirect,'error')
  const [ws]=sockets
  assert.equal(ws.url.origin,'wss://api.elevenlabs.io')
  assert.equal(ws.url.searchParams.get('token'),'temporary/token')
  assert.equal(ws.url.searchParams.get('commit_strategy'),'vad')
  assert.equal(ws.url.searchParams.get('audio_format'),'pcm_16000')
  assert.doesNotMatch(ws.url.href,/synthetic-pairing/)
  assert.equal(captures.length,0)
  ws.emit('session_started')
  await tick()
  assert.equal(captures.length,1)
  const forward=nodes[0].port.onmessage
  forward({data:new Uint8Array([0,1,2]).buffer})
  assert.deepEqual(ws.sent,[{message_type:'input_audio_chunk',audio_base_64:'AAEC',sample_rate:16000}])
  ws.emit('partial_transcript','Li')
  ws.emit('committed_transcript','Light.')
  ws.emit('committed_transcript','Light.')
  forward({data:new ArrayBuffer(2)})
  assert.equal(ws.sent.length,1)
  assert.deepEqual(events,[['partial','Li'],['final','Light.'],['finish','']])
  assert.ok(track.stopped&&contexts[0].closed&&nodes[0].disconnected&&ws.closed)
})

test('auth failures and cancellation before handshake never request the microphone',async t=>{
  const {session,captures,sockets,events,contexts}=setup(t)
  mock(t,'fetch',async()=>({ok:false}))
  await session.start()
  assert.equal(captures.length,0)
  assert.equal(sockets.length,0)
  assert.ok(contexts[0].closed)
  assert.match(events[0][1],/unavailable/)
})

test('cancellation releases a microphone granted after the session closed',async t=>{
  const {session,capture,track,sockets,nodes,events}=setup(t)
  let grant
  navigator.mediaDevices.getUserMedia=()=>new Promise(resolve=>{grant=resolve})
  await session.start()
  sockets[0].emit('session_started')
  session.stop()
  grant(capture)
  await tick()
  assert.equal(nodes.length,0)
  assert.equal(track.stopped,true)
  assert.deepEqual(events,[['finish','']])
})

test('revoking pairing stops the next chunk and suppresses late transcripts',async t=>{
  const {session,track,sockets,nodes,link,events}=setup(t)
  await session.start()
  sockets[0].emit('session_started')
  await tick()
  link.until=0
  nodes[0].port.onmessage({data:new ArrayBuffer(12)})
  sockets[0].emit('committed_transcript','late')
  assert.equal(sockets[0].sent.length,0)
  assert.equal(track.stopped,true)
  assert.equal(events.length,1)
  assert.equal(events[0][0],'finish')
})

test('the worklet emits little-endian 16-bit mono PCM with bounded samples',async t=>{
  let Processor,block
  mock(t,'AudioWorkletProcessor',class{constructor(){this.port={postMessage:b=>block=b}}})
  mock(t,'registerProcessor',(_,C)=>Processor=C)
  await import('../playtest/lab-scribe-pcm.mjs')
  const processor=new Processor()
  const input=new Float32Array(128)
  input.set([-2,0,1,2])
  for(let i=0;i<12;i++)processor.process([[input]])
  assert.equal(block.byteLength,3072)
  assert.deepEqual([...new Uint8Array(block).slice(0,8)],[0,128,0,0,255,127,255,127])
})
