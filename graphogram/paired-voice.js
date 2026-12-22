import { connection } from '../playtest/ai.js?v=character1'

// An alias belongs to the pairing that advertised it. A replacement gateway
// can use the same alias for an entirely different voice.
let catalog

export function sameSession(link) {
  const now = connection()
  return !!now && now.url === link.url && now.code === link.code
}

async function post(link, path, data, signal, read) {
  if (!sameSession(link)) throw Error('Pairing ended')
  const timeout = AbortSignal.timeout(Math.min(4500, Math.max(0, link.until - Date.now())))
  const stop = signal ? AbortSignal.any([signal, timeout]) : timeout
  stop.throwIfAborted()
  const response = await fetch(link.url.replace(/\/+$/, '') + path, {
    method: 'POST', credentials: 'omit', redirect: 'error', cache: 'no-store',
    referrerPolicy: 'no-referrer', signal: stop,
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + link.code },
    body: JSON.stringify(data)
  })
  if (!response.ok) throw Object.assign(Error('Voice unavailable'), { status: response.status })
  stop.throwIfAborted()
  // Web Audio decoding has no AbortSignal, so stop waiting for it on cancel.
  const cancelled = new Promise((_, reject) => {
    stop.addEventListener('abort', () => reject(stop.reason), { once: true })
  })
  const result = await Promise.race([read(response, stop), cancelled])
  stop.throwIfAborted()
  if (!sameSession(link)) throw Error('Pairing ended')
  return result
}

export async function listVoices(signal) {
  const link = connection()
  if (!link) return []
  const { voices } = await post(link, '/voices', {}, signal, response => response.json())
  const choices = voices.filter(v => typeof v?.id === 'string' && /^[a-zA-Z0-9_.-]{1,64}$/.test(v.id) &&
    typeof v.label === 'string' && v.label.trim() && v.label.length <= 48 &&
    ['ElevenLabs', 'Gateway'].includes(v.via))
    .map(({ id, label, via }) => ({ id, label, via }))
  catalog = { link, routes: new Map(choices.map(v => [v.id, v.via])) }
  return choices
}

export function selectVoice(id, settings) {
  const route = catalog?.routes.get(id)
  if (!route || !sameSession(catalog.link)) return null
  const choice = { id, link: catalog.link }
  if (route === 'ElevenLabs' && settings && Object.keys(settings).length) choice.settings = { ...settings }
  return choice
}

export function pairedClip({ id, link, settings }, text, audio, signal) {
  return post(link, '/speech', { voice: id, text, settings }, signal, async (response, stop) => {
    const type = response.headers.get('content-type')?.split(';')[0]
    if (type !== 'audio/mpeg') throw Error('Expected MP3')
    const bytes = await response.arrayBuffer()
    stop.throwIfAborted()
    if (!bytes.byteLength || bytes.byteLength > 1800000) throw Error('Invalid voice clip')
    return audio.decodeAudioData(bytes)
  })
}
