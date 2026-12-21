import test from 'node:test'
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {createServer} from 'node:http'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {configFromEnv,createGateway} from '../server/gateway.mjs'
import {speechConfig} from '../server/speech.mjs'

const origin='http://localhost:8000'
const directKey='test-only-direct-credential',gatewayKey='test-only-gateway-credential'
const direct={id:'reed',label:'Reed',route:'direct',voice:'private-reed',model:'private-studio'}
const routed={id:'bell',label:'Bell',route:'gateway',voice:'private-bell',model:'private-speech'}
const speech={voice:'reed',text:'  The tide is turning.  '}
const chat={task:'agent',input:{role:1,text:'Hello'}}
const audio=Buffer.concat([Buffer.from('ID3'),Buffer.alloc(160,0xe7)])
const frame=Buffer.concat([Buffer.from([0xff,0xfb]),Buffer.alloc(160,0x48)])
const ticket='short-lived-test-ticket'

function files(t){
  const dir=mkdtempSync(join(tmpdir(),'gamebrain-voice-'))
  t.after(()=>rmSync(dir,{force:true,recursive:true}))
  const file=join(dir,'voices.json'),keyFile=join(dir,'voice.key')
  writeFileSync(keyFile,directKey+'\n',{mode:0o600})
  const write=data=>writeFileSync(file,JSON.stringify(data),{mode:0o600})
  return {file,keyFile,write}
}

async function start(t,server){
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{server.close();server.closeAllConnections()})
  return 'http://127.0.0.1:'+server.address().port
}

async function setup(t,{gateway=false,discovery=200,directEnabled=true,respond}={}){
  const calls=[],upstream=[]
  const {file,keyFile,write}=files(t)
  write({voices:[direct,routed],keyFile:directEnabled?keyFile:undefined,scribe:'scribe-test',effects:true})
  const base=await start(t,createServer((req,res)=>{
    upstream.push({path:req.url,auth:req.headers.authorization})
    if(req.url==='/v1/models')return res.writeHead(discovery).end(JSON.stringify({data:[{id:'private-chat'}]}))
    if(req.url==='/v1/chat/completions')return res.end(JSON.stringify({choices:[{message:{content:'Hello there.'}}]}))
    res.writeHead(404).end()
  }))
  const config=configFromEnv({
    GAMEBRAIN_VOICE_CONFIG:file,GAMEBRAIN_LITELLM_URL:base+'/v1',
    GAMEBRAIN_LITELLM_KEY:gateway?gatewayKey:undefined
  })
  let now=0
  const adapter=createGateway(config,{clock:()=>now,voiceFetch:async(url,options)=>{
    calls.push({url,...options,body:JSON.parse(options.body)})
    if(respond)return respond(calls.length,options.signal)
    if(url.endsWith('/realtime_scribe'))return Response.json({token:ticket,debug:directKey})
    return new Response(url.endsWith('/audio/speech')?frame:audio,{headers:{'X-Private':directKey}})
  }})
  const app=await start(t,adapter.server)
  async function post(path,token,body={},from=origin){
    const headers={Origin:from,'Content-Type':'application/json'}
    if(token)headers.Authorization='Bearer '+token
    const res=await fetch(app+path,{method:'POST',headers,body:JSON.stringify(body)})
    const bytes=Buffer.from(await res.arrayBuffer())
    assert.equal(res.headers.get('cache-control'),'no-store')
    assert.equal(res.headers.get('x-content-type-options'),'nosniff')
    for(const value of [directKey,gatewayKey,base,file,keyFile,direct.model,direct.voice,routed.model,routed.voice,'private-chat']){
      assert.ok(!bytes.includes(value)&&!JSON.stringify([...res.headers]).includes(value))
    }
    const type=res.headers.get('content-type')
    const data=type==='application/json'?JSON.parse(bytes):bytes
    if(res.status>=400)assert.deepEqual(data,{error:'Unavailable'})
    return {status:res.status,type,data}
  }
  async function pair(){
    const {status,data}=await post('/pair',adapter.issueCode())
    assert.equal(status,200)
    const chatEnabled=gateway&&discovery===200
    assert.equal(data.modelCount,chatEnabled?1:0)
    assert.equal(data.voiceOnly,chatEnabled?undefined:true)
    return data.session
  }
  return {post,pair,adapter,base,upstream,calls,advance:ms=>now+=ms}
}

