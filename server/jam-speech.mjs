// Temporary public Graphogram voice service. No pairing, chat or other adapter
// endpoints. A non-browser client can forge Origin, so every synthesis is
// subject to the same durable allowance before contacting the provider.
import {createServer} from 'node:http'
import {isIP} from 'node:net'
import {openSync, closeSync, lstatSync} from 'node:fs'
import {isAbsolute} from 'node:path'
import {pathToFileURL} from 'node:url'
import {DatabaseSync} from 'node:sqlite'
import {speechConfig, synthesize} from './speech.mjs'

const origin = 'https://kggalvin.github.io'
const stock = new Set(['George','Sarah','Daniel','Lily','Alice','River','Roger','Matilda'])
const limit = 50000, duration = 6*60*60*1000
const object = x => x && typeof x === 'object' && !Array.isArray(x)

function allowance(file, now) {
  if (!isAbsolute(file)) throw Error('Missing budget file')
  let fresh = false
  try {
    closeSync(openSync(file,'wx',0o600))
    fresh = true
  } catch (error) {
    if (error.code !== 'EEXIST') throw error
  }
  const stat = lstatSync(file)
  if (!stat.isFile() || (stat.mode & 0o077) || stat.uid !== process.getuid()) throw Error('Unsafe budget file')
  const db = new DatabaseSync(file)
  try {
    db.exec('PRAGMA synchronous=FULL; PRAGMA busy_timeout=500')
    if (fresh) {
      db.exec('CREATE TABLE jam (id INTEGER PRIMARY KEY CHECK(id=1), started INTEGER NOT NULL, spent INTEGER NOT NULL CHECK(spent BETWEEN 0 AND 50000)) STRICT')
      db.prepare('INSERT INTO jam VALUES (1, ?, 0)').run(now())
    }
    // A missing or invalid row in an existing file must never reset the cap.
    const read = db.prepare('SELECT started,spent FROM jam WHERE id=1')
    const {started} = read.get()
    if (!Number.isSafeInteger(started) || started <= 0 || started > now()) throw Error('Invalid start')
    const until = started + duration
    const debit = db.prepare('UPDATE jam SET spent=spent+? WHERE id=1 AND started=? AND spent BETWEEN 0 AND ?')
    function active() {
      const row = read.get(), t = now()
      return t >= started && t < until && row?.started === started &&
        Number.isSafeInteger(row.spent) && row.spent >= 0 && row.spent < limit
    }
    return {until, active, close:()=>db.close(), charge(text) {
      // Count UTF-8 bytes even when a character would cost less. Never refund
      // after timeouts or errors, as the provider may already have spoken.
      const amount = Buffer.byteLength(text)
      return active() && debit.run(amount, started, limit-amount).changes === 1
    }}
  } catch (error) {
    db.close()
    throw error
  }
}

function validSettings(settings) {
  return object(settings) && Object.entries(settings).every(([key,value])=>{
    if (key === 'use_speaker_boost') return typeof value === 'boolean'
    if (!Number.isFinite(value)) return false
    if (key === 'speed') return value >= .7 && value <= 1.2
    return ['style','stability','similarity_boost'].includes(key) && value >= 0 && value <= 1
  })
}

async function readLine(req, voices) {
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json' ||
      req.headers['content-encoding'] || +req.headers['content-length'] > 2048) return
  const parts = []
  let size = 0
  for await (const piece of req) {
    size += piece.length
    if (size > 2048) return
    parts.push(piece)
  }
  let value
  try { value = JSON.parse(Buffer.concat(parts).toString()) } catch { return }
  if (!object(value) || Object.keys(value).some(k=>!['voice','text','settings'].includes(k))) return
  const {voice,text,settings} = value
  const id = voices.get(voice)
  if (!id || typeof text !== 'string' || !text.trim() || text.length > 220 ||
      /[\u0000-\u001f\u007f]/.test(text) || (settings !== undefined && !validSettings(settings))) return
  const body = {text:text.trim(), model_id:'eleven_flash_v2_5'}
  if (settings && Object.keys(settings).length) body.voice_settings = settings
  return {id,body}
}

