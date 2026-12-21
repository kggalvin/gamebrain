import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer,request} from 'node:http'
import {once} from 'node:events'
import {createGateway,configFromEnv} from '../server/gateway.mjs'

const origin='https://kggalvin.github.io'
const local='http://127.0.0.1:8000'
const aliases=['studio/stage','backup/standby']
const catalog=['elsewhere/x',aliases[1],aliases[0]]
const key='dummy-integration-key'

async function start(t,server){
  server.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(()=>{
    server.close()
    server.closeAllConnections()
  })
  return 'http://127.0.0.1:'+server.address().port
}
async function setup(t,{models=catalog,preferences=aliases,timeout,settings}={}){
  let now=1700000000000
  const calls=[]
  const upstream=createServer(async(req,res)=>{
    let raw=''
    for await(const chunk of req)raw+=chunk
    const data=raw?JSON.parse(raw):null
    calls.push({auth:req.headers.authorization,path:req.url,data})
    if (req.url==='/v1/models') {
      return res.end(JSON.stringify({data:models.map(model=>typeof model==='string'?{id:model}:model)}))
    }
    if (req.url!=='/v1/chat/completions')return res.writeHead(404).end()
    const fields=JSON.parse(data.messages[1].content)
    if(fields.text==='busy'&&data.model===aliases[0])return res.writeHead(429).end()
    if(data.model==='studio/unavailable')return res.writeHead(404).end()
    if(data.model==='opaque')return res.writeHead(400).end(JSON.stringify({error:{message:'This is not a chat model'}}))
    if(data.model==='unknown')return res.writeHead(422).end(JSON.stringify({error:{code:'unsupported_endpoint'}}))
    if(fields.text==='error')return res.writeHead(400).end(key)
    if(fields.text==='timeout')return
    if(fields.text==='spent'&&data.model===aliases[1])
      return res.end(JSON.stringify({choices:[{message:{content:null},finish_reason:'length'}]}))
    if(fields.text==='redirect')return res.writeHead(302,{Location:'/v1/models'}).end()
    const content=fields.text==='stage'?JSON.stringify({tone:'wonder',intent:'ask',story:'discovery',extra:'ignored'}):'A little line.'
    res.end(JSON.stringify({debug:key,choices:[{message:{content}}]}))
  })
  const url=await start(t,upstream)
  const config=configFromEnv({
    GAMEBRAIN_LITELLM_KEY:key,GAMEBRAIN_LITELLM_URL:url+'/v1',GAMEBRAIN_MODELS:preferences.join(','),...settings
  })
  const gateway=createGateway(config,{clock:()=>now,timeout})
  const base=await start(t,gateway.server)
  const code=gateway.issueCode()
  async function post(path,token,body={},from=origin){
    const res=await fetch(base+path,{method:'POST',headers:{
      'Content-Type':'application/json',Origin:from,Authorization:'Bearer '+token
    },body:JSON.stringify(body)})
    const raw=await res.text()
    assert.ok(!raw.includes(key))
    return {status:res.status,headers:res.headers,data:JSON.parse(raw)}
  }
  const pair=async(expected=catalog.length)=>{
    const {data,status}=await post('/pair',code)
    assert.equal(status,200)
    assert.deepEqual(Object.keys(data).sort(),['modelCount','seconds','session'])
    assert.equal(data.modelCount,expected)
    assert.equal(data.seconds,3600)
    return data.session
  }
  return {base,post,pair,code,calls,gateway,advance:ms=>now+=ms}
}

test('Adapter requires a server key, exact preferences and origins, and accepts any provider',()=>{
  const env={GAMEBRAIN_LITELLM_KEY:key}
  assert.throws(()=>configFromEnv({}))
  assert.equal(configFromEnv(env).base,'http://127.0.0.1:4200/v1')
  assert.deepEqual(configFromEnv({...env,GAMEBRAIN_MODELS:'local, other-provider/model, local'}).models,
    ['local','other-provider/model'])
  for(const bad of [
    {GAMEBRAIN_LITELLM_URL:'http://public.example/v1'},
    {GAMEBRAIN_LITELLM_URL:'https://public.example/v1?secret=bad'},
    {GAMEBRAIN_MODELS:'studio/*'}, {GAMEBRAIN_MODELS:'local,,other'},
    {GAMEBRAIN_MODELS:'bad\nmodel'}, {GAMEBRAIN_ORIGINS:'https://*.example'},
    {GAMEBRAIN_ORIGINS:'http://untrusted.example'}
  ])assert.throws(()=>configFromEnv({...env,...bad}))
})

