#!/usr/bin/env node
// A loopback companion for a paired Play Test browser. No inbound URL, model,
// system prompt, tool or room transcript can be forwarded as a request option.
import {createServer} from 'node:http'
import {randomBytes,timingSafeEqual} from 'node:crypto'
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {tmpdir} from 'node:os'
import {pathToFileURL} from 'node:url'
import {prepare,textFor} from './prompts.mjs'

const local = '127.0.0.1'
const defaultModels = [
  'nvidia/meta/llama-3.1-8b-instruct',
  'nv-inference/meta/llama-3.1-8b-instruct',
  'nvidia/openai/gpt-oss-20b',
  'nv-inference/openai/gpt-oss-20b'
]
const defaultOrigins = ['https://kggalvin.github.io','http://127.0.0.1:8000','http://localhost:8000']
const split = text => [...new Set(text.split(',').map(s => s.trim()))]
const loopback = host => [local,'localhost','[::1]'].includes(host)
const random = () => randomBytes(32).toString('base64url')
const seconds = 3600
const allowedURL = url => !url.username && !url.password && !url.search && !url.hash &&
  (url.protocol === 'https:' || (url.protocol === 'http:' && loopback(url.hostname)))

export function configFromEnv(env) {
  const port = Number(env.GAMEBRAIN_PORT || 8954)
  const origins = env.GAMEBRAIN_ORIGINS ? split(env.GAMEBRAIN_ORIGINS) : defaultOrigins
  const models = env.GAMEBRAIN_MODELS ? split(env.GAMEBRAIN_MODELS) : defaultModels
  const url = new URL(env.GAMEBRAIN_LITELLM_URL || 'http://127.0.0.1:4200/v1')
  if (!Number.isSafeInteger(port) || port<1 || port>65535 || !allowedURL(url)) throw Error()
  for (const origin of origins) {
    const u = new URL(origin)
    if (!allowedURL(u) || u.origin !== origin || u.hostname.includes('*')) throw Error()
  }
  for (const name of models) {
    if (!/^(?:nvidia|nv-inference)\/[a-zA-Z0-9][a-zA-Z0-9_.:/-]{0,159}$/.test(name) ||
        /embed|rerank|speech|transcri|whisper|tts|image-gen|moderation/i.test(name)) throw Error()
  }
  if (env.GAMEBRAIN_LITELLM_KEY && env.GAMEBRAIN_KEY_FILE) throw Error()
  const key = env.GAMEBRAIN_KEY_FILE ? readFileSync(env.GAMEBRAIN_KEY_FILE,'utf8').trim() : env.GAMEBRAIN_LITELLM_KEY
  if (!key || !/^[!-~]{1,2048}$/.test(key)) throw Error()
  return {port, origins, models, key, base:url.href.replace(/\/+$/,'')}
}

class Failure extends Error {
  constructor(status) {super(); this.status=status}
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

export function createGateway(config,{clock=Date.now, timeout=7700, used=()=>{}}={}) {
  let pending=null, pairing=false, active=0, cache, expiry=0
  const sessions=new Map()
  const attempts=allowance(20,clock), global=allowance(60,clock)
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
      await result.body?.cancel()
      throw new Failure(result.status)
    }
    return json(result.body,body?65536:2097152)
  }

  async function available(signal) {
    if (expiry>clock()) return cache
    const list=await upstream('/models',signal)
    const ids=new Set(list.data.map(item=>item.id))
    cache=config.models.filter(model=>ids.has(model))
    if (!cache.length) throw new Failure(503)
    expiry=clock()+60000
    return cache
  }

  async function complete(task,payload,signal) {
    // Fail over once on explicit unavailability. Avoid duplicating a completed
    // generation on client timeout, invalid output or ambiguous network errors.
    const models=(await available(signal)).slice(0,2)
    for (const model of models) {
      try {
        const result=await upstream('/chat/completions',signal,{...payload,model})
        const text=textFor(task,result.choices?.[0]?.message?.content)
        if (!text) throw new Failure(502)
        return {text,model}
      } catch (err) {
        if (![404,429,503].includes(err.status)) throw err
        expiry=0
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
    try { models=await available(signal) }
    catch { throw new Failure(503) }
    finally { pairing=false }
    if (signal.aborted || pending!==invitation || invitation.until<=clock()) throw new Failure(401)
    pending=null
    used()
    for (const [token,s] of sessions) if(s.until<=clock()) sessions.delete(token)
    if (sessions.size>=12) sessions.delete(sessions.keys().next().value)
    const session=random()
    sessions.set(session,{origin,until:clock()+seconds*1000,budget:allowance(20,clock),remaining:300})
    return {session,models,seconds}
  }

  async function handle(req,res) {
    const {origin,host,authorization}=req.headers
    const port=req.socket.localPort
    if (req.socket.remoteAddress!==local || ![local+':'+port,'localhost:'+port].includes(host) ||
        !config.origins.includes(origin)) throw new Failure(403)
    res.setHeader('Access-Control-Allow-Origin',origin)
    res.setHeader('Vary','Origin')
    if (!['/pair','/respond'].includes(req.url)) throw new Failure(404)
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
    const limit=req.url==='/pair'?64:32768
    if (Number(req.headers['content-length'])>limit) throw new Failure(413)
    let body
    try{body=await json(req,limit)}
    catch(err){throw new Failure(err.status===413?413:400)}
    const abort=new AbortController()
    res.once('close',()=>abort.abort())
    const signal=AbortSignal.any([abort.signal,AbortSignal.timeout(timeout)])
    if (req.url==='/pair') {
      if (!body || Array.isArray(body) || typeof body!=='object' || Object.keys(body).length) throw new Failure(400)
      return response(res,200,await pair(code,origin,signal))
    }
    const session=sessions.get(code)
    if (!session || session.origin!==origin || session.until<=clock()) throw new Failure(401)
    const payload=prepare(body)
    if (!payload) throw new Failure(400)
    if (active>=3 || session.remaining<=0) throw new Failure(429)
    session.budget()
    global()
    session.remaining--
    active++
    try { response(res,200,await complete(body.task,payload,signal)) }
    catch { throw new Failure(503) }
    finally { active-- }
  }
  const server=createServer({maxHeaderSize:8192, requestTimeout:10000, headersTimeout:8000},(req,res)=>{
    handle(req,res).catch(err=>response(res,err.status||500))
  })
  server.maxConnections=40
  server.setTimeout(11000)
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
    console.log('Play Test adapter at http://'+local+':'+config.port+' (PID '+process.pid+')')
    issue()
  })
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  try { main() } catch {
    console.error('Check the required LiteLLM key, exact model aliases, port and allowed origins.')
    process.exitCode=1
  }
}
