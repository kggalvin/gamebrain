// Local, wordless call and response. The kick (49 Hz), bass (98 Hz) and
// chime (587 Hz) share G minor pentatonic with the singers.
const scale = [0, 3, 5, 7, 10]
const pads = [2, 1, 4, 1, 0, 2, 0, 3]
const voices = [
  { octave: 0, size: .89, sounds: ['Hum', 'Ooh', 'Huff', 'Ahh'], fx: ['Chorus', 'Slapback', 'Echo'] },
  { octave: 1, size: 1, sounds: ['Ooh', 'Sigh', 'Hum', 'Ahh'], fx: ['Echo', 'Chorus', 'Flutter'] },
  { octave: 1, size: 1.11, sounds: ['Ahh', 'Huff', 'Ooh', 'Scream'], fx: ['Flutter', 'Echo', 'Slapback'] },
  { octave: 2, size: 1.17, sounds: ['Sigh', 'Ooh', 'Scream', 'Ahh'], fx: ['Slapback', 'Flutter', 'Chorus'] }
]
const clamp = (n, min, max) => Math.min(max, Math.max(min, n))
const pick = options => options[Math.floor(Math.random() * options.length)]
const tau = 2 * Math.PI
const rate = 24000

// Pad gestures combine a mouth shape with a distinct pitch contour and
// articulation. No samples, words or syllable sequences are involved.
const bank = [
  ['Hum',     'Hum',    .96, .90, [98, 147]],
  ['Ooh',     'Ooh',    .84, .98, [294, 392]],
  ['Ahh',     'Ahh',    .72, 1.1, [233, 262, 196]],
  ['Hush',    'Hush',   .59, .97, [180]],
  ['Sigh',    'Sigh',  1.12, .88, [250, 196, 154]],
  ['Huff',    'Huff',   .21, .95, [110]],
  ['Flutter', 'Ahh',    .64, 1.2, [392, 466, 392]],
  ['Purr',    'Hum',    .91, .82, [110, 87]],
  ['Whoop',   'Ooh',    .48, 1.2, [196, 587, 440]],
  ['Hiccup',  'Ahh',    .19, 1.3, [370, 660, 294]],
  ['Whimper', 'Ooh',    .78, 1.1, [466, 415, 494, 370]],
  ['Shiver',  'Sigh',   .88, 1.2, [330, 294, 233]],
  ['Gasp',    'Gasp',   .35, 1.2, [290]],
  ['Yodel',   'Ahh',   1.02, 1.0, [196, 494, 196, 587, 196]],
  ['Wail',    'Ahh',   1.31, .97, [262, 392, 349, 196]],
  ['Scream',  'Scream', .69, 1.1, [466, 587, 494]]
]
export const vocalNames = bank.map(([name]) => name)

export function vocalClip(context, index) {
  if (!Number.isInteger(index) || !bank[index]) throw RangeError('Unknown vocal pad')
  const [gesture, sound, seconds, size, pitches] = bank[index]
  return sing(context, { gesture, sound, seconds, size, pitches })
}

// Take a median pitch from each third of the call to reject brief pitch
// glitches. Move the whole contour together into this singer's register.
function harmony(call, index) {
  const count = Math.min(3, call.length)
  const shape = Array.from({ length: count }, (_, i) => {
    const group = call.slice(i * call.length / count, (i + 1) * call.length / count)
    group.sort((a, b) => a - b)
    return group[Math.floor(group.length / 2)]
  })
  const center = [140, 210, 290, 395][index]
  const interval = [1, 1.5, 4 / 3, 1][index]
  const middle = shape[Math.floor(count / 2)]
  const ratio = interval * 2 ** Math.round(Math.log2(center / (interval * middle)))
  return shape.map(hz => clamp(hz * ratio, 75, 760))
}

function nearestStep(hz) {
  const note = (12 * Math.log2(hz / 98) + 24) % 12
  const distances = scale.map(n => Math.min(Math.abs(n - note), 12 - Math.abs(n - note)))
  return distances.indexOf(Math.min(...distances))
}