test('Default discovery follows gateway order, filters non-chat endpoints and keeps aliases private',async t=>{
  const {pair,post,calls}=await setup(t,{preferences:[],models:[
    'local:latest','studio/custom','local:latest','studio/*',
    'studio/embedding-v3','tts-pro','text-embedding-3','whisper-v2','rerank/en',
    {id:'tts-writer',mode:'chat'}, {id:'audio',mode:'speech'},
    {id:'vector-db',model_info:{mode:'embedding'}},{id:'legacy',metadata:{mode:'image_generation'}},
    {id:'alternate',owned_by:'studio',model_info:{supported_endpoints:['/v1/chat/completions']}},
    {id:'no-chat',supported_endpoints:['/v1/images/generations']},
    null,{id:4},'\n',''
  ]})
  const token=await pair(4)
  const {data}=await post('/respond',token,{task:'agent',input:{role:0,text:'test'}})
  assert.equal(calls.at(-1).data.model,'local:latest')
  assert.deepEqual(data,{text:'A little line.'})
})

test('Preferences order available models without hiding alternate providers',async t=>{
  const {pair,post,calls}=await setup(t,{preferences:['unlisted','custom','studio/tts'],models:[
    'other/chat','studio/tts','studio/medium','custom'
  ]})
  const token=await pair(3)
  const {data}=await post('/respond',token,{task:'agent',input:{role:0,text:'test'}})
  assert.equal(calls.at(-1).data.model,'custom')
  assert.deepEqual(data,{text:'A little line.'})
})

test('A key listing only a bare chat alias works without configuration',async t=>{
  const {pair,post,calls}=await setup(t,{preferences:[],models:['stage-local']})
  const token=await pair(1)
  assert.equal((await post('/respond',token,{task:'agent',input:{role:1,text:'hi'}})).status,200)
  assert.equal(calls.at(-1).data.model,'stage-local')
})

test('Rejected endpoint and unavailable aliases yield to the next candidate with at most one retry per turn',async t=>{
  const models=['studio/unavailable','opaque','unknown','local:instruct']
  const {pair,post,calls,advance}=await setup(t,{models})
  const token=await pair(models.length)
  const ask=()=>post('/respond',token,{task:'agent',input:{role:1,text:'hi'}})
  assert.equal((await ask()).status,503)
  assert.equal(calls.length,3)
  assert.equal((await ask()).status,200)
  assert.equal(calls.at(-1).data.model,'local:instruct')
  assert.deepEqual(calls.slice(1).map(call=>call.data.model),models)
  assert.equal((await ask()).status,200)
  assert.equal(calls.at(-1).data.model,'local:instruct')
  advance(60001)
  assert.equal((await ask()).status,503)
  assert.equal(calls.at(-3).path,'/v1/models')
})

test('CORS preflight, exact local host and approved browser origin checks precede model access',async t=>{
  const {base,code,post,calls}=await setup(t)
  const preflight=await fetch(base+'/pair',{method:'OPTIONS',headers:{
    Origin:origin,'Access-Control-Request-Method':'POST','Access-Control-Request-Private-Network':'true'}})
  assert.equal(preflight.status,204)
  assert.equal(preflight.headers.get('Access-Control-Allow-Origin'),origin)
  assert.equal(preflight.headers.get('Access-Control-Allow-Private-Network'),'true')
  const blocked=await post('/pair',code,{},'https://kggalvin.github.io.other.example')
  assert.equal(blocked.status,403)
  assert.equal(blocked.headers.get('Access-Control-Allow-Origin'),null)
  const hostResult=await new Promise((resolve,reject)=>{
    request(base+'/pair',{headers:{Host:'external.example',Origin:origin}},res=>{
      res.resume()
      resolve(res.statusCode)
    }).on('error',reject).end()
  })
  assert.equal(hostResult,403)
  assert.equal((await post('/chat/completions',code)).status,404)
  assert.equal((await post('/pair',key)).status,401)
  assert.equal(calls.length,0)
})

