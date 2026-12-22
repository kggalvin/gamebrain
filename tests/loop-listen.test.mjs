import test from 'node:test'
import assert from 'node:assert/strict'
import {Listener} from '../playtest/loop-parade/listen.mjs'

const quiet={sounding:false,hz:0}
function microphone(rate=48000){
  const listener=new Listener(rate)
  const frame=new Float32Array(2048)
  let tick=0,seed=106
  function feed(hz,volume=.1,noise=0){
    const now=tick++/30
    for(let i=0;i<frame.length;i++){
      const x=2*Math.PI*hz*(now+i/rate)
      seed=(Math.imul(seed,1664525)+1013904223)>>>0
      // A vowel-like stack with the second harmonic louder than the first.
      const sound=.65*Math.sin(x)+Math.sin(2*x)+.42*Math.sin(3*x)
      frame[i]=.024+volume*sound+noise*(seed/2147483648-1)
    }
    return listener.update(frame,now)
  }
  return {listener,feed}
}

test('short windows track a sung fundamental across common input rates',()=>{
  for(const rate of [44100,48000,96000]){
    const {feed}=microphone(rate)
    for(const hz of [73.42,110,196,329.63,440,783.99,1046.5]){
      feed(hz)
      feed(hz)
      const result=feed(hz)
      assert.ok(result.sounding)
      assert.ok(Math.abs(result.hz-hz)<hz*.02,rate+' Hz input, expected '+hz+', got '+result.hz)
    }
  }
})

test('silence, DC offsets, hum, clicks and one brief pitched tap stay quiet',()=>{
  const {listener,feed}=microphone()
  for(let i=0;i<12;i++)assert.deepEqual(feed(0),quiet)
  assert.deepEqual(feed(440),quiet)
  assert.deepEqual(feed(0),quiet)
  const click=new Float32Array(2048)
  click[1000]=.95
  const original=click.slice()
  for(let i=0;i<5;i++)assert.deepEqual(listener.update(click,.5+i/30),quiet)
  assert.deepEqual(click,original)
  listener.reset()
  const hum=Float32Array.from(click,(_,i)=>.04*Math.sin(2*Math.PI*60*i/48000))
  for(let i=0;i<10;i++)assert.deepEqual(listener.update(hum,i/30),quiet)
})

test('the gate adapts to room noise and separates unpitched bursts from singing',()=>{
  const {feed}=microphone()
  for(let i=0;i<40;i++)assert.deepEqual(feed(0,0,.025),quiet)
  for(let i=0;i<4;i++)feed(220,.048,.025)
  const sung=feed(220,.048,.025)
  assert.ok(sung.sounding&&Math.abs(sung.hz-220)<5)
  for(let i=0;i<5;i++)feed(0,0,.025)
  assert.deepEqual(feed(0,0,.025),quiet)
  for(let i=0;i<2;i++)feed(0,0,.24)
  assert.deepEqual(feed(0,0,.24),{sounding:true,hz:0})
  for(let i=0;i<25;i++)feed(0,0,.24)
  assert.deepEqual(feed(0,0,.24),quiet)
})

test('note jumps and silence clear stale pitch immediately, with a short activity release',()=>{
  const {feed}=microphone()
  for(let i=0;i<4;i++)feed(196)
  assert.ok(Math.abs(feed(392).hz-392)<3)
  assert.deepEqual(feed(0),{sounding:true,hz:0})
  feed(0)
  assert.deepEqual(feed(0),quiet)
})

test('reset and interrupted or rewound audio clocks require a fresh onset',()=>{
  const listener=new Listener(48000)
  const frame=Float32Array.from({length:2048},(_,i)=>.2*Math.sin(2*Math.PI*330*i/48000))
  for(const start of [0,5,1]){
    assert.deepEqual(listener.update(frame,start),quiet)
    assert.ok(listener.update(frame,start+.07).sounding)
  }
  listener.reset()
  assert.deepEqual(listener.update(frame,1.1),quiet)
})
