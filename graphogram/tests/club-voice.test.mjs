import test from 'node:test'
import assert from 'node:assert/strict'
import { ClubVoice, listVoices, deviceVoices } from '../club-voice.js'

const tick = () => new Promise(resolve => setImmediate(resolve))
const mp3 = () => new Response('ID3 test', { headers: { 'Content-Type': 'audio/mpeg' } })
const choices = [
  { id: 'reed', label: 'Reed', via: 'ElevenLabs' },
  { id: 'bell', label: 'Bell', via: 'Gateway' }
]

function room(t) {
  const session = { url: 'https://paired.invalid/test/', code: t.name, until: Date.now() + 60000, voiceOnly: true }
  const requests = [], replies = [], sources = [], notices = [], speaking = [], local = [], installed = []
  class AudioContext {
    state = 'running'
    destination = {}
    async decodeAudioData(bytes) { return { bytes } }
    createBuffer(channels, length, sampleRate) {
      const samples = new Float32Array(length)
      return { length, sampleRate, getChannelData: () => samples,
        copyToChannel(data, channel, offset = 0) { samples.set(data, offset) } }
    }
    createBufferSource() {
      return {
        playbackRate: {}, connect(node) { this.meter = node }, disconnect() {},
        start() { sources.push(this) }, stop() { this.stopped = true }
      }
    }
    createAnalyser() {
      return {
        connect(node) { this.output = node }, disconnect() { this.output = null },
        getFloatTimeDomainData(data) { data.fill(0.5) }
      }
    }
    async close() { this.state = 'closed' }
  }
  class Worker {
    postMessage({ id, text }) {
      local.push(text)
      this.onmessage({ data: { id, pcm: new Float32Array(8).fill(local.length) } })
    }
    terminate() {}
  }
  const window = {
    AudioContext, SpeechSynthesisUtterance: class { constructor(text) { this.text = text } },
    speechSynthesis: {
      getVoices: () => [{ lang: 'en', localService: false }, { lang: 'en-US', localService: true }],
      speak(line) { installed.push(line); line.onstart() }, cancel() {}
    }
  }
  for (const [name, value] of Object.entries({
    window, Worker, sessionStorage: { getItem: () => JSON.stringify(session), removeItem() {} }
  })) {
    const old = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { configurable: true, value })
    t.after(() => old ? Object.defineProperty(globalThis, name, old) : delete globalThis[name])
  }
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    requests.push({ url, ...init })
    if (replies.length) return replies.shift()
    return url.endsWith('/voices') ? Response.json({ voices: choices }) : mp3()
  })
  const voice = new ClubVoice({
    onSpeaking: (id, on) => speaking.push([id, on]),
    onVoiceStatus: message => notices.push(message)
  })
  t.after(() => voice.close())
  const speak = text => voice.speak('seat', 'Agent 2', text)
  return { voice, session, speak, requests, replies, sources, notices, speaking, local, installed }
}

test('Local by default, unpaired and stale voice choices cannot send lines', async t => {
  const { voice, session, speak, requests, sources, local } = room(t)
  assert.ok(await speak('Local'))
  assert.equal(sources[0].playbackRate.value, 0.9)
  assert.equal(requests.length, 0)
  await listVoices()
  assert.equal(voice.setPairedVoice('unknown'), false)
  session.code = 'replaced'
  assert.equal(voice.setPairedVoice('reed'), false)
  session.until = 0
  assert.deepEqual(await listVoices(), [])
  assert.ok(await speak('Still local'))
  assert.deepEqual(local, ['Local', 'Still local'])
  assert.equal(requests.length, 1)
})