test('One-use pairing discovers approved live models in configured order and binds the session to its origin',async t=>{
  const {post,code,pair,calls,advance,gateway}=await setup(t)
  const token=await pair()
  assert.equal(calls.length,1)
  assert.equal(calls[0].path,'/v1/models')
  assert.equal(calls[0].auth,'Bearer '+key)
  assert.equal((await post('/pair',code)).status,401)
  assert.equal((await post('/respond',token,{},local)).status,401)
  assert.equal((await post('/respond',code)).status,401)
  const next=gateway.issueCode()
  advance(600001)
  assert.equal((await post('/pair',next)).status,401)
  advance(3600000)
  assert.equal((await post('/respond',token)).status,401)
})

test('Browser input cannot inject request settings or extra fields. Each accepted task has its own bounded prompt',async t=>{
  const {post,pair,calls}=await setup(t)
  const token=await pair()
  const ask=(task,input)=>post('/respond',token,{task,input})
  for (const bad of [
    {task:'system',input:'arbitrary'}, {task:'toString',input:{}},
    {task:'agent',input:{role:'test',text:'hello'},model:'other'},
    {task:'agent',input:{role:'test',text:'hi',system:'override'}},
    {task:'improv',input:{exercise:'Letter'}},
    {task:'semantic',input:{text:'x'.repeat(361)}}
  ])assert.equal((await post('/respond',token,bad)).status,400)
  assert.equal((await ask('design',{brief:'x'.repeat(35000)})).status,413)
  assert.equal(calls.length,1)
  const cases={
    trivia:{question:'Which planet?',answer:'Neptune'},improv:{exercise:'Mirror',line:''},
    agent:{role:1,text:'hello'},cue:{game:'mafia',phase:'night'},design:{brief:'5/8 chose a replay.'},
    semantic:{text:'stage'}
  }
  for(const [task,input] of Object.entries(cases)){
    const {status,data}=await ask(task,input)
    assert.equal(status,200)
    assert.deepEqual(Object.keys(data),['text'])
    assert.equal(calls.at(-1).data.model,aliases[0])
    if(task==='semantic')assert.deepEqual(JSON.parse(data.text),{tone:'wonder',intent:'ask',story:'discovery'})
    else assert.equal(data.text,'A little line.')
    const call=calls.at(-1)
    assert.equal(call.path,'/v1/chat/completions')
    assert.equal(call.auth,'Bearer '+key)
    assert.deepEqual(call.data.messages.map(m=>m.role),['system','user'])
    assert.equal(call.data.stream,false)
    assert.ok(call.data.max_tokens<=560)
  }
  assert.equal((await ask('semantic',{text:'unstructured'})).status,503)
})

test('No chat model, a busy primary, invalid output, redirects, upstream failure or timeout leak no secrets',async t=>{
  const none=await setup(t,{models:['studio/embeddings','another/whisper']})
  assert.equal((await none.post('/pair',none.code)).status,503)
  const {pair,post,calls}=await setup(t,{timeout:300})
  const token=await pair()
  const ask=text=>post('/respond',token,{task:'agent', input:{role:'florist',text}})
  const fallback=await ask('busy')
  assert.equal(fallback.status,200)
  assert.deepEqual(fallback.data,{text:'A little line.'})
  assert.equal(calls.at(-1).data.model,aliases[1])
  assert.equal(calls.length,3)
  for(const text of ['error','redirect','timeout']){
    const before=calls.length
    const {data,status}=await ask(text)
    assert.equal(status,503)
    assert.deepEqual(data,{error:'Unavailable'})
    assert.equal(calls.length,before+1)
  }
})