// Learn a Markov model in this tab. Pad hits teach transitions more
// strongly than generated notes do. Old predictions fade as players improvise.
class Ear {
  constructor() {
    this.rows = scale.map(() => scale.map(() => 0))
    this.lastHit = -Infinity
    this.spacing = .45
    this.cooldown = 0
  }

  learn(step, weight) {
    if (this.last !== undefined) {
      const row = this.rows[this.last]
      for (let i = 0; i < row.length; i++) row[i] *= .9
      row[step] += weight
    }
    this.last = step
  }

  hit(id, now) {
    const gap = now - this.lastHit
    if (gap > 2.4) this.spacing = .45
    else if (gap >= .07) this.spacing += (clamp(gap, .13, .9) - this.spacing) * .55
    this.lastHit = now
    const vocal = bank[id - 32]
    this.learn(vocal ? nearestStep(vocal[4][0]) : pads[id % pads.length], 4)
  }

  predict(step) {
    // Prefer nearby notes until there's enough evidence for bigger jumps.
    const weights = this.rows[step].map((count, i) =>
      count + (i === step ? .08 : 1 / Math.abs(step - i)))
    let draw = Math.random() * weights.reduce((sum, n) => sum + n, 0)
    for (let i = 0; i < weights.length; i++) {
      draw -= weights[i]
      if (draw <= 0) return i
    }
    return step
  }

  reply(index, now, pace, first, call) {
    const voice = voices[index]
    const recent = now - this.lastHit < 1.8
    const step = this.last ?? 0
    const fast = recent && this.spacing < .3
    const choices = voice.sounds.filter(s => s !== this.lastSound && (s !== 'Scream' || this.cooldown <= 0))
    const sound = call.length ? ['Hum', 'Ooh', 'Ahh', 'Ooh'][index] :
      first ? voice.sounds[0] : fast && choices.includes('Huff') ? 'Huff' : pick(choices)
    this.lastSound = sound
    this.cooldown = sound === 'Scream' ? 5 : Math.max(0, this.cooldown - 1)
    const beat = pace * (.82 + Math.random() * .34)
    if (call.length) {
      const pitches = harmony(call, index)
      for (const hz of pitches) this.learn(nearestStep(hz), 2)
      return { sound, pitches, seconds: .62 + .012 * call.length, size: voice.size, beat }
    }
    const notes = [first && !recent ? [0, 3, 1, 0][index] : this.predict(step)]
    const count = sound === 'Huff' ? 1 : fast ? 3 : pick([1, 2, 2, 3])
    while (notes.length < count) notes.push(this.predict(notes.at(-1)))
    if (sound !== 'Huff') for (const note of notes) this.learn(note, .22)
    const length = sound === 'Huff' ? beat * .55 : recent ? this.spacing * count + .15 : beat * (count * .65 + .7)
    const seconds = clamp(length, .18, sound === 'Scream' ? .76 : 1.85)
    const pitches = notes.map(n => 98 * 2 ** (voice.octave + scale[n] / 12))
    return { sound, pitches, seconds, size: voice.size, beat }
  }
}

// Three moving vocal resonances. Each row specifies center frequencies,
// relative strengths, breath pressure and glottal closing time.
const timbres = {
  Hum:    [[255, 1050, 2250], [1, .13, .06], .035, .25],
  Ooh:    [[340, 800, 2400],  [1, .65, .13], .06, .17],
  Ahh:    [[760, 1220, 2650], [1, .79, .34], .10, .105],
  Sigh:   [[485, 910, 2550],  [1, .6, .32], .62, .21],
  Hush:   [[1320, 3370, 5950], [.12, 1, .56], 1, .1],
  Gasp:   [[860, 1330, 2730], [.85, 1, .52], 1, .1],
  Huff:   [[580, 1450, 3400], [1, .8, .52], 1, .16],
  Scream: [[940, 1570, 3020], [1, .8, .5], .34, .07]
}

