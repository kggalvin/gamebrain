import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {games} from '../games/signals.js'

const lobby = readFileSync(new URL('../../playtest/index.html', import.meta.url), 'utf8')

test('Every game and experiment opens its own rating from the lobby', () => {
  const ids = []
  for (const [row,id] of lobby.matchAll(/<tr class="game" id="([^"]+)"[^>]*>[\s\S]*?<\/tr>/g)) {
    assert.ok(row.includes('data-rate="' + id + '"'))
    assert.ok(row.includes(games[id].title))
    ids.push(id)
  }
  assert.equal(ids.length, 46)
  assert.deepEqual(ids.slice(0,8),['graph','hmm','film','strings','doll','trail','eye','singy-songy'])
  for (const [row,id] of lobby.matchAll(/<li><a href="[^"]*#([^"]+)"[\s\S]*?<\/li>/g)) {
    assert.ok(row.includes('data-rate="' + id + '"'))
    assert.ok(row.includes(games[id].title))
    ids.push(id)
  }
  assert.deepEqual(ids.sort(), Object.keys(games).sort())
  assert.equal(lobby.match(/data-rate="/g).length, ids.length)
})
