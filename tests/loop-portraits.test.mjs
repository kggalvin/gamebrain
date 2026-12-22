import test from 'node:test'
import assert from 'node:assert/strict'
import {SingerPortrait} from '../playtest/loop-parade/portraits.mjs'

function portrait(own){
  const el={style:{setProperty(){}},classList:{toggle(){}}}
  return new SingerPortrait(el,{getContext(){}},0,own)
}
const phrase={phrase:1,levels:'0af0',offset:0,muted:false,sound:'Ooh'}

test('a local mouth follows the audio clock even while playback is suspended',()=>{
  const local=portrait(true)
  local.update(phrase,500)
  assert.equal(local.mouthLevel(1000,500),0)
  assert.equal(local.mouthLevel(2400,540),10)
  assert.equal(local.mouthLevel(3400,540),10)
  assert.equal(local.mouthLevel(3430,570),15)
  local.update({...phrase,muted:true},570)
  assert.equal(local.mouthLevel(3430,570),0)
})

test('a remote mouth joins mid-phrase, ignores stale roster offsets and closes without a stop packet',()=>{
  const remote=portrait(false)
  remote.update({...phrase,offset:42},200)
  assert.equal(remote.mouthLevel(200,5000),10)
  remote.update(phrase,230)
  assert.equal(remote.mouthLevel(230,5000),15)
  assert.equal(remote.mouthLevel(360,5000),0)
  remote.update({...phrase,phrase:2},370)
  assert.equal(remote.mouthLevel(410,5000),10)
  remote.update({...phrase,phrase:2,levels:''},415)
  assert.equal(remote.mouthLevel(415,5000),0)
})