function resonator(width) {
  const r = Math.exp(-Math.PI * width / rate)
  let a = 0, y = 0, previous = 0
  return {
    tune(hz) { a = 2 * r * Math.cos(tau * hz / rate) },
    sample(x) {
      const next = (1 - r) * x + a * y - r * r * previous
      previous = y
      return y = next
    }
  }
}

// Render one gesture into a mono Web Audio buffer. The source is the
// derivative of an opening and closing glottal pulse. Air passes through
// the same resonators, from a little aspiration to a fully unvoiced huff.
function sing(context, { sound, pitches, seconds, size, beat, gesture = sound }, fx) {
  const [centers, strengths, breath, closure] = timbres[sound]
  const scream = sound === 'Scream', huff = sound === 'Huff'
  const unvoiced = breath === 1, yodel = gesture === 'Yodel'
  const tremolo = { Purr: 24, Flutter: 11, Shiver: 7.7, Whimper: 5.1 }[gesture]
  const depth = { Whimper: .055, Shiver: .036, Scream: .032, Wail: .023, Purr: .027 }[gesture] ?? .009
  const glide = yodel ? 12 : ['Wail', 'Whimper', 'Whoop'].includes(gesture) ? 1.18 : 3.6
  const onset = huff || gesture === 'Hiccup' ? .012 : .075
  const ending = gesture === 'Hiccup' || gesture === 'Gasp' ? .024 : Math.min(.16, seconds * .32)
  const filters = [84, 115, 185].map(w => resonator(w * (1 + breath * 1.6)))
  const frames = Math.round(rate * seconds)
  const dry = new Float32Array(frames)
  const vibrato = 4.6 + Math.random() * 1.5
  // Keep sample-by-sample turbulence independent of musical decisions.
  let noise = Math.floor(Math.random() * 4294967296)
  let phase = 0, fold = 0, prev = 0, prev2 = 0, energy = 0
  for (let i = 0; i < frames; i++) {
    const t = i / rate, p = i / frames, position = p * pitches.length
    const note = Math.floor(position)
    const slide = Math.min(1, (position - note) * glide)
    const start = note ? pitches[note - 1] : pitches[0] * (scream ? .72 : .91)
    const target = start + (pitches[note] - start) * slide * slide * (3 - 2 * slide)
    const arch = Math.sin(Math.PI * p)
    const bend = scream ? .39 * arch : sound === 'Sigh' ? -.24 * p : -.044 * p ** 6
    const shake = Math.sin(tau * (tremolo || vibrato) * t) * Math.min(1, t * 5) * depth
    const hz = target * (1 + bend + shake + .003 * Math.sin(t * 21))
    phase += hz / rate
    if (phase >= 1) phase--
    fold += hz * .49 / rate
    const close = Math.max(closure, 2.5 * hz / rate)
    const pulse = phase < .45 ? Math.sin(Math.PI * phase / .45) :
      phase < .45 + close ? -.45 / close * Math.sin(Math.PI * (phase - .45) / close) : 0
    noise = (Math.imul(1664525, noise) + 1013904223) | 0
    const air = noise / 2147483648 * (breath + .25 * Math.exp(-t * 40))
    const rough = scream || gesture === 'Purr' ? .36 * Math.sin(tau * fold) : 0
    const source = unvoiced ? air : pulse * (1 - .66 * breath + rough) + air
    let sample = unvoiced ? 0 : Math.sin(tau * phase) * (sound === 'Hum' ? .33 : .085)
    for (let j = 0; j < filters.length; j++) {
      if (!(i % 64)) {
        const mouth = yodel && note % 2 ? timbres.Ooh[0] : centers
        const motion = gesture === 'Gasp' ? .67 + .75 * p : 1 + (j ? .05 : .14) * (arch - .5)
        filters[j].tune(mouth[j] * size * motion)
      }
      sample += filters[j].sample(source - prev2) * strengths[j]
    }
    prev2 = prev
    prev = source
    const attack = Math.min(1, t / onset)
    const release = Math.min(1, (frames - i - 1) / (rate * ending))
    let pressure = huff ? Math.exp(-4 * p) : gesture === 'Gasp' ? p : .72 + .28 * arch
    if (tremolo) pressure *= .57 + .43 * Math.sin(tau * tremolo * t)
    dry[i] = sample * pressure * attack * release
    energy += dry[i] * dry[i]
  }

  const rms = Math.max(.001, Math.sqrt(energy / frames))
  if (!fx) {
    const clip = context.createBuffer(1, frames, rate)
    const samples = clip.getChannelData(0)
    let peak = 0
    for (let i = 0; i < frames; i++) {
      samples[i] = Math.tanh(.32 * dry[i] / rms)
      peak = Math.max(peak, Math.abs(samples[i]))
    }
    const level = (scream ? .46 : .54) / Math.max(peak, .001)
    for (let i = 0; i < frames; i++) samples[i] *= level
    return clip
  }

  // Finite effects live in the same buffer so mute/clear can stop all
  // reflections at once. Never feed the singers back into one another.
  const echo = fx === 'Echo', chorus = fx === 'Chorus', flutter = fx === 'Flutter'
  const lag = Math.round(rate * (echo ? beat / 2 : chorus ? .022 : flutter ? 0 : .088))
  const clip = context.createBuffer(1, frames + lag * (echo ? 2 : 1), rate)
  const samples = clip.getChannelData(0)
  const level = (scream ? .042 : .055) / rms
  for (let i = 0; i < samples.length; i++) {
    let sample = dry[i] || 0
    if (flutter) sample *= .79 + .21 * Math.sin(tau * i / rate * 3 / beat)
    else if (chorus) {
      const pos = i - lag + 68 * (1 + Math.sin(tau * .88 * i / rate))
      const a = Math.floor(pos), f = pos - a
      sample += .32 * ((dry[a] || 0) * (1 - f) + (dry[a + 1] || 0) * f)
    } else {
      sample += .34 * (dry[i - lag] || 0)
      if (echo) sample += .13 * (dry[i - 2 * lag] || 0)
    }
    samples[i] = .18 * Math.tanh(sample * level / .18)
  }
  return clip
}