test('A selected phone voice speaks locally, and changing back restores built-in speech', async t => {
  const { voice, session, speak, installed, requests, local } = room(t)
  session.until = 0
  const english = { lang: 'en-GB', localService: true, name: 'Robin' }
  const remote = { ...english, localService: false, name: 'Cloud' }
  window.speechSynthesis.getVoices = () => [remote, { ...english, lang: 'de' }, english]
  const choices = deviceVoices()
  assert.equal(choices.length, 1)
  assert.equal(voice.setDeviceVoice(remote), false)
  assert.equal(voice.setDeviceVoice(choices[0].system), true)
  voice.prepare()
  assert.equal(await speak('On the phone'), true)
  assert.equal(installed[0].voice, english)
  assert.equal(installed[0].lang, 'en-GB')
  assert.equal(voice.setPairedVoice(''), true)
  assert.equal(await speak('Built in'), true)
  assert.deepEqual(local, ['Built in'])
  assert.equal(requests.length, 0)
})

test('Long local replies join bounded worker chunks for one playback at the portrait rate', async t => {
  const { voice, sources, local, installed, requests, speaking } = room(t)
  const text = 'Here we go. '.repeat(43) + 'Now!'
  assert.equal(text.length, 520)
  assert.ok(await voice.speak('seat', 'Agent 7', text))
  assert.equal(local.length, 3)
  assert.ok(local.every(chunk => chunk.length <= 220))
  assert.equal(local.join(' '), text)
  assert.equal(sources.length, 1)
  assert.equal(sources[0].playbackRate.value, 1.08)
  const joined = sources[0].buffer
  assert.equal(joined.sampleRate, 22050)
  assert.deepEqual([...joined.getChannelData(0)], [1, 2, 3].flatMap(i => Array(8).fill(i)))
  assert.deepEqual(speaking, [['seat', true]])
  assert.deepEqual([...requests, ...installed], [])
})

test('A voice-only session sends one selected line and plays it through the live meter at 1×', async t => {
  const { voice, session, speak, requests, replies, sources, speaking, local } = room(t)
  replies.push(Response.json({ voices: [...choices, { ...choices[0], id: '/path' }, null] }))
  assert.deepEqual(await listVoices(), choices)
  assert.ok(voice.setPairedVoice('reed'))
  voice.prepare()
  assert.deepEqual(await Promise.all([speak('Go!'), speak('Go!')]), [true, true])
  assert.ok(await speak('Go!'))
  assert.deepEqual(local, [])
  assert.deepEqual(requests.map(r => r.url), [session.url + 'voices', session.url + 'speech'])
  assert.deepEqual(requests.map(r => JSON.parse(r.body)), [{}, { voice: 'reed', text: 'Go!' }])
  for (const request of requests) {
    assert.equal(request.headers.Authorization, 'Bearer ' + session.code)
    assert.equal(request.method, 'POST')
    assert.equal(request.credentials, 'omit')
    assert.equal(request.redirect, 'error')
    assert.equal(request.referrerPolicy, 'no-referrer')
    assert.equal(request.cache, 'no-store')
  }
  assert.equal(sources.length, 1)
  const [source] = sources
  assert.equal(source.playbackRate.value, 1)
  assert.ok(source.buffer.bytes instanceof ArrayBuffer)
  assert.equal(source.meter.output, voice.audio.destination)
  assert.equal(voice.sample(), 0.5)
  assert.deepEqual(speaking, [['seat', true]])
  source.onended()
  assert.ok(voice.quietUntil > performance.now())
  assert.equal(voice.sample(), 0)
  assert.equal(source.meter.output, null)
  assert.deepEqual(speaking, [['seat', true], ['seat', false]])
})

