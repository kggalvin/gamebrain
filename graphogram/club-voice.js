import { synthesize, warmup, release } from './speech/voice/speech.js'
import { agentNames } from './agents.js?v=lab2'
import { pairedClip, sameSession, selectVoice } from './paired-voice.js?v=jam1'
export { listVoices } from './paired-voice.js?v=jam1'

const localRates = [1, .90, 1.06, .96, 1.04, .93, 1.08, .98]

// The on-device worker accepts 220 characters per request. Join its mono
// buffers so a longer reply still has a single playback and cancellation.
async function localClip(text, audio, signal) {
  if (text.length <= 220) return synthesize(text, audio)
  const clips = []
  let remaining = text.trim()
  while (remaining) {
    let end = remaining.length
    if (end > 220) {
      end = remaining.slice(0, 221).search(/\s+\S*$/)
      if (end < 1) end = /[\ud800-\udbff]/.test(remaining[219]) ? 219 : 220
    }
    clips.push(await synthesize(remaining.slice(0, end), audio))
    signal.throwIfAborted()
    remaining = remaining.slice(end).trimStart()
  }
  const joined = audio.createBuffer(1, clips.reduce((n, clip) => n + clip.length, 0), clips[0].sampleRate)
  let offset = 0
  for (const clip of clips) {
    joined.copyToChannel(clip.getChannelData(0), 0, offset)
    offset += clip.length
  }
  return joined
}

function sameSettings(a = {}, b = {}) {
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every(key => a[key] === b[key])
}

// Browser autoplay policies can leave resume() pending indefinitely.
async function within(promise, ms) {
  let timer
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(Error('Audio timed out')), ms)
  })
  try { return await Promise.race([promise, limit]) }
  finally { clearTimeout(timer) }
}

const localEnglish = v => v.localService && /^en([-_]|$)/i.test(v.lang)

export function deviceVoices() {
  try {
    const voices = window.speechSynthesis.getVoices().filter(localEnglish)
    return voices.map((system, i) => ({
      id: '@device:' + i, label: system.name + ' (' + system.lang + ')', via: 'Device', system
    }))
  } catch { return [] }
}

async function installedEnglish(synth) {
  const find = () => synth.getVoices().find(localEnglish)
  const ready = find()
  if (ready || !synth.addEventListener) return ready
  // Chromium sometimes populates this list only after the first query.
  return new Promise(resolve => {
    const finish = () => {
      clearTimeout(timer)
      synth.removeEventListener('voiceschanged', finish)
      resolve(find())
    }
    const timer = setTimeout(finish, 950)
    synth.addEventListener('voiceschanged', finish)
  })
}

export class ClubVoice {
  #choice = null
  #installed = null
  #turn = null

  constructor({ onSpeaking = () => {}, onHum = () => {}, onVoiceStatus = () => {} } = {}) {
    this.onSpeaking = onSpeaking
    this.onHum = onHum
    this.onVoiceStatus = onVoiceStatus
  }

