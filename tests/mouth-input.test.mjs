import test from 'node:test'
import assert from 'node:assert/strict'
import {MouthInput} from '../playtest/mouth-input.mjs'

function stub(t,object,key,value){
  const previous=Object.getOwnPropertyDescriptor(object,key)
  Object.defineProperty(object,key,{configurable:true,value})
  t.after(()=>{if(previous)Object.defineProperty(object,key,previous);else delete object[key]})
}
function camera(){
  const track={readyState:'live',getSettings:()=>({deviceId:'chosen'}),stop(){this.readyState='ended'}}
  const stream={getTracks:()=>[track],getVideoTracks:()=>[track]}
  return {track,stream}
}
function fixture(t){
  const videos=[],errors=[],draws=[],transforms=[],requests=[]
  const {track,stream}=camera()
  const ctx={
    drawImage:(video,...args)=>draws.push(args),setTransform:(...args)=>transforms.push(args),
    clearRect(){},getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})
  }
  const cfg={getMedia:async()=>stream,play:async()=>{}}
  stub(t,globalThis,'localStorage',{getItem:key=>key.includes('video')?'chosen':''})
  stub(t,globalThis,'navigator',{mediaDevices:{getUserMedia(opts){requests.push(opts);return cfg.getMedia()}}})
  stub(t,globalThis,'document',{createElement(kind){
    if(kind==='canvas')return {getContext:()=>ctx}
    const video={
      videoWidth:500,videoHeight:300,readyState:3,
      requestVideoFrameCallback(fn){this.frame=fn;return 0},cancelVideoFrameCallback(){this.frame=null},
      pause(){this.paused=true},play(){this.paused=false;return cfg.play()}
    }
    videos.push(video)
    return video
  }})
  const input=new MouthInput({error:e=>errors.push(e)})
  t.after(()=>input.stop())
  return {input,errors,videos,requests,draws,transforms,cfg,track,stream}
}

test('camera uses the chosen input, center crops and mirrors fresh video frames only',async t=>{
  const {input,requests,videos,transforms,draws,errors,track}=fixture(t)
  assert.equal(input.read(),null)
  assert.equal(await input.start(),true)
  assert.equal(requests[0].video.deviceId.exact,'chosen')
  assert.equal(requests[0].audio,undefined)
  const pixels=input.read()
  assert.ok(pixels instanceof Uint8ClampedArray)
  assert.equal(pixels.length,160*160*4)
  assert.deepEqual(draws[0],[100,0,300,300,0,0,160,160])
  assert.deepEqual(transforms[0],[-1,0,0,1,160,0])
  assert.equal(input.read(),null)
  videos[0].frame(100,{presentedFrames:2})
  assert.ok(input.read())
  track.onended()
  assert.match(errors[0],/disconnected/)
  assert.equal(input.read(),null)
  assert.equal(videos[0].frame,null)
})

test('forced reads can redraw the same camera frame and stop releases the stream',async t=>{
  const {input,videos,draws,track}=fixture(t)
  assert.equal(await input.start(),true)
  const [video]=videos
  assert.ok(video.muted&&video.playsInline)
  video.videoWidth=250
  input.read()
  assert.deepEqual(draws[0],[0,25,250,250,0,0,160,160])
  assert.equal(input.read(),null)
  assert.ok(input.read(true))
  input.stop()
  input.stop()
  assert.equal(track.readyState,'ended')
  assert.equal(track.onended,null)
  assert.equal(video.srcObject,null)
  assert.ok(video.paused)
  assert.equal(input.read(true),null)
})

test('a superseded camera start settles immediately and releases only the late grant',async t=>{
  const {input,cfg,stream,track,errors}=fixture(t)
  const late=camera()
  let grant
  cfg.getMedia=()=>new Promise(resolve=>grant=resolve)
  const pending=input.start()
  cfg.getMedia=async()=>stream
  assert.equal(await input.start(),true)
  assert.equal(await pending,false)
  grant(late.stream)
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(late.track.readyState,'ended')
  assert.equal(track.readyState,'live')
  assert.ok(input.read())
  assert.deepEqual(errors,[])
})

test('stopping during camera startup releases the stream and ignores stale playback errors',async t=>{
  const {input,cfg,track,errors}=fixture(t)
  let reject
  cfg.play=()=>new Promise((resolve,fail)=>reject=fail)
  const pending=input.start()
  await new Promise(resolve=>setImmediate(resolve))
  input.stop()
  assert.equal(await pending,false)
  assert.equal(track.readyState,'ended')
  reject(Error())
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(errors,[])
})

test('capture and playback failures leave the input idle with safe recovery text',async t=>{
  const {input,cfg,stream,track,errors}=fixture(t)
  cfg.getMedia=async()=>{throw Object.assign(Error('private'),{name:'NotFoundError'})}
  assert.equal(await input.start(),false)
  assert.match(errors[0],/Game Deck → Devices/)
  cfg.getMedia=async()=>stream
  cfg.play=async()=>{throw Error('private')}
  assert.equal(await input.start(),false)
  assert.match(errors[1],/Camera unavailable/)
  assert.doesNotMatch(errors.join(' '),/private/)
  assert.equal(track.readyState,'ended')
  assert.equal(input.read(),null)
})
