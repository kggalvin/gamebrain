import { Jungle } from './pitch.mjs'

// Singy Songy PlayRoom signal order, frequencies, ranges and starting values.
// The caller routes the output to monitoring, recording or the room.
const presets = [
  '1ow40', '2ow50', 'APlate', 'AutoPark', 'BackSlap', 'BigBottom',
  'BrickWall', 'BuckRam', 'Doubler', 'DrumPlate', 'EchoPlate', 'FatPlate',
  'GatedAmbience', 'GetItWet', 'GuitarPlate', 'HornPlate', 'InsideOut', 'InThePast',
  'JazzHall', 'LargeAmbience', 'LargeChurch', 'LargeHall', 'LargePlate', 'LargeRoom',
  'LargeStage', 'MediumAmbience', 'MediumHall', 'MediumHallStage', 'Metallica', 'MusicClub',
  'Rebound', 'Ricochet', 'RPLargePlate', 'ShortPlate', 'SillicaBeads', 'SilverPlate',
  'SlapPlate', 'Small&Bright', 'SmallAmbience', 'SmallChurch', 'SmallHall', 'SmallPlate',
  'SmallStage', 'SnarePlate', 'StrongAmbience', 'SuddenStop', 'Surfin', 'ThinPlate',
  'TremeloLtoR', 'Varoom', 'VeryLargeAmbience', 'VocalPlate', 'VoxPlate2', 'VoxWhispers'
]
const bands = [
  ['high', 'High', 'highshelf', 16000],
  ['highMid', 'High-mid', 'peaking', 4000],
  ['mid', 'Mid', 'peaking', 1000],
  ['lowMid', 'Low-mid', 'peaking', 250],
  ['low', 'Low', 'lowshelf', 60]
]

const knob = (id, label, min, max, step, value, unit = '') => ({ id, label, min, max, step, value, unit })
const gain = () => knob('gain', 'Gain', 0, 1, .00001, 1)
const blend = (wet, dry) => [knob('wet', 'Wet', 0, 1, .01, wet), knob('dry', 'Dry', 0, 1, .01, dry)]
export const effects = [
  { id: 'eq', label: 'Equalizer', controls: [
    ...bands.map(([id, label]) => knob(id, label, -40, 40, .1, 0, 'dB')), gain()
  ] },
  { id: 'compressor', label: 'Compressor', controls: [
    knob('threshold', 'Threshold', -100, 0, .1, -50, 'dB'),
    knob('knee', 'Knee', 0, 40, .1, 40, 'dB'),
    knob('ratio', 'Ratio', 1, 20, .1, 12, ':1'),
    knob('attack', 'Attack', 0, 1, .00001, .003, 's'),
    knob('release', 'Release', 0, 1, .00001, .25, 's'), gain()
  ] },
  { id: 'pitch', label: 'Pitch shifter', controls: [
    knob('offset', 'Pitch', -1.5, 1.5, .01, 0), ...blend(.99, 0)
  ] },
  { id: 'reverb', label: 'Reverb', controls: [
    { id: 'preset', label: 'Preset', options: presets, value: 'MediumHall' }, ...blend(.5, .5)
  ] },
  { id: 'echo', label: 'Echo', controls: [
    knob('time', 'Time', .05, 1, .01, .32, 's'),
    knob('feedback', 'Feedback', 0, .9, .01, .35),
    knob('mix', 'Dry / wet', 0, 1, .01, .3)
  ] }
]

function processor(context, id, impulse) {
  if (id === 'pitch') return new Jungle(context)
  const params = {}
  const nodes = []
  if (id === 'eq') {
    for (const [name, , type, frequency] of bands) {
      const filter = context.createBiquadFilter()
      filter.type = type
      filter.frequency.value = Math.min(frequency, context.sampleRate / 2)
      filter.Q.value = 1
      params[name] = filter.gain
      nodes.push(filter)
    }
  } else if (id === 'compressor') {
    const compressor = context.createDynamicsCompressor()
    for (const key of ['threshold', 'knee', 'ratio', 'attack', 'release']) params[key] = compressor[key]
    nodes.push(compressor)
  } else if (id === 'reverb') {
    const convolver = context.createConvolver()
    convolver.buffer = impulse
    nodes.push(convolver)
  } else if (id === 'echo') {
    const delay = context.createDelay(1)
    const feedback = context.createGain()
    params.time = delay.delayTime
    params.feedback = feedback.gain
    // Only delayed audio recirculates. Keep feedback below unity.
    delay.connect(feedback).connect(delay)
    return { input: delay, output: delay, params, dispose() { delay.disconnect(); feedback.disconnect() } }
  }
  if (id === 'eq' || id === 'compressor') {
    const output = context.createGain()
    params.gain = output.gain
    nodes.push(output)
  }
  for (let i = 1; i < nodes.length; i++) nodes[i - 1].connect(nodes[i])
  return { input: nodes[0], output: nodes.at(-1), params, dispose() { for (const node of nodes) node.disconnect() } }
}

