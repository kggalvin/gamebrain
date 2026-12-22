import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { effects, Rack } from '../playtest/loop-parade/effects.mjs'
import { Studio } from '../playtest/loop-parade/sound.mjs'

test('All 54 reverb presets and four sound buttons map to bundled WAV files', () => {
  const folder = new URL('../playtest/loop-parade/', import.meta.url)
  const { options, value } = effects.find(fx => fx.id === 'reverb').controls.find(c => c.id === 'preset')
  assert.equal(options.length, 54)
  assert.equal(value, 'MediumHall')
  const samples = ['laugh', 'horn', 'whistle', 'nooo']
  for (const [dir, names] of [['ir/', options], ['audio/', samples]]) {
    const files = names.map(name => name + '.wav').sort()
    assert.deepEqual(readdirSync(new URL(dir, folder)).filter(f => f.endsWith('.wav')).sort(), files)
    for (const file of files) {
      const bytes = readFileSync(new URL(dir + file, folder))
      assert.equal(bytes.toString('ascii', 0, 4), 'RIFF')
      assert.equal(bytes.toString('ascii', 8, 12), 'WAVE')
      assert.equal(bytes.readUInt32LE(4) + 8, bytes.length)
    }
  }
})

// Track actual connections and values while allowing the test to control
// when each IR finishes decoding, independent of network timing.
function setup(t) {
  const param = () => ({ value: 1, cancelScheduledValues() {}, setTargetAtTime(value) { this.value = value } })
  const nodes = []
  const node = (...fields) => {
    const result = {
      context,
      outputs: new Set(),
      connect(to) { this.outputs.add(to); return to },
      disconnect(to) { if (to) assert.ok(this.outputs.delete(to)); else this.outputs.clear() }
    }
    for (const key of fields) result[key] = param()
    nodes.push(result)
    return result
  }
  const loads = [], errors = []
  const context = {
    sampleRate: 44100, currentTime: 2,
    createGain: () => node('gain'),
    createBiquadFilter: () => node('frequency', 'Q', 'gain'),
    createDynamicsCompressor: () => node('threshold', 'knee', 'ratio', 'attack', 'release'),
    createDelay: () => node('delayTime'),
    createBuffer: (_, length) => ({ getChannelData: () => new Float32Array(length) }),
    createBufferSource: () => Object.assign(node(), { start() {}, stop() { this.stopped = true } }),
    createConvolver: () => node(),
    decodeAudioData: request => request.decoded.promise
  }
  t.mock.method(globalThis, 'fetch', async (url, { signal }) => {
    const request = { url, signal, decoded: Promise.withResolvers() }
    loads.push(request)
    return { ok: true, arrayBuffer: async () => request }
  })
  const rack = new Rack(context, { onError: message => errors.push(message) })
  t.after(() => rack.dispose())
  return { rack, nodes, loads, errors }
}

test('The rack starts bypassed, applies changes and frees modulation sources and feedback loops', t => {
  const { rack, nodes, loads } = setup(t)
  assert.equal(loads.length, 0)
  rack.set('eq', 'lowMid', '-4')
  rack.set('eq', 'enabled', true)
  const filters = nodes.filter(n => n.frequency)
  assert.deepEqual(filters.map(n => n.frequency.value), [16000, 4000, 1000, 250, 60])
  assert.equal(filters[3].gain.value, -4)
  rack.set('eq', 'lowMid', 0)
  assert.equal(filters[3].gain.value, 0)
  rack.set('compressor', 'enabled', true)
  const compressor = nodes.find(n => n.threshold)
  assert.deepEqual(['threshold', 'knee', 'ratio', 'attack', 'release'].map(k => compressor[k].value),
    [-50, 40, 12, .003, .25])
  rack.set('pitch', 'enabled', true)
  rack.set('pitch', 'offset', -1)
  const sources = nodes.filter(n => n.loop)
  assert.equal(sources.length, 4)
  rack.set('pitch', 'enabled', false)
  assert.ok(sources.every(n => n.stopped && !n.outputs.size))
  rack.set('echo', 'enabled', true)
  rack.set('echo', 'feedback', 10)
  const delay = nodes.find(n => n.delayTime?.value === .32)
  const feedback = [...delay.outputs].find(n => n.outputs.has(delay))
  assert.equal(feedback.gain.value, .9)
  rack.dispose()
  assert.ok(nodes.every(n => !n.outputs.size))
})