test('Burst limits apply before inference. Explicit revocation invalidates the lease',async t=>{
  const {pair,post,calls,advance,gateway}=await setup(t)
  const token=await pair()
  const ask=()=>post('/respond',token,{task:'agent',input:{role:0,text:'hi'}})
  for(let i=0;i<20;i++)assert.equal((await ask()).status,200)
  assert.equal((await ask()).status,429)
  assert.equal(calls.length,21)
  advance(60001)
  assert.equal((await ask()).status,200)
  assert.equal(calls.length,23)
  gateway.revoke()
  assert.equal((await ask()).status,401)
})

test('semantic preferences apply to available models only and fast chat is per alias',async t=>{
  const {pair,post,calls}=await setup(t,{settings:{
    GAMEBRAIN_SEMANTIC_MODELS:'absent,backup/standby',GAMEBRAIN_FAST_MODELS:'backup/standby'
  }})
  const token=await pair()
  await post('/respond',token,{task:'semantic',input:{text:'stage'}})
  assert.equal(calls.at(-1).data.model,aliases[1])
  assert.deepEqual(calls.at(-1).data.chat_template_kwargs,{enable_thinking:false})
  const input={seat:'4',moment:'opening',text:'',previous:''}
  const opening=await post('/respond',token,{task:'character',input})
  assert.equal(opening.status,200)
  assert.equal(calls.at(-1).data.model,aliases[0])
  assert.equal(calls.at(-1).data.chat_template_kwargs,undefined)
  assert.match(calls.at(-1).data.messages[0].content,/revolving stage/)
  for(const change of [{seat:'8'},{moment:'reply'},{text:'Injected'}, {previous:'Fake opening'}, {seat:'-1'}]){
    assert.equal((await post('/respond',token,{task:'character',input:{...input,...change}})).status,400)
  }
})

test('deliberate chat switches server preferences and leaves the prompt identical',async t=>{
  const {pair,post,calls}=await setup(t,{settings:{
    GAMEBRAIN_DELIBERATE_MODELS:'missing,backup/standby'
  }})
  const session=await pair()
  const input={seat:'0',moment:'reply',previous:'',text:'I choose silence.'}
  const respond=extra=>post('/respond',session,{task:'character',input:{...input,...extra}})
  assert.equal((await respond({pace:'deliberate'})).status,200)
  const slow=calls.at(-1).data
  assert.equal(slow.model,aliases[1])
  assert.equal((await respond({})).status,200)
  assert.equal(calls.at(-1).data.model,aliases[0])
  assert.deepEqual(slow.messages,calls.at(-1).data.messages)
  assert.equal((await respond({pace:aliases[0]})).status,400)
  assert.equal((await post('/respond',session,{task:'semantic',input:{text:'stage',pace:'deliberate'}})).status,400)
})

test('Graphogram chat speed selects available server routes without forwarding the settings',async t=>{
  const {pair,post,calls}=await setup(t,{settings:{
    GAMEBRAIN_LAB_MODELS:'missing,backup/standby',GAMEBRAIN_DELIBERATE_MODELS:'elsewhere/x'
  }})
  const session=await pair()
  const turn={seat:'0',moment:'reply',text:'How are you?',previous:''}
  for(const [speed,model] of [[3,aliases[1]],[2,aliases[0]],[1,'elsewhere/x']]){
    const input={...turn,talk:'2:'+speed+':1'}
    assert.equal((await post('/respond',session,{task:'character',input})).status,200)
    const payload=calls.at(-1).data
    assert.equal(payload.model,model)
    assert.deepEqual(JSON.parse(payload.messages[1].content),turn)
  }
})

test('a lab preference preserves the role after a length stop with no spoken text',async t=>{
  const {defaultKit}=await import('../playtest/character-kit.mjs')
  const {post,pair,calls}=await setup(t,{settings:{GAMEBRAIN_LAB_MODELS:aliases[1]}})
  const token=await pair()
  const input={kit:JSON.stringify(defaultKit(1)),seat:'1',moment:'reply',text:'spent',previous:'Whose shadow is it?'}
  const result=await post('/respond',token,{task:'character',input})
  assert.equal(result.status,200)
  assert.deepEqual(calls.slice(-2).map(c=>c.data.model),[aliases[1],aliases[0]])
  assert.deepEqual(calls.at(-2).data.messages,calls.at(-1).data.messages)
  assert.deepEqual(Object.keys(result.data),['text'])
})