test('Direct voice settings are per selection, including changes to the same alias and reset to defaults', async t => {
  const { voice, speak, requests, sources } = room(t)
  await listVoices()
  const settings = { speed: .8, stability: 0, similarity_boost: 1, style: .5, use_speaker_boost: false }
  const text = 'x'.repeat(520)
  assert.ok(voice.setPairedVoice('reed', settings))
  settings.speed = 1.2
  assert.ok(await speak(text))
  assert.deepEqual(JSON.parse(requests[1].body), { voice: 'reed', text, settings: { ...settings, speed: .8 } })
  assert.ok(voice.setPairedVoice('reed', { ...settings, speed: .8 }))
  assert.ok(await speak(text))
  assert.equal(requests.length, 2)
  assert.ok(voice.setPairedVoice('reed', settings))
  assert.ok(sources[0].stopped)
  assert.ok(await speak(text))
  assert.deepEqual(JSON.parse(requests[2].body), { voice: 'reed', text, settings })
  assert.ok(voice.setPairedVoice('reed'))
  assert.ok(await speak(text))
  assert.deepEqual(JSON.parse(requests[3].body), { voice: 'reed', text })
  assert.ok(voice.setPairedVoice('bell', settings))
  assert.ok(await speak('Gateway'))
  assert.deepEqual(JSON.parse(requests[4].body), { voice: 'bell', text: 'Gateway' })
  assert.ok(sources.every(source => source.playbackRate.value === 1))
})

test('Changing voice, stopping and replacing a line abort the old request without fallback', async t => {
  const { voice, speak, requests, replies, installed, notices, sources, local } = room(t)
  await listVoices()
  voice.setPairedVoice('reed')
  for (const cancel of [() => voice.setPairedVoice('bell'), () => voice.stop(), () => speak('New')]) {
    const pending = Promise.withResolvers()
    replies.push(pending.promise)
    const old = speak('Old')
    await tick()
    const request = requests.at(-1)
    await cancel()
    assert.ok(request.signal.aborted)
    pending.resolve(mp3())
    assert.equal(await old, false)
  }
  assert.equal(sources.length, 1)
  voice.setPairedVoice('')
  assert.ok(sources[0].stopped)
  assert.deepEqual([...local, ...installed, ...notices], [])
})

test('A cancelled decode cannot play or trigger local speech after leaving', async t => {
  const { voice, speak, sources, installed, notices, local } = room(t)
  await listVoices()
  voice.setPairedVoice('reed')
  voice.unlock()
  const pending = Promise.withResolvers()
  voice.audio.decodeAudioData = () => pending.promise
  const old = speak('Old')
  await tick()
  voice.close()
  assert.equal(await old, false)
  pending.resolve({})
  await tick()
  assert.equal(voice.pairedVoice, '')
  assert.deepEqual([...sources, ...local, ...installed, ...notices], [])
})

test('A stalled decode yields to the warm local voice at the deadline', async t => {
  const { voice, speak, sources, local, requests, notices, installed } = room(t)
  voice.prepare()
  await tick()
  await listVoices()
  voice.setPairedVoice('reed')
  voice.unlock()
  const timeout = new AbortController()
  t.mock.method(AbortSignal, 'timeout', () => timeout.signal)
  const pending = Promise.withResolvers()
  voice.audio.decodeAudioData = () => pending.promise
  const line = speak('Deadline')
  await tick()
  timeout.abort()
  assert.ok(await line)
  pending.resolve({})
  await tick()
  assert.deepEqual(local, ['', 'Deadline'])
  assert.equal(installed.length, 0)
  assert.equal(notices.length, 1)
  assert.equal(requests.length, 2)
  assert.equal(sources.length, 1)
  assert.equal(sources[0].playbackRate.value, 0.9)
})

test('Failed or invalid audio falls back locally once, and a changed session disables the selection', async t => {
  const { voice, session, speak, requests, replies, notices, installed, local } = room(t)
  await listVoices()
  voice.setPairedVoice('reed')
  replies.push(new Response(null, { status: 503 }), new Response('Not audio'))
  for (const text of ['Failure', 'Invalid']) {
    assert.ok(await speak(text))
    assert.equal(installed.at(-1).text, text)
    assert.ok(installed.at(-1).voice.localService)
    assert.equal(voice.pairedVoice, 'reed')
  }
  session.code = 'new session'
  assert.ok(await speak('Changed'))
  assert.equal(voice.pairedVoice, '')
  assert.equal(installed.length, 3)
  assert.equal(requests.length, 3)
  assert.equal(notices.length, 3)
  assert.match(notices.at(-1), /pairing ended/i)
  assert.deepEqual(local, [])
})
