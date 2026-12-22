import test from 'node:test'
import assert from 'node:assert/strict'
import { Singers, vocalClip, vocalNames } from '../playtest/loop-parade/singers.mjs'

// Generate real PCM but drive the audio clock and source completions by hand.
function ensemble(t) {
  const output = {}, sources = [], changes = []
  const ctx = {
    currentTime: 0,
    createBuffer(channels, length, rate) {
      assert.equal(channels, 1)
      const samples = new Float32Array(length)
      return { getChannelData: () => samples, duration: length / rate, sampleRate: rate }
    },
    createBufferSource() {
      const source = {
        connect(target) { assert.equal(target, output); this.connected = true },
        start(at) { this.at = at },
        stop() { this.stopped = true },
        disconnect() { this.connected = false }
      }
      sources.push(source)
      return source
    }
  }
  const singers = new Singers(ctx, output, { onChange: () => changes.push(singers.state) })
  t.after(() => singers.dispose())
  return { ctx, sources, changes, singers }
}

test('Four distinct singers render bounded vocal gestures, changing their effects on the next phrase', t => {
  const { singers, sources } = ensemble(t)
  for (let n = 0; n < 5; n++) singers.add()
  const first = singers.state
  assert.deepEqual(first.map(p => p.name), ['Voice 01', 'Voice 02', 'Voice 03', 'Voice 04'])
  assert.deepEqual(first.map(p => p.sound), ['Hum', 'Ooh', 'Ahh', 'Sigh'])
  assert.ok(first.every(p => p.active && !p.muted))
  assert.equal(sources.length, 4)
  for (let n = 0; n < 4; n++) {
    singers.solo(n)
    assert.notEqual(singers.state[n].fx, first[n].fx)
    assert.ok(sources[n].stopped && !sources[n].connected)
  }
  for (const { buffer } of sources) {
    const data = buffer.getChannelData(0)
    assert.equal(data[0], 0)
    assert.ok(data.every(x => Math.abs(x) <= .18001))
    assert.ok(data.some(x => Math.abs(x) > .03))
  }
})

test('Sixteen vocal pads have distinct attacks, smooth edges and bounded playable levels', t => {
  const { ctx } = ensemble(t)
  assert.equal(vocalNames.length, 16)
  assert.equal(new Set(vocalNames).size, 16)
  assert.ok(vocalNames.every(name => name.length > 0 && name.length <= 8))
  assert.throws(() => vocalClip(ctx, -1), RangeError)
  assert.throws(() => vocalClip(ctx, 16), RangeError)
  const shapes = new Set()
  for (const id of vocalNames.keys()) {
    const clip = vocalClip(ctx, id)
    const data = clip.getChannelData(0)
    assert.ok(data.every(Number.isFinite))
    assert.ok(!data[0] && !data.at(-1))
    const peak = data.reduce((v, x) => Math.max(v, Math.abs(x)), 0)
    assert.ok(peak >= .45 && peak <= .60, vocalNames[id])
    // Compare the energy envelope in 30 ms bins during the first 180 ms.
    const step = Math.floor(.03 * clip.sampleRate)
    const bins = Array.from({ length: 6 }, (_, i) =>
      data.subarray(i * step, (i + 1) * step).reduce((v, x) => v + x * x, 0).toFixed(2))
    shapes.add(bins.join(','))
  }
  assert.equal(shapes.size, 16)
})

// Probe the fundamental of a held note after its opening pitch slide.
function amplitude(buffer, hz, start = .22, end = .4) {
  const samples = buffer.getChannelData(0)
  let x = 0, y = 0
  for (let i = Math.floor(start * buffer.sampleRate); i < end * buffer.sampleRate; i++) {
    const phase = i * Math.PI * 2 * hz / buffer.sampleRate
    x += samples[i] * Math.cos(phase)
    y += samples[i] * Math.sin(phase)
  }
  return Math.hypot(x, y)
}

