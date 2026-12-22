import { connection } from '../playtest/ai.js?v=character1'

// An alias belongs to the pairing that advertised it. A replacement gateway
// can use the same alias for an entirely different voice.
let catalog, jam, checking, retryAt = 0

// A temporary speech-only service. Never forward pairing credentials to it.
// Pin both its origin and end time, even in tabs that stay open overnight.
const endpoint = 'https://cent-hung-save-italic.trycloudflare.com'
const deadline = 1797926952825
const anonymous = { credentials:'omit', redirect:'error', cache:'no-store', referrerPolicy:'no-referrer' }
export function voiceConnection() {
  if (jam && Date.now() >= jam.until) jam = null
  return jam || connection()
}

export async function openJam() {
  if (globalThis.location?.origin !== 'https://kggalvin.github.io' || Date.now() >= deadline || jam) return
  if (checking) return checking
  if (Date.now() < retryAt) return
  retryAt = Date.now() + 15000
  checking = (async () => {
    try {
      const res = await fetch(endpoint + '/voices', {...anonymous, signal:AbortSignal.timeout(4000)})
      if (!res.ok) return
      const {voices, until} = await res.json()
      if (!Number.isSafeInteger(until) || Date.now() >= until || !Array.isArray(voices) || !voices.length || voices.length > 20) return
      jam = {jam:true, code:Symbol(), until:Math.min(until,deadline), voices, advanced:true}
    } catch { /* Keep device speech available when the event has ended. */ }
  })().finally(()=>{checking=null})
  return checking
}

export function sameSession(link) {
  const now = voiceConnection()
  return !!now && now.url === link.url && now.code === link.code
}

async function post(link, path, data, signal, read) {
  if (!sameSession(link)) throw Error('Pairing ended')
  const timeout = AbortSignal.timeout(Math.min(4500, Math.max(0, link.until - Date.now())))
  const stop = signal ? AbortSignal.any([signal, timeout]) : timeout
  stop.throwIfAborted()
  if (link.jam && path !== '/speech') throw Error('Only speech is available')
  if (link.jam) data.text = data.text.trim().replace(/\s+/g,' ').slice(0,220)
  const response = await fetch(link.jam ? endpoint + path : link.url.replace(/\/+$/, '') + path, {
    method: 'POST', credentials: 'omit', redirect: 'error', cache: 'no-store',
    referrerPolicy: 'no-referrer', signal: stop,
    headers: link.jam ? { 'Content-Type':'application/json' } :
      { 'Content-Type': 'application/json', Authorization: 'Bearer ' + link.code },
    body: JSON.stringify(data)
  })
  if (link.jam && response.status === 410) {jam = null; retryAt = deadline}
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
  const link = voiceConnection()
  if (!link) return []
  const { voices } = link.jam ? link : await post(link, '/voices', {}, signal, response => response.json())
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

function speech(link, data, signal, read) {
  return post(link, '/speech', data, signal, async (response, stop) => {
    const type = response.headers.get('content-type')?.split(';')[0]
    if (type !== 'audio/mpeg') throw Error('Expected MP3')
    const bytes = await response.arrayBuffer()
    stop.throwIfAborted()
    if (!bytes.byteLength || bytes.byteLength > 1800000) throw Error('Invalid voice clip')
    return read(bytes)
  })
}

export function voiceBytes({id,link,settings}, text, signal) {
  return speech(link, {voice:id,text,settings}, signal, bytes => bytes)
}

export function pairedClip({id,link,settings}, text, audio, signal) {
  return speech(link, {voice:id,text,settings}, signal, bytes => audio.decodeAudioData(bytes))
}