test('Disconnecting a mic drops its echo and reverb tails while keeping settings and cached audio', async t => {
  const { rack, nodes, loads } = setup(t)
  const ready = rack.set('reverb', 'enabled', true)
  loads[0].decoded.resolve('hall')
  await ready
  rack.set('echo', 'time', .42)
  rack.set('echo', 'enabled', true)
  const old = nodes.filter(n => n.delayTime || n.buffer)
  assert.equal(old.length, 2)
  const studio = Object.assign(Object.create(Studio.prototype), {
    micRack: rack, source: rack.context.createGain(), monitor: rack.context.createGain()
  })
  studio.mic(null)
  assert.equal(studio.monitor.gain.value, 0)
  assert.ok(old.every(n => !n.outputs.size))
  assert.ok(nodes.some(n => n.outputs.size && n.delayTime?.value === .42))
  assert.ok(nodes.some(n => n.outputs.size && n.buffer === 'hall'))
  assert.equal(loads.length, 1)
})

test('Reverb loads only the latest local preset and ignores stale decodes after bypass or disposal', async t => {
  const { rack, nodes, loads, errors } = setup(t)
  rack.set('reverb', 'preset', '../elsewhere')
  const old = rack.set('reverb', 'enabled', true)
  assert.ok(loads[0].url.pathname.endsWith('/ir/MediumHall.wav'))
  await new Promise(resolve => setImmediate(resolve))
  const current = rack.set('reverb', 'preset', 'Small&Bright')
  assert.ok(loads[0].signal.aborted)
  assert.ok(decodeURIComponent(loads[1].url.pathname).endsWith('/ir/Small&Bright.wav'))
  loads[1].decoded.resolve('current')
  await current
  loads[0].decoded.resolve('old')
  await old
  assert.deepEqual(nodes.filter(n => n.buffer).map(n => n.buffer), ['current'])
  const pending = rack.set('reverb', 'preset', 'LargeHall')
  rack.set('reverb', 'enabled', false)
  assert.ok(loads[2].signal.aborted)
  loads[2].decoded.resolve('stale')
  await pending
  const retry = rack.set('reverb', 'enabled', true)
  loads[3].decoded.reject(Error('Bad WAV'))
  await retry
  assert.equal(errors.length, 1)
  assert.match(errors[0], /bypassed/)
  const last = rack.set('reverb', 'preset', 'DrumPlate')
  rack.dispose()
  loads[4].decoded.resolve('late')
  await last
  assert.deepEqual(nodes.filter(n => n.buffer).map(n => n.buffer), ['current'])
  assert.ok(nodes.every(n => !n.outputs.size))
})

// The horn has a long silent lead-in. Test the actual playback windows
// against the bundled PCM so a short challenge cue can't be a silent pad.
test('Each sampled cue starts on audible audio and uses a private output', () => {
  let route, start, envelope
  const ctx = {
    currentTime: 3,
    createBufferSource: () => ({
      connect: n => n,
      start: (at, offset, duration) => { start = { at, offset, duration } }
    }),
    createGain: () => ({
      connect: n => { route = n },
      gain: {
        setValueAtTime: (v, at) => envelope.push([v, at]),
        linearRampToValueAtTime: (v, at) => envelope.push([v, at])
      }
    })
  }
  const studio = Object.assign(Object.create(Studio.prototype), {
    ctx, samples: {}, cue: {}, previews: new Set(), sources: new Set()
  })
  for (const [id, name] of ['laugh', 'horn', 'whistle', 'nooo'].entries()) {
    const wav = readFileSync(new URL('../playtest/loop-parade/audio/' + name + '.wav', import.meta.url))
    const data = wav.indexOf('data') + 8, rate = wav.readUInt32LE(28)
    const clip = { duration: wav.readUInt32LE(data - 4) / rate }
    for (const preview of [true, false]) {
      envelope = []
      studio.play(id, clip, { short: true, preview })
      assert.equal(route, preview ? studio.cue : studio.samples)
      assert.equal(start.duration, .38)
      assert.equal(start.at, ctx.currentTime)
      assert.ok(start.offset + start.duration <= clip.duration)
      const peak = Math.max(...envelope.map(([v]) => v))
      assert.equal(peak, preview ? .52 : 1)
      const from = data + 2 * Math.round(rate * start.offset / 2)
      let energy = 0
      for (let i = from; i < from + rate * .1; i += 2) energy += (wav.readInt16LE(i) / 32768) ** 2
      assert.ok(Math.sqrt(energy / (rate * .05)) > .035, name + ' should sound within 100 ms')
    }
  }
})
