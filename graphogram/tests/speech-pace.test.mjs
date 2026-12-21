import test from 'node:test'
import assert from 'node:assert/strict'
import {SpeechInput} from '../speech-input.js'

async function listen(t, speed) {
  const heard = []
  const input = new SpeechInput(() => {}, (...args) => heard.push(args))
  const mic = {readyState:'live', enabled:true}
  const ctx = {
    sampleRate:48000,
    audioWorklet:{async addModule() {}},
    createMediaStreamSource:() => ({connect() {}, disconnect() {this.closed = true}})
  }
  globalThis.document = {hidden:false}
  globalThis.window = globalThis
  globalThis.MediaStream = class {}
  globalThis.AudioWorkletNode = class {
    port = {close() {this.closed = true}}
    disconnect() {this.closed = true}
  }
  input.ready = Promise.resolve({
    KaldiRecognizer:class {
      requests = 0
      on(event, callback) { this[event] = value => callback({result:value}) }
      acceptWaveformFloat() {}
      retrieveFinalResult() { this.requests++ }
      remove() {this.closed = true}
    },
    terminate() {}
  })
  t.after(() => {
    input.close()
    for (const name of ['document','window','MediaStream','AudioWorkletNode']) delete globalThis[name]
  })
  input.setSpeed(speed)
  input.start('first', mic, ctx)
  await new Promise(resolve => setImmediate(resolve))
  const {decoder,node,source} = input.turn
  // One 50 ms audio block. The fake worker emits one response per block.
  function frame(level = 0, partial = 'turn here') {
    const data = new Float32Array(ctx.sampleRate / 20)
    data[0] = level
    node.port.onmessage({data})
    if (partial !== null) decoder.partialresult({partial})
  }
  function quiet(count, partial) {
    for (let i = 0; i < count; i++) frame(0, partial)
  }
  return {input, heard, mic, ctx, decoder, node, source, frame, quiet}
}

for (const speed of [1, 2]) {
  test('speed ' + speed + ' leaves endpoint detection to Vosk', async t => {
    const {frame, quiet, decoder, heard} = await listen(t, speed)
    frame(.1)
    quiet(40)
    assert.equal(decoder.requests, 0)
    assert.deepEqual(heard, [])
    decoder.result({text:'ordinary final'})
    assert.deepEqual(heard, [['first','ordinary final']])
  })
}

test('speed 3 waits through a clause break and uses only the final transcript', async t => {
  const {frame, quiet, decoder, heard} = await listen(t, 3)
  quiet(20) // No audio activity.
  frame(.1)
  quiet(14) // A 700 ms pause.
  frame(.009)
  quiet(14)
  assert.equal(decoder.requests, 0)
  quiet(1)
  quiet(20) // One request even if the decoder takes a while.
  assert.equal(decoder.requests, 1)
  assert.deepEqual(heard, [])
  decoder.result({text:'  turn there  '})
  assert.deepEqual(heard, [['first','turn there']])
})

test('changing or empty partials and a backed-up worker cannot trigger an early final', async t => {
  const {frame, quiet, decoder, heard} = await listen(t, 3)
  frame(.1)
  quiet(20, '')
  quiet(4, 'one')
  quiet(4, 'one two')
  quiet(2, null)
  decoder.partialresult({partial:'one two'})
  assert.equal(decoder.requests, 0)
  decoder.result({text:'one two three'})
  quiet(20)
  assert.equal(decoder.requests, 0)
  assert.deepEqual(heard, [['first','one two three']])
})

test('muting and pace changes reset pending quiet time, seat switches discard late results', async t => {
  const {input, frame, quiet, decoder, mic, ctx, heard, node, source} = await listen(t, 3)
  frame(.1)
  quiet(14)
  mic.muted = true
  quiet(5)
  mic.muted = false
  quiet(15)
  frame(.1)
  quiet(14)
  input.setSpeed(2)
  input.setSpeed(3)
  quiet(15)
  assert.equal(decoder.requests, 0)
  frame(.1)
  quiet(15)
  assert.equal(decoder.requests, 1)
  input.start('next', mic, ctx)
  decoder.result({text:'old seat'})
  assert.deepEqual(heard, [])
  for (const item of [decoder, source, node, node.port]) assert.equal(item.closed, true)
})