export function jamServer({config, file, now=Date.now, send=fetch}) {
  const allowed = config?.voices.filter(v=>v.route === 'direct' && stock.has(v.label) &&
    v.id === v.label.toLowerCase() && /^[a-zA-Z0-9]{10,64}$/.test(v.voice))
  if (!config?.key || !allowed?.length) throw Error('No stock voices')
  const voices = new Map(allowed.map(v=>[v.id,v.voice]))
  const catalog = allowed.map(({id,label})=>({id,label,via:'ElevenLabs'}))
  const budget = allowance(file,now)
  const recent = []
  let active = 0
  function permit(ip) {
    const t = now()
    while (recent.length && recent[0].time <= t-60000) recent.shift()
    if (recent.length >= 80 || recent.filter(call=>call.ip===ip).length >= 20) return false
    recent.push({ip,time:t})
    return true
  }
  async function handle(req,res) {
    function end(status) { res.writeHead(status); res.end() }
    res.setHeader('Cache-Control','no-store')
    res.setHeader('Vary','Origin')
    res.setHeader('X-Content-Type-Options','nosniff')
    if (req.headers.origin !== origin) return end(403)
    res.setHeader('Access-Control-Allow-Origin',origin)
    const method = req.url === '/voices' ? 'GET' : req.url === '/speech' ? 'POST' : null
    if (!method) return end(404)
    if (req.method === 'OPTIONS') {
      if (req.headers['access-control-request-method'] !== method) return end(405)
      res.setHeader('Access-Control-Allow-Methods',method)
      res.setHeader('Access-Control-Allow-Headers','Content-Type')
      return end(204)
    }
    if (req.method !== method) return end(405)
    if (!budget.active()) return end(410)
    if (method === 'GET') {
      res.writeHead(200,{'Content-Type':'application/json'})
      return res.end(JSON.stringify({voices:catalog,until:budget.until,advanced:true}))
    }
    const line = await readLine(req,voices)
    if (!line) return end(400)
    const ip = req.headers['cf-connecting-ip']
    if (active >= 3 || !permit(isIP(ip || '') ? ip : 'loopback')) return end(429)
    if (res.destroyed || !budget.charge(line.body.text)) return end(410)
    const ms = Math.min(6000,budget.until-now())
    if (ms <= 0) return end(410)
    const controller = new AbortController()
    res.on('close',()=>controller.abort())
    const signal = AbortSignal.any([controller.signal,AbortSignal.timeout(ms)])
    active++
    try {
      const {audio} = await synthesize({
        url:'https://api.elevenlabs.io/v1/text-to-speech/'+line.id+'?output_format=mp3_44100_128',
        headers:{'xi-api-key':config.key}, body:line.body
      },signal,send)
      if (res.destroyed) return
      if (signal.aborted || now() >= budget.until) return end(503)
      res.writeHead(200,{'Content-Type':'audio/mpeg'})
      res.end(audio)
    } finally { active-- }
  }
  const server = createServer({requestTimeout:8000,headersTimeout:6000},(req,res)=>{
    handle(req,res).catch(()=>{
      if (!res.destroyed && !res.headersSent) { res.writeHead(503); res.end() }
    })
  })
  server.on('close',()=>budget.close())
  return server
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const port = Number(process.env.GAMEBRAIN_JAM_PORT || 8955)
    const source = process.env.GAMEBRAIN_VOICE_CONFIG
    if (!isAbsolute(source) || !Number.isInteger(port) || port<1024 || port>65535) throw Error()
    const server = jamServer({config:speechConfig(source),file:process.env.GAMEBRAIN_JAM_STATE})
    server.on('error',()=>{console.error('Cannot bind the speech service.');process.exitCode=1})
    server.listen(port,'127.0.0.1',()=>console.log('Jam speech ready on loopback.'))
  } catch {
    console.error('Check the voice configuration, private budget file and port.')
    process.exitCode=1
  }
}