// Measure the rendered audio once, including its effects. One hex digit
// represents 1/30 second. Rearticulate sustained notes at pitch boundaries
// and let reflections move the mouth more gently than the original voice.
function mouthLevels(buffer, { seconds, pitches }) {
  const samples = buffer.getChannelData(0)
  const step = rate / 30
  let levels = ''
  for (let start = 0; start < samples.length && levels.length < 96; start += step) {
    const end = Math.min(start + step, samples.length)
    let energy = 0
    for (let i = start; i < end; i++) energy += samples[i] * samples[i]
    const rms = Math.sqrt(energy / (end - start))
    const time = (start + end) / (2 * rate)
    const note = time / seconds * pitches.length
    const opening = time < seconds ? .13 + .87 * Math.sin(Math.PI * (note % 1)) : .55
    levels += Math.round(15 * opening * clamp((rms - .002) / .054, 0, 1)).toString(16)
  }
  return levels
}

export class Singers {
  constructor(ctx, output, { onChange = () => {} } = {}) {
    this.ctx = ctx
    this.output = output
    this.onChange = onChange
    this.pace = .6
    this.serial = 0
    this.turn = -1
    this.call = []
    this.listening = false
    this.ear = new Ear()
    this.parts = []
  }

  get state() {
    return this.parts.map(({ name, sound = 'Listening', fx = '—', source, muted }) => ({ name, sound, fx, active: !!source, muted }))
  }

  get faces() {
    const now = this.ctx.currentTime
    return this.parts.map(({ sound = 'Listening', fx = '—', muted, source, phrase = 0, started, levels }) => {
      const playing = source && !muted && now < started + (source.buffer.duration ?? levels.length / 30)
      const offset = playing ? clamp(Math.round((now - started) * 1000), 0, 3200) : 0
      return { sound, fx, muted, phrase, levels: playing ? levels : '', offset }
    })
  }

  add() {
    if (this.closed || this.parts.length >= voices.length) return
    const index = this.parts.length
    this.parts.push({ name: 'Voice 0' + (index + 1), muted: false })
    this.solo(index)
  }

