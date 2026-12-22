import test from 'node:test'
import assert from 'node:assert/strict'
import {Machine,tracks,patterns,extras,extraClip} from '../playtest/loop-parade/machine.mjs'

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

// Deliberately separate scheduler wakeups from the audio clock.
function studio(t,canCancel=true){
  const clock={currentTime:0},hits=[],updates=[],timers=new Set()
  t.mock.method(globalThis,'setInterval',fn=>{timers.add(fn);return fn})
  t.mock.method(globalThis,'clearInterval',fn=>timers.delete(fn))
  const machine=new Machine(clock,{
    play(pad,at,level){
      const hit={pad,at,level}
      hits.push(hit)
      if(canCancel)return ()=>{hit.cancelled=true}
    },
    onChange(){updates.push(machine.state)}
  })
  t.after(()=>machine.dispose())
  function tick(time){
    clock.currentTime=time
    for(const fn of timers)fn()
  }
  function regularKick(){
    machine.pattern('Clear')
    for(let s=0;s<16;s++)machine.toggle(0,s)
    machine.setTempo(120)
  }
  return {machine,tick,hits,updates,timers,regularKick}
}

const close=(value,expected)=>assert.ok(Math.abs(value-expected)<1e-8,value+' vs '+expected)

test('six editable drum tracks start with a preset and offer clear and random patterns',t=>{
  const {machine}=studio(t)
  assert.deepEqual(tracks,[4,8,9,10,5,11])
  const original=machine.state
  assert.equal(original.step,-1)
  assert.equal(original.playing,false)
  assert.equal(original.bpm,112)
  assert.ok(original.grid.every(row=>row.length===16&&row.includes(true)))
  assert.ok(patterns.includes('Random')&&patterns.includes('Clear'))
  for(const name of patterns){
    assert.ok(name.length<=12)
    machine.pattern(name)
    assert.equal(machine.state.grid.flat().some(Boolean),name!=='Clear')
  }
  machine.pattern('Pocket')
  machine.toggle(0,0)
  assert.notEqual(machine.state.grid[0][0],original.grid[0][0])
  machine.mute(2)
  assert.deepEqual(machine.state.muted,[false,false,true,false,false,false])
  machine.setTempo(1)
  machine.setSwing(2)
  assert.equal(machine.state.bpm,40)
  assert.equal(machine.state.swing,.6)
  const saved=machine.state
  machine.toggle(0,16)
  machine.toggle(-1,0)
  machine.mute(9)
  machine.setTempo(NaN)
  machine.pattern('missing')
  assert.deepEqual(machine.state,saved)
})

test('swing delays odd sixteenths while the bar stays exactly four beats long',t=>{
  const {machine,tick,hits,regularKick,updates,timers}=studio(t)
  regularKick()
  machine.setSwing(.4)
  machine.start()
  machine.start()
  assert.equal(timers.size,1)
  const count=updates.length,first=hits[0].at
  for(let i=0;i<=100;i++)tick(i*.02)
  assert.equal(hits.length,17)
  for(const [i,hit] of hits.entries()){
    assert.equal(hit.pad,4)
    assert.ok(hit.level>=.1&&hit.level<=1)
    close(hit.at,first+(i+i%2*.4)*.125)
  }
  assert.equal(machine.state.step,15)
  tick(first+2)
  assert.equal(machine.state.step,0)
  assert.equal(updates.length,count)
})

test('a tempo change halfway through a step preserves its fraction and replaces queued hits',t=>{
  const {machine,regularKick,hits,tick}=studio(t)
  regularKick()
  machine.start()
  const first=hits[0].at
  tick(first+.0625)
  close(hits[1].at,first+.125)
  machine.setTempo(60)
  assert.ok(hits[1].cancelled)
  assert.equal(machine.state.step,0)
  tick(first+.14)
  close(hits[2].at,first+.0625+.125)
  tick(hits[2].at)
  assert.equal(machine.state.step,1)
  machine.setTempo(240)
  close(hits[3].at,hits[2].at+.0625)
  tick(hits[3].at)
  assert.equal(machine.state.step,2)
})

test('mute, cell edits, stop and disposal cancel queued notes and release the timer',t=>{
  const {machine,regularKick,hits,tick,timers}=studio(t)
  regularKick()
  machine.start()
  tick(hits[0].at+.06)
  machine.mute(0)
  assert.ok(hits[1].cancelled)
  assert.ok(!hits[0].cancelled)
  machine.mute(0)
  machine.toggle(0,1)
  assert.ok(hits[2].cancelled)
  machine.stop()
  assert.ok(hits.every(hit=>hit.cancelled))
  assert.equal(machine.state.step,-1)
  machine.start()
  machine.dispose()
  machine.start()
  assert.equal(timers.size,0)
  assert.ok(hits.every(hit=>hit.cancelled))
})

test('an uncancellable player never doubles a committed hit or catches up with a burst',t=>{
  const {machine,regularKick,hits,tick}=studio(t,false)
  regularKick()
  machine.start()
  tick(hits[0].at+.06)
  machine.setTempo(90)
  machine.toggle(0,2)
  assert.equal(hits.length,2)
  tick(800)
  assert.ok(hits.length<=3)
  assert.ok(hits.slice(2).every(hit=>hit.at>=800))
})
