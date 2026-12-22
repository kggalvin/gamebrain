import test from 'node:test'
import assert from 'node:assert/strict'
import {newParade,advance,reSeat,validParade} from '../playtest/loop-parade/parade.mjs'

const play=(game,...pads)=>pads.reduce((g,pad)=>advance(g,g.turn,pad),game)

test('a player repeats then adds one sound before passing the turn',()=>{
  const ids=['a','b']
  const start=newParade(ids,3)
  ids.reverse()
  assert.deepEqual(start,{phase:'repeat',sequence:[3],progress:0,lives:3,turn:'a',ids:['a','b'],revision:0})
  const add=advance(start,'a',3)
  assert.equal(add.phase,'add')
  assert.equal(add.turn,'a')
  assert.equal(add.progress,1)
  const handoff=advance(add,'a',3)
  assert.deepEqual(handoff,{...start,sequence:[3,3],turn:'b',revision:2})
  assert.deepEqual(start.sequence,[3])
  assert.deepEqual(play(handoff,3,3,7),{...start,sequence:[3,3,7],revision:5})
})

test('solo wins by repeating eight pads without adding a ninth',()=>{
  let game=newParade(['solo'],0)
  for(let length=1;length<=8;length++){
    assert.equal(game.sequence.length,length)
    game=play(game,...game.sequence)
    assert.ok(validParade(game))
    if(length<8){
      assert.equal(game.phase,'add')
      game=play(game,length)
    }
  }
  assert.equal(game.phase,'won')
  assert.equal(game.progress,8)
  assert.equal(advance(game,'solo',0),game)
})

test('a miss costs one shared life and the same player starts the phrase again',()=>{
  const round=play(newParade(['a','b'],0),0,1)
  const miss=play(round,0,7)
  assert.deepEqual(miss,{...round,lives:2,revision:4})
  const retry=play(miss,0,1,2)
  assert.equal(retry.turn,'a')
  assert.equal(retry.lives,2)
  const lost=play(retry,7,7)
  assert.equal(lost.phase,'lost')
  assert.equal(lost.lives,0)
  assert.ok(validParade(lost))
  assert.equal(advance(lost,'a',0),lost)
  assert.equal(reSeat(lost,['b']).phase,'lost')
})

test('joins preserve progress and a dropped turn goes to the next remaining player',()=>{
  const round=play(newParade(['a','b','c','d'],4),4,5,4)
  const joined=reSeat(round,['a','b','c','d','e'])
  assert.equal(joined.progress,1)
  assert.equal(joined.turn,'b')
  assert.equal(reSeat(joined,[...joined.ids]),joined)
  const add=play(joined,5)
  assert.equal(add.phase,'add')
  const changed=reSeat(add,['a','d','e'])
  assert.deepEqual(changed,{...add,phase:'repeat',progress:0,turn:'d',ids:['a','d','e'],revision:add.revision+1})
  assert.equal(reSeat(changed,['a','e']).turn,'e')
  assert.equal(reSeat(changed,['a']).turn,'a')
  assert.equal(reSeat(changed,['new']).turn,'new')
})

test('illegal moves and invalid roster updates are no-ops',()=>{
  const game=newParade(['a','b'],1)
  for(const pad of [-1,8,.5,'1',null,NaN])assert.equal(advance(game,'a',pad),game)
  assert.equal(advance(game,'b',1),game)
  for(const ids of [[],['a','a'],[''],null]){
    assert.equal(newParade(ids,0),null)
    assert.equal(reSeat(game,ids),game)
  }
  assert.equal(newParade(['solo'],8),null)
})

test('guest validation rejects broken rosters, invalid pads and impossible phases',()=>{
  const game=newParade(['loop-parade-v1-ABCDEF','lp-player-ABCDEFGHIJKLMNOP'],2)
  assert.ok(validParade(JSON.parse(JSON.stringify(game))))
  for(const data of [null,[],{},'repeat'])assert.equal(validParade(data),false)
  for(const patch of [
    {ids:['a','b','c','d','e','f','g'],turn:'a'},{turn:'missing'},{revision:-1},{revision:1.5},
    {sequence:[]},{sequence:[8]},{sequence:Array(2)},{sequence:Array(9).fill(0)},
    {progress:-1},{progress:1},{phase:'add'},{phase:'won',progress:1},{phase:'lost'},
    {lives:0},{lives:4},{phase:'add',sequence:Array(8).fill(0),progress:8}
  ])assert.equal(validParade({...game,...patch}),false)
})
