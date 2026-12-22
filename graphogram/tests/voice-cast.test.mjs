import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultCast, assignVoice, shuffleCast } from '../voice-cast.mjs'

const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']
const voices = Object.freeze(ids.map(id => ({ id, label: id.toUpperCase(), via: 'ElevenLabs' })))

test('eight portraits start in catalog order and trade voices on selection', () => {
  const cast = Object.freeze(defaultCast(voices, 8))
  assert.deepEqual(cast, ids)
  assert.deepEqual(assignVoice(cast, 2, 'h', voices), ['a', 'b', 'h', 'd', 'e', 'f', 'g', 'c'])
})

test('a repeated catalog ID occupies only one slot in each round', () => {
  const repeated = [voices[0], ...voices]
  assert.deepEqual(defaultCast(repeated, 8), ids)
  assert.deepEqual(shuffleCast(ids, repeated, () => 0.5).sort(), ids)
})

test('invalid or unchanged selections leave a fresh copy of the cast', () => {
  const cast = defaultCast(voices, 8)
  for (const [portrait, id] of [[-1, 'a'], [8, 'b'], [1.5, 'b'], [0, 'missing'], [2, 'c']]) {
    const next = assignVoice(cast, portrait, id, voices)
    assert.notEqual(next, cast)
    assert.deepEqual(next, ids)
  }
})

test('a short catalog repeats in order and manual selection edits just one portrait', () => {
  const few = voices.slice(0, 3)
  const cast = defaultCast(few, 8)
  assert.deepEqual(cast, ['a', 'b', 'c', 'a', 'b', 'c', 'a', 'b'])
  assert.deepEqual(assignVoice(cast, 6, 'b', few), ['a', 'b', 'c', 'a', 'b', 'c', 'b', 'b'])
  const shuffled = shuffleCast(cast, few, () => 0)
  for (let i = 0; i < 8; i += 3) {
    const round = shuffled.slice(i, i + 3)
    assert.equal(new Set(round).size, Math.min(3, 8 - i))
    assert.ok(round.every(id => ['a', 'b', 'c'].includes(id)))
  }
})

test('shuffle changes a cast of eight distinct voices even when the draw repeats it', () => {
  const cast = Object.freeze(defaultCast(voices, 8))
  const shuffled = shuffleCast(cast, voices, () => 0.999)
  assert.notDeepEqual(shuffled, cast)
  assert.deepEqual(shuffled.sort(), ids)
})

test('voices beyond the first eight are available for selection and shuffle', () => {
  const more = [...voices, { id: 'i', label: 'I', via: 'ElevenLabs' }]
  const cast = defaultCast(more, 8)
  assert.deepEqual(assignVoice(cast, 0, 'i', more), ['i', ...ids.slice(1)])
  const shuffled = shuffleCast(cast, more, () => 0)
  assert.equal(shuffled.length, 8)
  assert.equal(new Set(shuffled).size, 8)
  assert.ok(shuffled.includes('i'))
})

test('empty and single-option casts only change when another voice is available', () => {
  assert.deepEqual(defaultCast([], 8), [])
  assert.deepEqual(shuffleCast([], []), [])
  assert.deepEqual(shuffleCast(['a'], voices, () => 0.999), ['b'])
  const cast = ['a', 'a']
  const shuffled = shuffleCast(cast, voices.slice(0, 1))
  assert.notEqual(shuffled, cast)
  assert.deepEqual(shuffled, cast)
})