test('A voice-only adapter requires a file-backed key and an unambiguous catalog',t=>{
  const {file,keyFile,write}=files(t)
  const load=()=>configFromEnv({GAMEBRAIN_VOICE_CONFIG:file})
  assert.throws(load)
  write({voices:[direct],key:directKey})
  assert.throws(load)
  for(const voices of [[direct,direct],[{...direct,voice:'../other'}],[{...direct,label:'Two\nlines'}],
    [{...direct,route:'other'}],[{...direct,model:''}],Array.from({length:21},(_,i)=>({...direct,id:String(i)}))]){
    write({voices,keyFile})
    assert.equal(speechConfig(file),null)
    assert.throws(load)
  }
  write({voices:[direct],keyFile})
  writeFileSync(keyFile,'short')
  assert.throws(load)
})

test('Only an unexpired paired session at its original origin may use voice endpoints',async t=>{
  const {post,pair,adapter,calls,advance}=await setup(t)
  const code=adapter.issueCode()
  for(const path of ['/voices','/speech','/effect','/scribe']){
    assert.equal((await post(path)).status,401)
    assert.equal((await post(path,code)).status,401)
  }
  const token=await pair()
  assert.equal((await post('/speech',token,speech,'https://untrusted.example')).status,403)
  assert.equal((await post('/speech',token,speech,'http://127.0.0.1:8000')).status,401)
  advance(3600000)
  assert.equal((await post('/speech',token,speech)).status,401)
  const another=await pair()
  adapter.revoke()
  assert.equal((await post('/voices',another)).status,401)
  assert.equal(calls.length,0)
})

test('Voice-only pairing disables chat when discovery is skipped or unavailable',async t=>{
  for(const gateway of [false,true]){
    const {post,pair,calls,upstream}=await setup(t,{gateway,discovery:503})
    const token=await pair()
    assert.equal((await post('/respond',token,chat)).status,403)
    assert.deepEqual(await post('/speech',token,speech),{status:200,type:'audio/mpeg',data:audio})
    assert.equal(calls.length,1)
    assert.deepEqual(upstream.map(u=>u.path),gateway?['/v1/models']:[])
    if(!gateway)assert.deepEqual((await post('/voices',token)).data,{voices:[{id:'reed',label:'Reed',via:'ElevenLabs'}]})
  }
})

test('Public aliases select server-owned URLs, voices, formats and separate provider credentials',async t=>{
  const {post,pair,calls,base,upstream}=await setup(t,{gateway:true})
  const token=await pair()
  assert.deepEqual((await post('/voices',token)).data,{voices:[
    {id:'reed',label:'Reed',via:'ElevenLabs'},{id:'bell',label:'Bell',via:'Gateway'}
  ]})
  assert.deepEqual(await post('/speech',token,speech),{status:200,type:'audio/mpeg',data:audio})
  assert.deepEqual(await post('/speech',token,{...speech,voice:'bell'}),{status:200,type:'audio/mpeg',data:frame})
  assert.deepEqual(await post('/effect',token,{text:'  Rain  '}),{status:200,type:'audio/mpeg',data:audio})
  assert.deepEqual((await post('/scribe',token)).data,{token:ticket,model:'scribe-test'})
  assert.equal((await post('/respond',token,chat)).status,200)
  assert.deepEqual(upstream.map(u=>u.path),['/v1/models','/v1/chat/completions'])
  assert.ok(upstream.every(u=>u.auth==='Bearer '+gatewayKey))
  const api='https://api.elevenlabs.io/v1'
  assert.deepEqual(calls.map(c=>[c.url,c.body]),[
    [api+'/text-to-speech/'+direct.voice+'?output_format=mp3_44100_128',{text:speech.text.trim(),model_id:direct.model}],
    [base+'/v1/audio/speech',{input:speech.text.trim(),voice:routed.voice,model:routed.model,response_format:'mp3'}],
    [api+'/sound-generation',{text:'Rain',duration_seconds:2}],
    [api+'/single-use-token/realtime_scribe',{max_session_duration_seconds:60}]
  ])
  for(const [index,call] of calls.entries()){
    assert.equal(call.method,'POST')
    assert.equal(call.redirect,'error')
    assert.ok(call.signal instanceof AbortSignal)
    const auth=index===1?{Authorization:'Bearer '+gatewayKey}:{'xi-api-key':directKey}
    assert.deepEqual(call.headers,{...auth,'Content-Type':'application/json'})
  }
})

test('A gateway-only session cannot access a direct voice, effect or transcription ticket',async t=>{
  const {post,pair,calls}=await setup(t,{gateway:true,directEnabled:false})
  const token=await pair()
  assert.deepEqual((await post('/voices',token)).data,{voices:[{id:'bell',label:'Bell',via:'Gateway'}]})
  assert.equal((await post('/effect',token,{text:'Rain'})).status,400)
  assert.equal((await post('/scribe',token)).status,400)
  assert.equal((await post('/speech',token,speech)).status,400)
  assert.equal(calls.length,0)
  assert.equal((await post('/speech',token,{...speech,voice:'bell'})).status,200)
})