test('The same pad predicts a different sung pitch after learning a different continuation', t => {
  t.mock.method(Math, 'random', () => .1)
  for (const continuation of [4, 2]) {
    const { singers, sources } = ensemble(t)
    for (let i = 0; i < 15; i++) {
      singers.observe(4)
      singers.observe(continuation)
    }
    singers.observe(4)
    singers.add()
    const g = amplitude(sources[0].buffer, 98)
    const f = amplitude(sources[0].buffer, 174.6)
    assert.ok(continuation === 4 ? g > 3 * f : f > 3 * g)
  }
})

test('Phrase pacing changes length, rapid hits invite huffs and singers leave space between turns', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  t.mock.method(Math, 'random', () => .1)
  const { ctx, singers, sources } = ensemble(t)
  singers.setTempo(80)
  singers.add()
  const slow = sources.at(-1).buffer.duration
  singers.clear()
  singers.setTempo(160)
  singers.add()
  assert.ok(sources.at(-1).buffer.duration < .55 * slow)
  for (let i = 0; i < 8; i++) {
    ctx.currentTime += .1
    singers.observe(4)
  }
  singers.solo(0)
  assert.equal(singers.state[0].sound, 'Huff')
  const first = sources.at(-1)
  singers.add()
  const second = sources.at(-1)
  first.onended()
  second.onended()
  ctx.currentTime += .4
  t.mock.timers.tick(400)
  assert.ok(singers.state.every(s => !s.active))
  ctx.currentTime += 2
  t.mock.timers.tick(2000)
  assert.deepEqual(singers.state.map(s => s.active), [true, false])
  sources.at(-1).onended()
  ctx.currentTime += 3
  t.mock.timers.tick(3000)
  assert.deepEqual(singers.state.map(s => s.active), [false, true])
})

test('Live singing holds new phrases, then answers the contour after a pause', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  t.mock.method(Math, 'random', () => .5)
  const { ctx, singers, sources } = ensemble(t)
  function advance(seconds) {
    ctx.currentTime += seconds
    t.mock.timers.tick(Math.round(seconds * 1000))
  }
  singers.add()
  sources[0].onended()
  singers.listen(true, 0)
  singers.observe(2)
  advance(8)
  assert.equal(sources.length, 1)
  singers.listen(false, 0)
  advance(.22)
  assert.equal(sources.length, 1)
  for (const pitch of [196, 220, 294]) {
    for (let n = 0; n < 10; n++) {
      singers.listen(true, n === 5 ? 0 : pitch)
      advance(.03)
    }
  }
  assert.equal(sources.length, 1)
  for (let i = 0; i < 8; i++) {
    singers.listen(false, 0)
    advance(.03)
  }
  assert.equal(sources.length, 1)
  advance(.3)
  assert.equal(sources.length, 2)
  const answer = sources[1].buffer
  assert.ok(amplitude(answer, 98, .12, .28) > 3 * amplitude(answer, 147, .12, .28))
  assert.ok(amplitude(answer, 147, .74, .87) > 3 * amplitude(answer, 98, .74, .87))
})

test('An unpitched human call still gets a turn without leaking an earlier melody', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { ctx, singers, sources } = ensemble(t)
  singers.listen(true, 0)
  singers.add()
  singers.listen(true, NaN)
  singers.listen(true, Infinity)
  assert.ok(!singers.state[0].active)
  assert.equal(sources.length, 0)
  singers.listen(false, 0)
  ctx.currentTime += .8
  t.mock.timers.tick(800)
  assert.equal(sources.length, 1)
  assert.ok(sources[0].buffer.getChannelData(0).every(Number.isFinite))
})

test('Muting, removal and exit stop sources, including scheduled tails and future answers', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const { ctx, singers, changes, sources } = ensemble(t)
  singers.add()
  singers.add()
  singers.mute(0)
  assert.ok(singers.state[0].muted && !singers.state[0].active)
  assert.ok(sources[0].stopped && !sources[0].connected)
  singers.remove()
  assert.equal(singers.state.length, 1)
  assert.ok(sources[1].stopped)
  singers.solo(0)
  assert.ok(!singers.state[0].muted && singers.state[0].active)
  sources.at(-1).onended()
  singers.clear()
  ctx.currentTime = 10
  t.mock.timers.tick(10000)
  assert.deepEqual(changes.at(-1), [])
  assert.equal(sources.length, 3)
  singers.add()
  singers.dispose()
  singers.add()
  assert.equal(sources.length, 4)
  assert.ok(sources.every(s => !s.connected))
  assert.deepEqual(singers.state, [])
})

