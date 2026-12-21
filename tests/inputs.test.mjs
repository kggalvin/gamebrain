import test from 'node:test'
import assert from 'node:assert/strict'
import {getInput,setInput,captureInput} from '../graphogram/inputs.js'
import {Lines} from '../graphogram/lines.js'
import {Mesh as ShapeMesh} from '../graphogram/shape-tag/mesh.js'
import {Mesh} from '../sherlock-hums/mesh.js'

function install(t,object,prop,value) {
  const old=Object.getOwnPropertyDescriptor(object,prop)
  Object.defineProperty(object,prop,{value,configurable:true})
  t.after(()=>{if(old)Object.defineProperty(object,prop,old);else delete object[prop]})
}

function storage(t) {
  const map=new Map()
  install(t,globalThis,'localStorage',{
    getItem:k=>map.get(k)??null,
    setItem:(k,v)=>map.set(k,v),
    removeItem:k=>map.delete(k)
  })
  return map
}

test('input preferences are independent per kind and removable',t=>{
  const map=storage(t)
  assert.equal(getInput('audio'),'')
  assert.equal(setInput('output','speaker'),false)
  assert.equal(setInput('video',undefined),false)
  assert.equal(setInput('audio','desk-mic'),true)
  assert.equal(setInput('video','studio-camera'),true)
  assert.equal(getInput('audio'),'desk-mic')
  assert.equal(setInput('audio',''),true)
  assert.equal(getInput('audio'),'')
  assert.equal(getInput('video'),'studio-camera')
  assert.deepEqual([...map.values()],['studio-camera'])
})

test('unavailable site storage leaves browser defaults usable and reports a failed save',t=>{
  const blocked=()=>{throw Error('Storage disabled')}
  install(t,globalThis,'localStorage',{getItem:blocked,setItem:blocked,removeItem:blocked})
  assert.equal(getInput('video'),'')
  assert.equal(setInput('audio','desk-mic'),false)
  assert.equal(setInput('video',''),false)
})

function room(t,Transport) {
  storage(t)
  const calls=[],tracks=[]
  class Stream {
    constructor(list=[]){this.list=list}
    getTracks(){return this.list.slice()}
    addTrack(x){this.list.push(x)}
    removeTrack(x){this.list=this.list.filter(t=>t!==x)}
  }
  const media={
    getSupportedConstraints:()=>({deviceId:true}),
    async getUserMedia(options){
      calls.push(options)
      if(this.failure)throw Object.assign(Error('private-device-id'),{name:this.failure})
      const kind=Object.keys(options)[0]
      const deviceId=this.actual??options[kind].deviceId?.exact??'automatic'
      const track={kind,readyState:'live',stop(){this.readyState='ended'},addEventListener(){},getSettings:()=>({deviceId})}
      tracks.push(track)
      return new Stream([track])
    }
  }
  class Canvas {captureStream(){}}
  install(t,globalThis,'window',{MediaStream:Stream,HTMLCanvasElement:Canvas})
  install(t,globalThis,'MediaStream',Stream)
  install(t,navigator,'mediaDevices',media)
  const engine=new Transport({selfId:'local'})
  t.after(()=>engine.close())
  return {engine,media,calls,tracks}
}

test('an input preview uses its own selection without changing stored preferences',async t=>{
  const {calls}=room(t,Lines)
  setInput('video','saved')
  await captureInput('video',true,'preview')
  await captureInput('video',true,'')
  assert.deepEqual(calls,[{video:{deviceId:{exact:'preview'}}},{video:true}])
  assert.equal(getInput('video'),'saved')
})

for(const [name,Transport] of [['Graphogram',Lines],['Shape Tag',ShapeMesh],['Shared mesh',Mesh]]){
  test(name+' applies the latest microphone selection only on a new capture',async t=>{
    const {engine,media,calls,tracks}=room(t,Transport)
    const defaultAudio={echoCancellation:true,noiseSuppression:true}
    assert.deepEqual(calls,[])
    await engine.toggleMic()
    assert.deepEqual(calls,[{audio:defaultAudio}])
    setInput('audio','usb-mic')
    setInput('video','webcam')
    assert.equal(tracks[0].readyState,'live')
    await engine.toggleMic()
    assert.equal(tracks[0].readyState,'ended')
    await engine.toggleMic()
    assert.deepEqual(calls[1],{audio:{...defaultAudio,deviceId:{exact:'usb-mic'}}})
    assert.equal(engine.tracks.audio,tracks[1])
    // Camera selection failure must leave the active microphone alone.
    media.failure='OverconstrainedError'
    await engine.toggleCam()
    assert.equal(calls.length,3)
    assert.equal(calls[2].video.deviceId.exact,'webcam')
    assert.equal(calls[2].video.width.ideal,Transport===Lines?352:480)
    assert.equal(engine.tracks.audio,tracks[1])
    assert.equal(engine.tracks.video,null)
    assert.match(engine.error,/Select a different input in Game Deck → Devices\./)
    assert.doesNotMatch(engine.error,/webcam|private-device-id/)
  })

  test(name+' never substitutes another device after a rejection or mismatched capture',async t=>{
    const {engine,media,calls,tracks}=room(t,Transport)
    setInput('audio','desk')
    media.failure='NotFoundError'
    await engine.toggleMic()
    assert.match(engine.error,/Game Deck → Devices/)
    assert.equal(calls.length,1)
    media.failure='NotAllowedError'
    await engine.toggleMic()
    assert.match(engine.error,/blocked/)
    delete media.failure
    media.actual='another microphone'
    await engine.toggleMic()
    assert.equal(tracks[0].readyState,'ended')
    assert.equal(engine.tracks.audio,null)
    assert.match(engine.error,/Game Deck → Devices/)
    media.getSupportedConstraints=()=>({})
    await engine.toggleMic()
    assert.equal(calls.length,3)
    assert.equal(getInput('audio'),'desk')
    setInput('audio','')
    await engine.toggleMic()
    assert.equal(calls[3].audio.deviceId,undefined)
    assert.equal(engine.tracks.audio,tracks[1])
  })
}