test('Unexpected fields, private voice identifiers and unbounded text never reach a provider',async t=>{
  const {post,pair,calls}=await setup(t)
  const token=await pair()
  for(const body of [null,[],{},speech.text,{voice:'reed'},{...speech,voice:direct.voice},
    {...speech,voice:'constructor'},{...speech,voice:['reed']},{...speech,model:'override'},
    {...speech,url:'https://other.example'},{...speech,key:'override'},...['','  ',0,'line\nbreak','x'.repeat(241)].map(text=>({...speech,text}))]){
    assert.equal((await post('/speech',token,body)).status,400)
  }
  assert.equal((await post('/speech',token,{...speech,text:'x'.repeat(2049)})).status,413)
  assert.equal((await post('/voices',token,{list:true})).status,400)
  assert.equal((await post('/scribe',token,{duration:200})).status,400)
  assert.equal((await post('/effect',token,{text:'Rain',duration:20})).status,400)
  assert.equal(calls.length,0)
  assert.equal((await post('/speech',token,{...speech,text:'x'.repeat(240)})).status,200)
})

test('Provider errors, invalid audio and unusable tickets return one generic failure without retry',async t=>{
  const responses=[
    ()=>new Response(directKey,{status:429}),
    ()=>{throw Error(gatewayKey)},
    ()=>new Response(Buffer.alloc(1000)),
    ()=>new Response('ID3'),
    ()=>new Response(Buffer.concat([audio,Buffer.alloc(1800000)])),
    ()=>Response.json({token:directKey}),
    ()=>Response.json({token:'bad'}),
    ()=>Response.json({token:ticket,extra:'x'.repeat(8192)}),
    ()=>new Response('bad JSON')
  ]
  const {post,pair,calls}=await setup(t,{respond:i=>responses[i-1]?.()??new Response(audio)})
  const token=await pair()
  for(let i=0;i<responses.length;i++){
    const res=i<5?await post('/speech',token,speech):await post('/scribe',token)
    assert.equal(res.status,503)
    assert.equal(calls.length,i+1)
  }
  assert.equal((await post('/speech',token,speech)).status,200)
})

test('All sessions share a rolling media budget while effect limits stay per session',async t=>{
  const {post,pair,calls,advance}=await setup(t)
  const one=await pair(),two=await pair()
  const effect=token=>post('/effect',token,{text:'Rain'})
  for(let i=0;i<8;i++)assert.equal((await effect(one)).status,200)
  assert.equal((await effect(one)).status,429)
  for(let i=0;i<8;i++)assert.equal((await post('/speech',two,speech)).status,200)
  assert.equal((await post('/scribe',one)).status,429)
  assert.equal((await effect(two)).status,429)
  assert.equal((await post('/voices',one)).status,200)
  assert.equal(calls.length,16)
  advance(60000)
  assert.equal((await effect(one)).status,429)
  assert.equal((await effect(two)).status,200)
  assert.equal((await post('/scribe',one)).status,200)
})

test('Speech and transcription budgets stay separate for the full lease',async t=>{
  const {post,pair,calls,advance}=await setup(t)
  const token=await pair()
  for(const [path,body,max] of [['/speech',speech,80],['/scribe',{},40]]){
    for(let i=0;i<max;i++){
      if(i%16===0)advance(60000)
      assert.equal((await post(path,token,body)).status,200)
    }
    advance(60000)
    assert.equal((await post(path,token,body)).status,429)
  }
  assert.equal(calls.length,120)
  assert.equal((await post('/speech',await pair(),speech)).status,200)
})

test('Two busy voice requests block a third across sessions and free both slots on completion',async t=>{
  let ready,release
  const busy=new Promise(resolve=>{ready=resolve})
  const gate=new Promise(resolve=>{release=resolve})
  const {post,pair,calls}=await setup(t,{respond:async i=>{
    if(i===2)ready()
    await gate
    return new Response(audio)
  }})
  const one=await pair(),two=await pair()
  const pending=[post('/speech',one,speech),post('/effect',one,{text:'Rain'})]
  try{
    assert.equal(await Promise.race([busy,...pending]),undefined)
    assert.equal((await post('/speech',two,speech)).status,429)
    assert.equal(calls.length,2)
  }finally{release()}
  assert.deepEqual((await Promise.all(pending)).map(r=>r.status),[200,200])
  assert.equal((await post('/speech',two,speech)).status,200)
})
