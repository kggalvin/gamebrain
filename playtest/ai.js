// The browser only knows the address of a restricted game adapter and a
// temporary pairing code. The actual LiteLLM model key lives on the server.
import {beginAI} from './interaction.js'
import {aiTags} from './semantic-scene.mjs'

const key = 'gamebrain.gateway.v1'
export function connection() {
  try {
    const x = JSON.parse(sessionStorage.getItem(key))
    if (x?.until > Date.now() && allowed(x.url) && x.code) return x
  } catch {}
  return null
}
function allowed(url) {
  const u = new URL(url)
  return !u.username && !u.password && !u.search && !u.hash &&
    (u.protocol === 'https:' || (u.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(u.hostname)))
}
export const configured = () => !!connection()
export function disconnect() { sessionStorage.removeItem(key) }
async function request({url,code}, path, payload) {
  const res = await fetch(url.replace(/\/+$/,'') + path,{
    method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer ' + code},
    body:JSON.stringify(payload), credentials:'omit',redirect:'error',cache:'no-store',
    referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000)
  })
  if (!res.ok) throw Error('No gateway response')
  return res.json()
}
export async function pair(url, code) {
  if (!allowed(url) || !code || code.length > 160) throw Error('Check connection details.')
  const data = await request({url,code}, '/pair', {})
  if (typeof data.session !== 'string' || !Array.isArray(data.models) || !data.models.length) throw Error('No available models.')
  sessionStorage.setItem(key, JSON.stringify({url,code:data.session,models:data.models,until:Date.now()+Math.min(data.seconds,14400)*1000}))
  return data.models
}
export async function ask(task, input) {
  const link = connection()
  if (!link) return null
  const finish = beginAI(task)
  try {
    const result = await request(link, '/respond', {task,input})
    if (connection()?.code !== link.code) {
      finish('cancelled')
      return null
    }
    const text = typeof result.text === 'string' ? result.text.trim() : ''
    // The live mic may be feeding Semantic Systems. Only validated stage
    // directions can be shared, even if a gateway echoes a transcript.
    if (task === 'semantic') {
      const cue = aiTags(text)
      finish(cue ? 'ok' : 'empty', result.model, cue && [cue.tone, cue.intent, cue.story].join(' / '))
    } else finish(text ? 'ok' : 'empty', result.model, text)
    return text || null
  } catch { finish('error') }
  return null
}
