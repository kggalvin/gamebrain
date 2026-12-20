import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createServer,request} from 'node:http'
import {once} from 'node:events'
import {createGateway,configFromEnv} from '../server/gateway.mjs'

const origin='https://kggalvin.github.io'
const local='http://127.0.0.1:8000'
const aliases=['nvidia/stage','nv-inference/standby']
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
async function setup(t,{models=aliases,timeout}={}){
  let now=1700000000000
  const calls=[]
  const upstream=createServer(async(req,res)=>{
    let raw=''
    for await(const chunk of req)raw+=chunk
    const data=raw?JSON.parse(raw):null
    calls.push({auth:req.headers.authorization,path:req.url,data})
    if (req.url==='/v1/models') {
      return res.end(JSON.stringify({data:['elsewhere/x',...models.slice().reverse()].map(id=>({id}))}))
    }
    if (req.url!=='/v1/chat/completions')return res.writeHead(404).end()
    const fields=JSON.parse(data.messages[1].content)
    if(fields.text==='busy'&&data.model===aliases[0])return res.writeHead(429).end()
    if(fields.text==='error')return res.writeHead(400).end(key)
    if(fields.text==='timeout')return
    if(fields.text==='redirect')return res.writeHead(302,{Location:'/v1/models'}).end()
    const content=fields.text==='stage'?JSON.stringify({tone:'wonder',intent:'ask',story:'discovery',extra:'ignored'}):'A little line.'
    res.end(JSON.stringify({debug:key,choices:[{message:{content}}]}))
  })
  const url=await start(t,upstream)
  const config=configFromEnv({
    GAMEBRAIN_LITELLM_KEY:key,GAMEBRAIN_LITELLM_URL:url+'/v1',GAMEBRAIN_MODELS:aliases.join(',')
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
  const pair=async()=>{
    const {data,status}=await post('/pair',code)
    assert.equal(status,200)
    assert.deepEqual(data.models,aliases)
    assert.equal(data.seconds,3600)
    return data.session
  }
  return {base,post,pair,code,calls,gateway,advance:ms=>now+=ms}
}

test('Adapter requires a server key and exact NVIDIA chat model aliases and origins',()=>{
  const env={GAMEBRAIN_LITELLM_KEY:key}
  assert.throws(()=>configFromEnv({}))
  assert.equal(configFromEnv(env).base,'http://127.0.0.1:4200/v1')
  for(const bad of [
    {GAMEBRAIN_LITELLM_URL:'http://public.example/v1'},
    {GAMEBRAIN_LITELLM_URL:'https://public.example/v1?secret=bad'},
    {GAMEBRAIN_MODELS:'nvidia/*'}, {GAMEBRAIN_MODELS:'nvidia/embeddings'},
    {GAMEBRAIN_MODELS:'other-provider/model'}, {GAMEBRAIN_ORIGINS:'https://*.example'},
    {GAMEBRAIN_ORIGINS:'http://untrusted.example'}
  ])assert.throws(()=>configFromEnv({...env,...bad}))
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
    assert.equal(data.model,aliases[0])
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

test('No matching model, a busy primary, invalid output, redirects, upstream failure or timeout leak no secrets',async t=>{
  const none=await setup(t,{models:['another/name']})
  assert.equal((await none.post('/pair',none.code)).status,503)
  const {pair,post,calls}=await setup(t,{timeout:300})
  const token=await pair()
  const ask=text=>post('/respond',token,{task:'agent', input:{role:'florist',text}})
  const fallback=await ask('busy')
  assert.equal(fallback.status,200)
  assert.equal(fallback.data.model,aliases[1])
  assert.equal(calls.length,3)
  for(const text of ['error','redirect','timeout']){
    const {data,status}=await ask(text)
    assert.equal(status,503)
    assert.deepEqual(data,{error:'Unavailable'})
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
