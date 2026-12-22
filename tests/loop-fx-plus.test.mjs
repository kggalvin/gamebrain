import test from 'node:test'
import assert from 'node:assert/strict'
import { effects, Rack } from '../playtest/loop-parade/effects.mjs'

function setup(t) {
  const nodes = []
  const param = () => ({
    value: 1, cancelScheduledValues() {},
    setTargetAtTime(value, time, seconds) {
      assert.ok(Number.isFinite(value) && time > 0 && seconds > 0)
      this.value = value
    }
  })
  function node(fields) {
    const result = {
      ...fields, outputs: new Set(),
      connect(to) { this.outputs.add(to); return to },
      disconnect(to) { if (to) assert.ok(this.outputs.delete(to)); else this.outputs.clear() }
    }
    nodes.push(result)
    return result
  }
  const rack = new Rack({
    currentTime: 1,
    createGain: () => node({ gain: param() }),
    createDelay: max => node({ delayTime: param(), max }),
    createWaveShaper: () => node({}),
    createOscillator: () => node({
      frequency: param(),
      start() { assert.ok(!this.started); this.started = true },
      stop() { assert.ok(this.started && !this.stopped); this.stopped = true }
    })
  })
  t.after(() => rack.dispose())
  return { rack, nodes }
}

test('the panel leads with pitch, delay and reverb while the rack preserves the original signal order', t => {
  assert.deepEqual(effects.map(e => e.label), [
    'Pitch shift', 'Delay', 'Reverb', 'Equalizer', 'Compressor', 'Ring mod', 'Flanger', 'Wavefolder'
  ])
  const { rack, nodes } = setup(t)
  const old = ['eq', 'compressor', 'pitch', 'reverb', 'echo']
  assert.deepEqual([...rack.stages.keys()].filter(id => old.includes(id)), old)
  assert.deepEqual(new Set(rack.stages.keys()), new Set(effects.map(e => e.id)))
  assert.ok(!nodes.some(n => n.started))
  for (const [id, mix] of [['ring', .7], ['flanger', .5], ['fold', .45]]) {
    const stage = rack.stages.get(id)
    assert.equal(stage.enabled, false)
    rack.set(id, 'enabled', true)
    assert.equal(stage.wet.gain.value, mix)
    assert.equal(stage.dry.gain.value, 1 - mix)
    for (const [input, wet] of [[2, 1], ['0.28', .28], [Infinity, .28], [NaN, .28], [-1, 0]]) {
      rack.set(id, 'mix', input)
      assert.equal(stage.wet.gain.value, wet)
      assert.equal(stage.dry.gain.value, 1 - wet)
    }
  }
})

test('ring modulates a zero-based gain, and the flanger stays inside its delay buffer at full depth', t => {
  const { rack, nodes } = setup(t)
  rack.set('ring', 'enabled', true)
  rack.set('flanger', 'enabled', true)
  const [ring, lfo] = nodes.filter(n => n.started)
  const carrier = rack.stages.get('ring').effect.input
  assert.equal(carrier.gain.value, 0)
  assert.ok(ring.outputs.has(carrier.gain))
  assert.equal(ring.frequency.value, 90)
  rack.set('ring', 'frequency', 9000)
  assert.equal(ring.frequency.value, 800)
  assert.equal(lfo.frequency.value, .4)
  rack.set('flanger', 'rate', '-2')
  assert.equal(lfo.frequency.value, .1)
  const tap = rack.stages.get('flanger').effect.input
  const [depth] = lfo.outputs
  assert.ok(depth.outputs.has(tap.delayTime))
  assert.equal(depth.gain.value, .7 * .0032)
  rack.set('flanger', 'depth', 4)
  assert.ok(tap.delayTime.value - depth.gain.value > 0)
  assert.ok(tap.delayTime.value + depth.gain.value < tap.max)
  rack.set('flanger', 'depth', 0)
  assert.equal(depth.gain.value, 0)
})

test('the oversampled wavefolder preserves silence, folds symmetrically and limits peaks', t => {
  const { rack } = setup(t)
  rack.set('fold', 'enabled', true)
  const { input, output } = rack.stages.get('fold').effect
  assert.ok(input.outputs.has(output))
  assert.equal(output.oversample, '2x')
  const { curve } = output
  const center = (curve.length - 1) / 2
  assert.equal(curve[center], 0)
  assert.ok(curve.every((x, i) => Math.abs(x) < .301 && x === -curve[curve.length - 1 - i]))
  assert.ok(curve[center + 200] > 0 && curve[center + 800] < 0 && curve.at(-1) > 0)
  rack.set('fold', 'drive', -1)
  assert.ok(Math.abs(input.gain.value * curve[center + 1] * center - 1) < .001)
  rack.set('fold', 'drive', 2)
  assert.equal(input.gain.value, 1)
})

test('clearing tails rebuilds active effects, and bypass and disposal release every modulation source', t => {
  const { rack, nodes } = setup(t)
  for (const id of ['ring', 'flanger', 'fold']) rack.set(id, 'enabled', true)
  rack.set('ring', 'frequency', 270)
  rack.set('flanger', 'rate', 2)
  const old = nodes.filter(n => n.started || n.delayTime || n.curve)
  rack.clearTails()
  assert.ok(old.every(n => n.outputs.size === 0 && (!n.started || n.stopped)))
  assert.deepEqual(nodes.filter(n => n.started && !n.stopped).map(n => n.frequency.value), [270, 2])
  for (const id of ['ring', 'flanger', 'fold']) {
    rack.set(id, 'enabled', false)
    assert.equal(rack.stages.get(id).dry.gain.value, 1)
  }
  assert.ok(nodes.every(n => !n.started || n.stopped))
  rack.set('ring', 'enabled', true)
  rack.dispose()
  assert.ok(nodes.every(n => n.outputs.size === 0 && (!n.started || n.stopped)))
})