  remove() {
    const part = this.parts.pop()
    if (!part) return
    this.stop(part)
    this.schedule()
    this.onChange()
  }

  stop(part) {
    if (!part.source) return
    part.source.onended = null
    part.source.stop()
    part.source.disconnect()
    part.source = null
  }

  mute(index) {
    const part = this.parts[index]
    if (!part) return
    if (part.muted) return this.solo(index)
    part.muted = true
    this.stop(part)
    this.schedule()
    this.onChange()
  }

  solo(index) {
    const part = this.parts[index]
    if (!part) return
    part.muted = false
    if (this.listening) return this.onChange()
    this.start(index, this.ctx.currentTime)
  }

  start(index, at) {
    const part = this.parts[index]
    this.stop(part)
    const phrase = this.ear.reply(index, at, this.pace, !part.sound, this.call)
    this.call = []
    part.sound = phrase.sound
    part.fx = pick(voices[index].fx.filter(fx => fx !== part.fx))
    const source = part.source = this.ctx.createBufferSource()
    source.buffer = sing(this.ctx, phrase, part.fx)
    source.connect(this.output)
    source.onended = () => {
      source.disconnect()
      if (part.source !== source) return
      part.source = null
      this.schedule()
      this.onChange()
    }
    part.levels = mouthLevels(source.buffer, phrase)
    part.started = Math.max(at, this.ctx.currentTime)
    part.phrase = ++this.serial
    source.start(at)
    this.turn = index
    // Leave a breath between lines, sometimes a longer opening for a person.
    const rest = .42 + Math.random() * (Math.random() < .25 ? 2.35 : 1.1)
    this.next = at + phrase.seconds + rest
    this.schedule()
    this.onChange()
  }

  // Hand the phrase to the next free singer, leaving the natural end and
  // reflected sound of the previous voice intact until that source ends.
  schedule() {
    clearTimeout(this.timer)
    if (this.listening || !this.parts.some(part => !part.muted && !part.source)) return
    const delay = Math.max(.01, this.next - this.ctx.currentTime)
    this.timer = setTimeout(() => {
      if (this.listening) return
      if (this.ctx.currentTime + .005 < this.next) return this.schedule()
      for (let n = 1; n <= this.parts.length; n++) {
        const index = (this.turn + n) % this.parts.length
        const part = this.parts[index]
        if (!part.muted && !part.source) return this.start(index, this.ctx.currentTime)
      }
    }, delay * 1000)
  }

  setTempo(bpm) {
    if (typeof bpm === 'string' && bpm.trim()) bpm = Number(bpm)
    if (!Number.isFinite(bpm)) return
    this.pace = 60 / clamp(bpm, 40, 240)
  }

  // Consume activity and pitch estimates only. Repeated silence must not
  // restart the wait, and a new onset cancels any pending answer.
  listen(sounding, hz) {
    if (this.closed) return
    if (sounding) {
      if (!this.listening) {
        clearTimeout(this.timer)
        this.call = []
        this.listening = true
      }
      if (this.parts.length && Number.isFinite(hz) && hz >= 70 && hz <= 1100) {
        this.call.push(hz)
        if (this.call.length > 60) this.call.shift()
      }
    } else if (this.listening) {
      this.listening = false
      this.next = this.ctx.currentTime + .29 + Math.random() * .38
      this.schedule()
    }
  }

  observe(padId) {
    if (this.closed || !Number.isInteger(padId) || padId < 0) return
    const now = this.ctx.currentTime
    this.ear.hit(padId, now)
    this.next = now + .23 + this.ear.spacing * (.7 + Math.random() * .5)
    this.schedule()
  }

  clear() {
    clearTimeout(this.timer)
    for (const part of this.parts) this.stop(part)
    this.parts = []
    this.ear = new Ear()
    this.call = []
    this.turn = -1
    this.listening = false
    this.onChange()
  }

  dispose() {
    if (this.closed) return
    this.closed = true
    this.clear()
  }
}
