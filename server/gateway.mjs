#!/usr/bin/env node
// A loopback companion for a paired Game Deck browser. No inbound URL, model,
// system prompt, tool or room transcript can be forwarded as a request option.
import {createServer} from 'node:http'
import {randomBytes,timingSafeEqual} from 'node:crypto'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {prepare,textFor} from './prompts.mjs'
import {parseTalk} from '../graphogram/talk.mjs'
import {speechConfig,voiceRequest,synthesize} from './speech.mjs'

const local = '127.0.0.1'
const defaultOrigins = ['https://kggalvin.github.io','http://127.0.0.1:8000','http://localhost:8000']
const split = text => [...new Set(text.split(',').map(s => s.trim()))]
const loopback = host => [local,'localhost','[::1]'].includes(host)
const random = () => randomBytes(32).toString('base64url')
const seconds = 3600
const allowedURL = url => !url.username && !url.password && !url.search && !url.hash &&
  (url.protocol === 'https:' || (url.protocol === 'http:' && loopback(url.hostname)))

// LiteLLM's OpenAI-style listing can contain just an ID. Prefer capability
// information when provided, then exclude recognizable non-chat model names.
const validAlias = id => typeof id === 'string' && id.length>0 && id.length<=512 &&
  id===id.trim() && !/[\p{Cc}*]/u.test(id)
const nonChat = /(?:^|[^a-z0-9])(?:(?:text)?embed(?:dings?)?|rerank(?:er)?|speech|transcri(?:be|ption)|whisper|tts|asr|stt|image[-_]gen(?:eration)?|gpt[-_]image|dall[-_]e|stable[-_]diffusion|moderation)(?:$|[^a-z0-9])/i

function chatCandidate(item) {
  if (!validAlias(item?.id)) return false
  const info=item.model_info ?? item.metadata ?? {}
  const endpoints=info.supported_endpoints ?? item.supported_endpoints
  if (Array.isArray(endpoints) && endpoints.length)
    return endpoints.some(route=>typeof route==='string' && /(?:^|\/)chat\/completions\/?$/i.test(route))
  const mode=info.mode ?? item.mode
  if (typeof mode==='string' && mode) return /^chat(?:_completions?)?$/i.test(mode)
  return !nonChat.test(item.id)
}

function candidates(data,preferences) {
  const ids=new Set(data.filter(chatCandidate).map(item=>item.id))
  return [...new Set([...preferences.filter(id=>ids.has(id)), ...ids])]
}

export function configFromEnv(env) {
  const port = Number(env.GAMEBRAIN_PORT || 8954)
  const origins = env.GAMEBRAIN_ORIGINS ? split(env.GAMEBRAIN_ORIGINS) : defaultOrigins
  const models = env.GAMEBRAIN_MODELS ? split(env.GAMEBRAIN_MODELS) : []
  const defaultSampling = env.GAMEBRAIN_DEFAULT_SAMPLING_MODELS ? split(env.GAMEBRAIN_DEFAULT_SAMPLING_MODELS) : []
  const lowEffort = env.GAMEBRAIN_LOW_EFFORT_MODELS ? split(env.GAMEBRAIN_LOW_EFFORT_MODELS) : []
  const labModels = env.GAMEBRAIN_LAB_MODELS ? split(env.GAMEBRAIN_LAB_MODELS) : []
  const deliberateModels = env.GAMEBRAIN_DELIBERATE_MODELS ? split(env.GAMEBRAIN_DELIBERATE_MODELS) : []
  const semanticModels = env.GAMEBRAIN_SEMANTIC_MODELS ? split(env.GAMEBRAIN_SEMANTIC_MODELS) : []
  const fastModels = env.GAMEBRAIN_FAST_MODELS ? split(env.GAMEBRAIN_FAST_MODELS) : []
  const url = new URL(env.GAMEBRAIN_LITELLM_URL || 'http://127.0.0.1:4200/v1')
  if (!Number.isSafeInteger(port) || port<1 || port>65535 || !allowedURL(url)) throw Error()
  for (const origin of origins) {
    const u = new URL(origin)
    if (!allowedURL(u) || u.origin !== origin || u.hostname.includes('*')) throw Error()
  }
  if (![...models,...fastModels,...semanticModels,...labModels,...deliberateModels,...defaultSampling,...lowEffort].every(validAlias)) throw Error()
  if (env.GAMEBRAIN_LITELLM_KEY && env.GAMEBRAIN_KEY_FILE) throw Error()
  const key = env.GAMEBRAIN_KEY_FILE ? readFileSync(env.GAMEBRAIN_KEY_FILE,'utf8').trim() : env.GAMEBRAIN_LITELLM_KEY
  const voiceConfig=env.GAMEBRAIN_VOICE_CONFIG
  if (key?!/^[!-~]{1,2048}$/.test(key):!speechConfig(voiceConfig)?.key) throw Error()
  return {port, origins, models, fastModels, semanticModels, labModels, deliberateModels, defaultSampling, lowEffort, key, voiceConfig, base:url.href.replace(/\/+$/,'')}
}

