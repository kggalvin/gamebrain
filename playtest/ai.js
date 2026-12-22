// The browser only knows the address of a restricted game adapter and a
// temporary pairing code. The actual LiteLLM model key lives on the server.
import {beginAI} from './interaction.js'
import {aiTags} from './semantic-scene.mjs?v=5'

const key = 'gamebrain.gateway.v1'
export function connection() {
  try {
    const x = JSON.parse(sessionStorage.getItem(key))
    if (x?.until > Date.now() && allowed(x.url) && x.code) {
      const {url,code,until} = x
      const link = {url,code,until,...(x.voiceOnly===true?{voiceOnly:true}:{})}
      // Drop the route list saved by earlier clients without breaking a session.
      if ('models' in x) sessionStorage.setItem(key,JSON.stringify(link))
      return link
    }
    if (x) disconnect()
  } catch {}
  return null
}
function allowed(url) {
  const u = new URL(url)
  return !u.username && !u.password && !u.search && !u.hash &&
    (u.protocol === 'https:' || (u.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(u.hostname)))
}
export const configured = () => {const link=connection();return !!link&&!link.voiceOnly}
function clearSelections(){
  sessionStorage.removeItem?.('gamebrain.characters.tuning.v1')
}
export function disconnect() {
  sessionStorage.removeItem(key)
  clearSelections()
}
async function request({url,code}, path, payload, signal) {
  const profile=payload.task==='character'?payload.input?.profile:null
  const extended=profile&&(!['quick','balanced','deliberate'].includes(profile.model)||profile.words>32)
  const timeout = AbortSignal.timeout(payload.task==='semantic'?15500:extended?32000:9000)
  const res = await fetch(url.replace(/\/+$/,'') + path,{
    method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer ' + code},
    body:JSON.stringify(payload), credentials:'omit',redirect:'error',cache:'no-store',
    referrerPolicy:'no-referrer',signal:signal ? AbortSignal.any([signal,timeout]) : timeout
  })
  if (!res.ok) throw Error('No gateway response')
  return res.json()
}
export async function pair(url, code) {
  if (!allowed(url) || !code || code.length > 160) throw Error('Check connection details.')
  const data = await request({url,code}, '/pair', {})
  // Older adapters returned a list. Only check that a route is available.
  const count = data.modelCount ?? (Array.isArray(data.models) ? data.models.length : 0)
  const voiceOnly=data.voiceOnly===true&&count===0
  if (!Number.isInteger(count) || (!voiceOnly&&count<1) || typeof data.session !== 'string' || !data.session ||
      !Number.isFinite(data.seconds) || data.seconds<=0) throw Error('No available models.')
  clearSelections()
  sessionStorage.setItem(key, JSON.stringify({url,code:data.session,until:Date.now()+Math.min(data.seconds,14400)*1000,...(voiceOnly?{voiceOnly:true}:{})}))
}
export async function listModels() {
  const link=connection()
  if(!link)throw Error('Pair AI first')
  const data=await request(link,'/models',{})
  if(connection()?.code!==link.code || !Array.isArray(data.models) || !data.presets)
    throw Error('Model list unavailable')
  return data
}
export async function ask(task, input, {signal,onModel}={}) {
  const link = connection()
  if (!link||link.voiceOnly) return null
  const finish = beginAI(task)
  try {
    const result = await request(link, '/respond', {task,input}, signal)
    if (signal?.aborted || connection()?.code !== link.code) {
      finish('cancelled')
      return null
    }
    const text = typeof result.text === 'string' ? result.text.trim() : ''
    if(text&&input?.profile&&typeof result.model==='string')onModel?.(result.model)
    // The live mic may be feeding Semantic Systems. Only validated stage
    // directions can be shared, even if a gateway echoes a transcript.
    if (task === 'semantic') {
      const cue = aiTags(text)
      finish(cue ? 'ok' : 'empty', 'gateway', cue && [cue.tone, cue.intent, cue.story].join(' / '))
    } else finish(text ? 'ok' : 'empty', 'gateway', text)
    return text || null
  } catch { finish(signal?.aborted?'cancelled':'error') }
  return null
}