test('Faces follow the audio clock and never reuse a phrase ID after mute, restart or clear', t => {
  t.mock.method(Math, 'random', () => .5)
  const { ctx, singers, sources } = ensemble(t)
  singers.listen(true, 220)
  singers.add()
  assert.deepEqual(singers.faces, [
    { sound: 'Listening', fx: '—', muted: false, phrase: 0, levels: '', offset: 0 }
  ])
  singers.listen(false, 0)
  singers.solo(0)
  singers.add()
  const first = singers.faces
  for (const [i, face] of first.entries()) {
    const { sound, fx, muted } = singers.state[i]
    assert.deepEqual(face, { sound, fx, muted, phrase: i + 1, levels: face.levels, offset: 0 })
    assert.match(face.levels, /^[\da-f]{1,96}$/)
    assert.equal(face.levels.length, Math.ceil(sources[i].buffer.duration * 30))
  }
  ctx.currentTime = .1236
  assert.deepEqual(singers.faces[0], { ...first[0], offset: 124 })
  const oldEnd = sources[0].onended
  singers.solo(0)
  oldEnd()
  assert.equal(singers.faces[0].phrase, 3)
  assert.equal(singers.faces[0].offset, 0)
  assert.ok(singers.faces[0].levels)
  assert.equal(singers.faces[1].offset, 124)
  singers.mute(1)
  assert.deepEqual(singers.faces[1], { ...first[1], muted: true, levels: '', offset: 0 })
  sources[2].onended()
  assert.equal(singers.faces[0].levels, '')
  assert.equal(singers.faces[0].phrase, 3)
  singers.clear()
  assert.deepEqual(singers.faces, [])
  singers.add()
  assert.equal(singers.faces[0].phrase, 4)
  singers.remove()
  assert.deepEqual(singers.faces, [])
})

test('Mouth levels articulate sustained notes, cap long echoes and close at the end of the buffer', t => {
  t.mock.method(Math, 'random', () => .99)
  const { ctx, singers, sources } = ensemble(t)
  singers.setTempo(40)
  singers.add()
  const [{ levels, fx }] = singers.faces
  assert.equal(fx, 'Echo')
  assert.equal(levels.length, 96)
  const frame = i => parseInt(levels[i], 16)
  // Three held notes. The mouth narrows at both transitions despite high RMS.
  assert.ok(frame(9) >= 10 && frame(27) >= 10 && frame(46) >= 10)
  assert.ok(frame(18) <= 4 && frame(37) <= 4)
  assert.ok(frame(65) > 0 && frame(65) < frame(46))
  ctx.currentTime = 3.21
  assert.equal(singers.faces[0].offset, 3200)
  ctx.currentTime = sources[0].buffer.duration
  assert.equal(singers.faces[0].levels, '')
  assert.equal(singers.faces[0].offset, 0)
})

test('An isolated huff and its two quieter echoes have visible rests between them', t => {
  const random = t.mock.method(Math, 'random', () => .1)
  const { ctx, singers } = ensemble(t)
  singers.add()
  for (let i = 0; i < 8; i++) {
    ctx.currentTime += .1
    singers.observe(4)
  }
  random.mock.mockImplementation(() => .99)
  singers.solo(0)
  const [{ levels, sound, fx }] = singers.faces
  assert.equal(sound, 'Huff')
  assert.equal(fx, 'Echo')
  const peaks = levels.split(/0+/).filter(Boolean).map(s => Math.max(...Array.from(s, c => parseInt(c, 16))))
  assert.equal(peaks.length, 3)
  assert.ok(peaks[0] > peaks[1] && peaks[1] > peaks[2])
})