  get pairedVoice() { return this.#choice?.id || '' }

  setDeviceVoice(voice) {
    if (!voice || !localEnglish(voice)) return false
    if (this.#installed === voice) return true
    this.stop()
    this.#choice = null
    this.#installed = voice
    return true
  }

  setPairedVoice(id, settings) {
    const choice = id ? selectVoice(id, settings) : null
    if (!this.#installed && id === this.pairedVoice && (!id || (choice && sameSession(this.#choice.link) &&
        sameSettings(this.#choice.settings, choice.settings)))) return true
    this.stop()
    this.#installed = null
    this.#choice = choice
    return this.pairedVoice === id
  }

  #voiceFailed(error) {
    if (error?.status === 401 || !sameSession(this.#choice.link)) this.#choice = null
    this.onVoiceStatus(this.#choice ? 'Paired voice unavailable. Using local voice for this line.' :
      'Voice pairing ended. Using local voice.')
  }

  // Call from a gesture, even if the other end takes a second to connect.
  unlock() {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext
      if (!Audio) return false
      if (!this.audio || this.audio.state === 'closed') this.audio = new Audio()
      const ctx = this.audio
      // Start this synchronously while the tap is still active.
      this.ready = ctx.state === 'running' ? true :
        Promise.resolve(ctx.resume()).then(() => ctx.state === 'running', () => false)
      return true
    } catch {
      return false
    }
  }

  // Overlap the first voice load with generation. This starts no playback
  // and requests neither a microphone nor a camera.
  prepare() {
    if (this.#choice || this.#installed || this.preparing || this.voiceReady) return
    const pending = this.preparing = warmup().then(() => {
      if (this.preparing === pending) this.voiceReady = true
    }).catch(() => {
      if (this.preparing === pending) this.preparing = null
    })
  }

  // Omitted audio is a private turn. A shared turn has a host-supplied MP3
  // or null for local fallback. Neither can submit a second paid request.
  async speak(id, name, text, sharedAudio) {
    if (typeof text !== 'string' || !text.trim()) return false
    // Repeated requests for a line already in progress share the paid call.
    if (sharedAudio === undefined && this.#choice && this.#turn && this.#turn.id === id && this.#turn.text === text) return this.#turn.promise
    this.stop()
    const turn = this.#turn = { id, text, controller: new AbortController() }
    turn.promise = this.#play(id, name, text, turn.controller.signal, sharedAudio)
    const played = await turn.promise
    if (!played && this.#turn === turn) this.#turn = null
    return played
  }

  async #play(id, name, text, signal, sharedAudio) {
    let entry
    const shared = sharedAudio !== undefined
    let paired = shared ? !!sharedAudio : !!this.#choice
    let triedSystem = false
    try {
      if (this.#installed && !sharedAudio) {
        triedSystem = true
        if (await this.systemVoice(id, text, signal, this.#installed)) return true
        if (signal.aborted) return false
      }
      if (!this.unlock()) throw Error('Web Audio unavailable')
      const audio = this.audio
      const awake = await within(this.ready, 2200)
      if (signal.aborted) return false
      if (!awake && audio.state !== 'running') throw Error('Playback blocked')
      let clip
      if (paired) {
        try {
          clip = shared ? await audio.decodeAudioData(sharedAudio.slice(0)) :
            await pairedClip(this.#choice, text, audio, signal)
        } catch (error) {
          if (signal.aborted) return false
          paired = false
          if (!shared) this.#voiceFailed(error)
          // Prefer an installed voice to waiting for a cold 18 MB download.
          if (!this.voiceReady) {
            triedSystem = true
            if (await this.systemVoice(id, text, signal)) return true
          }
        }
      }
      if (signal.aborted) return false
      if (!paired) {
        clip = await localClip(text, audio, signal)
        if (signal.aborted) return false
        this.voiceReady = true
      }
      if (audio.state !== 'running') throw Error('Playback interrupted')
      const source = audio.createBufferSource()
      const meter = audio.createAnalyser()
      meter.fftSize = 1024
      source.buffer = clip
      source.playbackRate.value = paired ? 1 : localRates[agentNames.indexOf(name)] || 1
      source.connect(meter)
      meter.connect(audio.destination)
      entry = { id, meter, samples: new Float32Array(meter.fftSize), started: true,
        release(cancel) {
          source.onended = null
          if (cancel) source.stop()
          source.disconnect()
          meter.disconnect()
        }
      }
      source.onended = () => this.finish(entry)
      source.start()
    } catch (error) {
      entry?.release(false)
      if (signal.aborted || triedSystem) return false
      if (paired && !shared) this.#voiceFailed(error)
      return this.systemVoice(id, text, signal)
    }
    this.playing = entry
    this.onSpeaking(id, true)
    return true
  }

  // Fallback is restricted to installed English voices on this device.
  // No fallback is queued after playback starts.
  async systemVoice(id, text, signal, selected) {
    try {
      const synth = window.speechSynthesis
      if (!synth || !window.SpeechSynthesisUtterance) return false
      const voice = selected || await installedEnglish(synth)
      if (!voice || signal.aborted) return false
      const line = new window.SpeechSynthesisUtterance(text)
      line.voice = voice
      line.lang = voice.lang
      return new Promise(resolve => {
        let timer
        const entry = { id, started: false, release(cancel) {
          clearTimeout(timer)
          line.onstart = line.onend = line.onerror = null
          resolve(false)
          if (cancel) synth.cancel()
        }}
        const expire = () => this.finish(entry, true)
        line.onstart = () => {
          if (this.playing !== entry || entry.started) return
          clearTimeout(timer)
          timer = setTimeout(expire, text.length > 220 ? 60000 : 20000)
          entry.started = true
          resolve(true)
          this.onSpeaking(id, true)
        }
        line.onend = line.onerror = () => this.finish(entry)
        this.playing = entry
        timer = setTimeout(expire, 3000)
        try { synth.speak(line) }
        catch { this.finish(entry) }
      })
    } catch {
      return false
    }
  }

  // Browser speech synthesis exposes no PCM samples.
  sample(buffer) {
    const entry = this.playing
    if (!entry?.meter || this.audio?.state !== 'running') {
      buffer?.fill(0)
      return 0
    }
    const { meter, samples } = entry
    meter.getFloatTimeDomainData(samples)
    if (buffer) {
      const n = Math.min(samples.length, buffer.length)
      buffer.set(samples.subarray(samples.length - n))
      if (buffer.length > n) buffer.fill(0, n)
    }
    let energy = 0
    for (let i = 0; i < samples.length; i++) energy += samples[i] * samples[i]
    return Math.min(1, Math.sqrt(energy / samples.length))
  }

  finish(entry, cancel = false) {
    if (this.playing !== entry) return
    this.playing = null
    entry.release(cancel)
    this.quietUntil = performance.now() + 300
    if (entry.started) {
      this.#turn = null
      this.onSpeaking(entry.id, false)
    }
  }

  stop() {
    this.#turn?.controller.abort()
    this.#turn = null
    if (this.playing) this.finish(this.playing, true)
  }

  // A hum is a local button you can sing. Look for one steady pitched note
  // while an agent line is open, independently of the speech recognizer.
  listen(id, stream) {
    const mic = id && stream?.getAudioTracks().find(t => t.readyState === 'live')
    if (mic && this.listener?.mic === mic && this.listener.id === id) return
    if (this.listener) {
      const {timer, source} = this.listener
      clearInterval(timer)
      source.disconnect()
      this.listener = null
    }
    if (!mic || !this.unlock()) return
    const ctx = this.audio
    const spectrum = ctx.createAnalyser()
    spectrum.fftSize = 4096
    spectrum.smoothingTimeConstant = 0.12
    const bins = new Float32Array(spectrum.frequencyBinCount)
    const width = ctx.sampleRate / spectrum.fftSize
    const source = ctx.createMediaStreamSource(new MediaStream([mic]))
    source.connect(spectrum) // Deliberately no monitor, speakers or remote output.
    let root = 0, since = 0, held = false, silence = 0
    const timer = setInterval(() => {
      if (mic.readyState !== 'live') return this.listen(null)
      const now = performance.now()
      if (this.#turn || now < this.quietUntil || document.hidden || ctx.state !== 'running') {
        root = 0
        return
      }
      spectrum.getFloatFrequencyData(bins)
      const pitch = humPitch(bins, width)
      if (!pitch) {
        root = 0
        if (++silence >= 3) held = false
        return
      }
      silence = 0
      if (held) return
      if (!root || Math.abs(pitch - root) > Math.max(width * 1.3, root * .09)) {
        root = pitch
        since = now
      } else if (now - since >= 680) {
        held = true
        this.onHum(id)
      }
    }, 75)
    this.listener = { id, mic, timer, source }
  }

  close() {
    this.listen(null)
    this.stop()
    this.#choice = null
    this.#installed = null
    this.preparing = null
    release()
    this.voiceReady = false
    this.audio?.close().catch(() => {})
    this.audio = null
  }
}

// Reject breathing, isolated clicks and broadband noise. A sung vowel can
// carry considerable energy in the harmonics above its fundamental.
function humPitch(bins, width) {
  const from = Math.ceil(75 / width)
  let peak = from
  for (let k = from + 1; k * width <= 520; k++) {
    if (bins[k] > bins[peak]) peak = k
  }
  if (bins[peak] < -52) return 0
  let harmonic = 0, total = 0
  for (let k = from; k * width <= 2200; k++) {
    const power = 10 ** ((bins[k] - bins[peak]) / 10)
    total += power
    const partial = Math.round(k / peak)
    if (partial >= 1 && partial <= 4 && Math.abs(k - partial * peak) <= 2) harmonic += power
  }
  return harmonic > total * .62 ? peak * width : 0
}