// Different gateways accept different sampling controls. Keep provider
// options server-owned and scoped to explicitly configured model aliases.
export function chatRequest(config,model,payload) {
  const body={...payload,model}
  if(config.fastModels?.includes(model))body.chat_template_kwargs={enable_thinking:false}
  if(config.defaultSampling?.includes(model)||config.lowEffort?.includes(model)){
    delete body.temperature
    // Reasoning shares the output budget on these routes. The caller's
    // character/field limits are still applied after the completion.
    body.max_tokens+=320
  }
  if(config.lowEffort?.includes(model)){
    body.reasoning_effort='low'
    body.max_completion_tokens=body.max_tokens
    delete body.max_tokens
  }
  return body
}

class Failure extends Error {
  constructor(status,rejected=false) {super(); this.status=status; this.rejected=rejected}
}

async function json(stream,limit) {
  const parts=[]
  let length=0
  for await (const chunk of stream) {
    length+=chunk.length
    if (length>limit) throw new Failure(413)
    parts.push(chunk)
  }
  return JSON.parse(Buffer.concat(parts).toString('utf8'))
}

// Retry endpoint/model rejections only. A bad prompt or unsupported generation
// parameter should not cause the line to be sent on to another provider.
async function rejectedModel(result) {
  const payload=await json(result.body,16384).catch(()=>null)
  const error=payload?.error ?? payload
  const reason=error?.message ?? error?.detail ?? error
  if (['model_not_found','unsupported_endpoint','unsupported_model','model_not_available'].includes(error?.code)) return true
  if (typeof reason!=='string') return false
  return /not a chat model|supported endpoints|invalid model name/i.test(reason) ||
    /(?:does not support|not supported (?:in|on|for)) (?:the )?(?:chat completions?|(?:\/?v1)?\/chat\/completions)/i.test(reason)
}

