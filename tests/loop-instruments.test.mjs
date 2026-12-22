import test from 'node:test'
import assert from 'node:assert/strict'
import {extras,extraClip} from '../playtest/loop-parade/instruments.mjs'

test('all 24 extra pads render distinct, bounded samples once per context',()=>{
  const ctx={sampleRate:44100,createBuffer(channels,length,sampleRate){
    const data=new Float32Array(length)
    return {channels,sampleRate,getChannelData:()=>data}
  }}
  assert.equal(new Set(extras).size,24)
  const signatures=new Set()
  for(const [i,name] of extras.entries()){
    assert.ok(name.length<=8)
    const clip=extraClip(ctx,i+8),data=clip.getChannelData(0)
    assert.equal(extraClip(ctx,i+8),clip)
    assert.equal(clip.sampleRate,ctx.sampleRate)
    assert.equal(clip.channels,1)
    assert.ok(data[0]===0&&data.at(-1)===0)
    assert.ok(data.every(x=>Math.abs(x)<=1),name)
    assert.ok(data.some(x=>Math.abs(x)>.25),name)
    signatures.add(data.slice(42,120).join())
  }
  assert.equal(signatures.size,24)
  for(const id of [7,32,9.5])assert.throws(()=>extraClip(ctx,id),RangeError)
})
