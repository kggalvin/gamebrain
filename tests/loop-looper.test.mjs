import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {Looper} from '../playtest/loop-parade/looper.mjs'

// Run the actual worklet in a separate scope and advance the audio clock by
// explicit sample counts, independent of wall time and browser scheduling.
const sampleRate=8000
function studio(t){
  const events=[],errors=[]
  let Processor,processor
  const port={postMessage:data=>processor.port.onmessage({data})}
  const scope={
    sampleRate,currentFrame:0,
    registerProcessor(name,constructor){Processor=constructor},
    AudioWorkletProcessor:class {
      port={postMessage:data=>port.onmessage({data:structuredClone(data)}),close(){}}
    }
  }
  const context={
    sampleRate,
    get currentTime(){return scope.currentFrame/sampleRate},
    createGain:()=>({connect(){},disconnect(){}}),
    audioWorklet:{async addModule(url){runInNewContext(readFileSync(url,'utf8'),scope)}}
  }
  globalThis.AudioWorkletNode=class {
    constructor(context,name,options){
      processor=new Processor(options)
      this.port=port
    }
    connect(){}
    disconnect(){}
  }
  const loop=new Looper(context,{onChange:s=>events.push(s.phase),onError:m=>errors.push(m)})
  t.after(()=>{loop.dispose();delete globalThis.AudioWorkletNode})
  function render(count,a=0,b=a){
    const input=[a,b].map(v=>new Float32Array(count).fill(v))
    const output=[new Float32Array(count),new Float32Array(count)]
    processor.process([input],[output])
    scope.currentFrame+=count
    return output
  }
  return {loop,render,events,errors}
}

test('free recording rejects short taps, accepts 350 ms and never monitors live input',async t=>{
  const {loop,render,events,errors}=studio(t)
  assert.ok(await loop.ready)
  assert.deepEqual(loop.state,{phase:'empty',layers:[],position:0,duration:0})
  await loop.record()
  render(2799)
  await loop.record()
  assert.equal(loop.state.phase,'empty')
  assert.match(errors[0],/0.35/)
  await loop.record()
  const [silence]=render(2800,.125,.25)
  assert.ok(silence.every(v=>v===0))
  assert.equal(loop.state.position,.35)
  await loop.record()
  const [left,right]=render(2800*3+80,.75)
  assert.equal(left[40],.125)
  assert.equal(right[40],.25)
  assert.equal(loop.state.duration,.35)
  assert.ok(Math.abs(loop.state.position-.01)<1e-9)
  assert.deepEqual(events,['recording','empty','recording','playing'])
})

test('the 16 second limit switches immediately from capture to playback inside a block',async t=>{
  const {loop,render}=studio(t)
  await loop.record()
  render(16*sampleRate-10,.25)
  const [out]=render(128,.5)
  assert.equal(out[9],0)
  assert.equal(out[25],.25)
  assert.equal(loop.state.duration,16)
  assert.equal(loop.state.phase,'playing')
  assert.ok(Math.abs(loop.state.position*sampleRate-118)<1e-6)
})

test('overdub records exactly one pass from the next downbeat, retaining stereo and sync',async t=>{
  const {loop,render,events}=studio(t)
  await loop.record()
  render(3001,.125,.25)
  await loop.record()
  render(2990)
  await loop.record()
  assert.equal(loop.state.phase,'queued')
  // The first eleven samples precede the downbeat. The rest start the new layer.
  render(128,.5,.25)
  assert.equal(loop.state.phase,'overdub')
  const [left,right]=render(3001-117+160,.125,.125)
  assert.equal(left[0],.125)
  assert.equal(right[0],.25)
  assert.equal(left.at(-160+116),.625)
  assert.equal(left.at(-160+117),.25)
  assert.equal(right.at(-160+116),.5)
  assert.equal(right.at(-160+117),.375)
  assert.equal(loop.state.duration,3001/sampleRate)
  assert.deepEqual(events,['recording','playing','queued','overdub','playing'])
  await loop.mute(0)
  assert.deepEqual(loop.state.layers,[{muted:true},{muted:false}])
  assert.equal(render(64)[0][0],.125)
  await loop.undo()
  assert.equal(render(64)[0][0],0)
  await loop.mute(0)
  assert.equal(render(64)[0][0],.125)
  await loop.undo()
  assert.equal(loop.state.phase,'empty')
})

test('cancel and pause discard an unfinished pass without losing the first loop',async t=>{
  const {loop,render}=studio(t)
  await loop.record()
  render(4000,.25)
  await loop.record()
  await loop.record()
  await loop.record()
  assert.equal(loop.state.phase,'playing')
  await loop.record()
  render(4600,.5)
  assert.equal(loop.state.phase,'overdub')
  await loop.toggle()
  const held=loop.state
  assert.equal(held.phase,'paused')
  assert.equal(render(2000,.5)[0][0],0)
  assert.deepEqual(loop.state,held)
  await loop.toggle()
  assert.equal(render(4000)[0][0],.25)
  assert.equal(loop.state.layers.length,1)
  await loop.clear()
  assert.deepEqual(loop.state,{phase:'empty',layers:[],duration:0,position:0})
})

test('disposal during module loading prevents a pending take from starting',async t=>{
  const {loop,events,errors}=studio(t)
  const pending=loop.record()
  loop.dispose()
  await pending
  assert.equal(await loop.ready,false)
  assert.deepEqual(events,[])
  assert.deepEqual(errors,[])
})