function response(res,status,body) {
  if (res.destroyed) return
  res.writeHead(status, {'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
  res.end(status===204 ? undefined : JSON.stringify(body || {error:'Unavailable'}))
}

// Separate budgets for authentication attempts, each session, and all model
// requests. No identifying headers or prompt text enter the counters.
function allowance(limit,clock) {
  const stamps=[]
  return () => {
    const now=clock()
    while (stamps.length && stamps[0]<=now-60000) stamps.shift()
    if (stamps.length>=limit) throw new Failure(429)
    stamps.push(now)
  }
}

export function createGateway(config,{clock=Date.now, timeout=7700, semanticTimeout=timeout===7700?14000:timeout, used=()=>{},voiceFetch=fetch}={}) {
  let pending=null, pairing=false, active=0, cache, expiry=0
  const sessions=new Map()
  const attempts=allowance(20,clock), global=allowance(60,clock)
  const media=allowance(16,clock)
  let sounding=0
  function issueCode() {
    pending={code:random(),until:clock()+600000}
    return pending.code
  }
  function revoke() {
    pending=null
    sessions.clear()
  }

  async function upstream(path,signal,body) {
    const result=await fetch(config.base+path,{
      method:body?'POST':'GET', signal, redirect:'error',
      headers:{Authorization:'Bearer '+config.key,'Content-Type':'application/json'},
      body:body ? JSON.stringify(body) : undefined
    })
    if (!result.ok) {
      if (body && [400,422].includes(result.status))
        throw new Failure(result.status,await rejectedModel(result))
      await result.body?.cancel()
      throw new Failure(result.status)
    }
    return json(result.body,body?65536:2097152)
  }

  async function available(signal) {
    if (expiry>clock()) return cache
    const list=await upstream('/models',signal)
    cache=candidates(list.data,config.models)
    if (!cache.length) throw new Failure(503)
    expiry=clock()+60000
    return cache
  }

  function preferredModels(task,input) {
    if(task==='semantic')return config.semanticModels??[]
    if(task!=='character')return []
    const speed=parseTalk(input.talk)?.speed
    if(speed===1||input.pace==='deliberate')return config.deliberateModels??[]
    if(speed===3||input.kit)return config.labModels??[]
    return []
  }

  async function complete(task,payload,signal,input) {
    // Fail over once on explicit unavailability. Avoid duplicating a completed
    // generation on client timeout, invalid output or ambiguous network errors.
    const all=await available(signal)
    const preferred=preferredModels(task,input)
    const models=[...new Set([...preferred.filter(id=>all.includes(id)),...all])].slice(0,2)
    for (const model of models) {
      try {
        const result=await upstream('/chat/completions',signal,chatRequest(config,model,payload))
        const choice=result.choices?.[0]
        // Some routes can spend the entire allowance without generating
        // dialogue. Retry only an explicit length stop with zero visible text.
        if(task==='character'&&choice?.finish_reason==='length'&&
           (choice.message?.content==null||choice.message.content===''))throw new Failure(503)
        const text=textFor(task,choice?.message?.content,input.text)
        if (!text) throw new Failure(502)
        return {text}
      } catch (err) {
        if (!err.rejected && ![404,429,503].includes(err.status)) throw err
        // Skip this alias until discovery refreshes. Subsequent turns get a
        // chance to use a third or later model while keeping retries bounded.
        cache=cache.filter(id=>id!==model)
        if (!cache.length) expiry=0
      }
    }
    throw new Failure(503)
  }

  async function pair(code,origin,signal) {
    attempts()
    if (pairing || !pending || pending.until<=clock() ||
        !timingSafeEqual(Buffer.from(code),Buffer.from(pending.code))) throw new Failure(401)
    pairing=true
    const invitation=pending
    let models
    try { models=config.key?await available(signal):[] }
    catch {
      if(!speechConfig(config.voiceConfig)?.key)throw new Failure(503)
      models=[]
    }
    finally { pairing=false }
    if (signal.aborted || pending!==invitation || invitation.until<=clock()) throw new Failure(401)
    pending=null
    used()
    for (const [token,s] of sessions) if(s.until<=clock()) sessions.delete(token)
    if (sessions.size>=12) sessions.delete(sessions.keys().next().value)
    const session=random()
    sessions.set(session,{origin,until:clock()+seconds*1000,budget:allowance(20,clock),remaining:300,
      chat:!!models.length,limits:{'/speech':80,'/effect':8,'/scribe':40}})
    return {session,modelCount:models.length,seconds,...(models.length?{}:{voiceOnly:true})}
  }

  async function handle(req,res) {
    const {origin,host,authorization}=req.headers
    const port=req.socket.localPort
    if (req.socket.remoteAddress!==local || ![local+':'+port,'localhost:'+port].includes(host) ||
        !config.origins.includes(origin)) throw new Failure(403)
    res.setHeader('Access-Control-Allow-Origin',origin)
    res.setHeader('Vary','Origin')
    const voicePath=['/voices','/speech','/effect','/scribe'].includes(req.url)
    if (!voicePath&&!['/pair','/respond'].includes(req.url)) throw new Failure(404)
    if (req.method==='OPTIONS') {
      if (req.headers['access-control-request-method']!=='POST') throw new Failure(405)
      res.setHeader('Access-Control-Allow-Methods','POST')
      res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type')
      if (req.headers['access-control-request-private-network']==='true')
        res.setHeader('Access-Control-Allow-Private-Network','true')
      return response(res,204)
    }
    if (req.method!=='POST') throw new Failure(405)
    if (!/^application\/json(?:;|$)/i.test(req.headers['content-type']||'') || req.headers['content-encoding']) throw new Failure(415)
    const code=/^Bearer ([A-Za-z0-9_-]{43})$/.exec(authorization)?.[1]
    if (!code) throw new Failure(401)
    const limit=req.url==='/pair'?64:voicePath?2048:32768
    if (Number(req.headers['content-length'])>limit) throw new Failure(413)
    let body
    try{body=await json(req,limit)}
    catch(err){throw new Failure(err.status===413?413:400)}
    const abort=new AbortController()
    res.once('close',()=>abort.abort())
    const signal=AbortSignal.any([abort.signal,AbortSignal.timeout(body?.task==='semantic'?semanticTimeout:timeout)])
    if (req.url==='/pair') {
      if (!body || Array.isArray(body) || typeof body!=='object' || Object.keys(body).length) throw new Failure(400)
      return response(res,200,await pair(code,origin,signal))
    }
    const session=sessions.get(code)
    if (!session || session.origin!==origin || session.until<=clock()) throw new Failure(401)
    if(voicePath){
      const request=voiceRequest(config,req.url,body)
      if(!request)throw new Failure(400)
      if(request.data)return response(res,200,request.data)
      if(sounding>=2||!(session.limits[req.url]>0))throw new Failure(429)
      media()
      session.limits[req.url]--
      sounding++
      try{
        const result=await synthesize(request,signal,voiceFetch)
        if(res.destroyed)return
        if(result.data)return response(res,200,result.data)
        res.writeHead(200,{'Content-Type':'audio/mpeg','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
        return res.end(result.audio)
      }catch{throw new Failure(503)}
      finally{sounding--}
    }
    if(!session.chat)throw new Failure(403)
    const payload=prepare(body)
    if (!payload) throw new Failure(400)
    if (active>=3 || session.remaining<=0) throw new Failure(429)
    session.budget()
    global()
    session.remaining--
    active++
    try { response(res,200,await complete(body.task,payload,signal,body.input)) }
    catch { throw new Failure(503) }
    finally { active-- }
  }
  const server=createServer({maxHeaderSize:8192, requestTimeout:10000, headersTimeout:8000},(req,res)=>{
    handle(req,res).catch(err=>response(res,err.status||500))
  })
  server.maxConnections=40
  server.setTimeout(17000)
  return {server,issueCode,revoke}
}

function main() {
  const config=configFromEnv(process.env)
  const dir=mkdtempSync(join(tmpdir(),'gamebrain-'))
  const file=join(dir,'pair')
  let expires
  function used() {
    clearTimeout(expires)
    rmSync(file,{force:true})
  }
  const {server,issueCode,revoke}=createGateway(config,{used})
  function issue(){
    used()
    writeFileSync(file,issueCode()+'\n',{mode:0o600,flag:'wx'})
    expires=setTimeout(used,600000)
    console.log('Read the one-time code locally at '+file)
  }
  process.once('exit',()=>rmSync(dir,{recursive:true,force:true}))
  process.on('SIGHUP',issue)
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>{
    revoke()
    used()
    server.close()
    server.closeAllConnections()
  })
  server.on('error',()=>{console.error('Could not bind loopback port.');process.exit(1)})
  server.listen(config.port,local,()=>{
    console.log('Game Deck adapter at http://'+local+':'+config.port+' (PID '+process.pid+')')
    issue()
  })
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  try { main() } catch {
    console.error('Check the required LiteLLM key, model preferences, port and allowed origins.')
    process.exitCode=1
  }
}