// Each stage keeps a stable through path. Bypassing releases processing nodes,
// including looping pitch sources and the echo feedback connection.
class Stage {
  constructor(context, input, { id, controls }) {
    this.context = context
    this.id = id
    this.input = input
    this.output = context.createGain()
    this.dry = context.createGain()
    this.wet = context.createGain()
    input.connect(this.dry).connect(this.output)
    this.wet.connect(this.output)
    this.controls = controls
    this.values = Object.fromEntries(controls.map(c => [c.id, c.value]))
    this.enabled = false
  }

  configure(field) {
    const { effect, values } = this
    if (!effect) return
    const set = (param, value) => {
      if (!field || !this.context.currentTime) param.value = value
      else param.setTargetAtTime(value, this.context.currentTime, .006)
    }
    if (field === 'offset') effect.setOffset(values.offset)
    else if (field && effect.params?.[field]) set(effect.params[field], values[field])
    else {
      if (!field) {
        effect.setOffset?.(values.offset)
        for (const [key, param] of Object.entries(effect.params || {})) set(param, values[key])
      }
      const mix = values.mix ?? 1
      set(this.wet.gain, values.wet ?? mix)
      set(this.dry.gain, values.dry ?? 1 - mix)
    }
  }

  connect(impulse) {
    const next = processor(this.context, this.id, impulse)
    this.bypass()
    this.effect = next
    this.configure()
    this.input.connect(next.input)
    next.output.connect(this.wet)
  }

  bypass() {
    if (!this.effect) return
    this.dry.gain.cancelScheduledValues(0)
    this.wet.gain.cancelScheduledValues(0)
    this.dry.gain.value = 1
    this.input.disconnect(this.effect.input)
    this.effect.dispose()
    this.effect = null
  }
}

export class Rack {
  constructor(context, { onError = () => {}, onStatus = () => {} } = {}) {
    this.context = context
    this.onError = onError
    this.onStatus = onStatus
    this.input = this.output = context.createGain()
    this.stages = new Map()
    for (const effect of effects) {
      const stage = new Stage(context, this.output, effect)
      this.stages.set(effect.id, stage)
      this.output = stage.output
    }
  }

  set(id, field, value) {
    const stage = this.stages.get(id)
    if (!stage) return
    if (field === 'enabled') {
      if (typeof value !== 'boolean' || stage.enabled === value) return stage.pending
      stage.enabled = value
      if (!value) {
        if (id === 'reverb' && this.loading) {
          this.loading.abort()
          this.onStatus('Reverb off.')
        }
        stage.bypass()
      } else if (id === 'reverb') return stage.pending = this.loadReverb(stage)
      else stage.connect()
      return
    }
    const control = stage.controls.find(c => c.id === field)
    if (!control) return
    if (field === 'preset') {
      if (!presets.includes(value) || stage.values.preset === value) return stage.pending
      stage.values.preset = value
      if (stage.enabled) return stage.pending = this.loadReverb(stage)
      return
    }
    if (typeof value === 'string' && value.trim()) value = Number(value)
    if (!Number.isFinite(value)) return
    stage.values[field] = Math.min(control.max, Math.max(control.min, value))
    stage.configure(field)
  }

  async loadReverb(stage) {
    const { preset } = stage.values
    this.loading?.abort()
    const request = this.loading = new AbortController()
    try {
      if (this.cached?.preset !== preset) {
        this.onStatus('Loading ' + preset + '…')
        const url = new URL('./ir/' + encodeURIComponent(preset) + '.wav', import.meta.url)
        const res = await fetch(url, { signal: request.signal, mode: 'same-origin', redirect: 'error' })
        if (!res.ok) throw Error('Preset unavailable')
        const impulse = await this.context.decodeAudioData(await res.arrayBuffer())
        // Decoding itself cannot be aborted. Never install an older selection.
        if (request.signal.aborted) return
        this.cached = { preset, impulse }
      }
      stage.connect(this.cached.impulse)
      this.onStatus(preset + ' ready.')
    } catch {
      if (request.signal.aborted) return
      stage.bypass()
      this.onError('Could not load ' + preset + '. Reverb bypassed. Choose another preset or toggle reverb to retry.')
    } finally {
      if (this.loading === request) this.loading = null
    }
  }

  // New processing nodes start with empty delay lines and filter history.
  // Keep the active settings, decoded impulse and external connections.
  clearTails() {
    for (const stage of this.stages.values()) {
      if (stage.effect) stage.connect(this.cached?.impulse)
    }
  }

  dispose() {
    this.loading?.abort()
    this.cached = null
    for (const stage of this.stages.values()) stage.bypass()
    for (const stage of this.stages.values()) {
      stage.input.disconnect()
      stage.dry.disconnect()
      stage.wet.disconnect()
    }
    this.output.disconnect()
    this.stages.clear()
  }
}
