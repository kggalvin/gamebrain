import test from 'node:test'
import assert from 'node:assert/strict'
import {MouthInput} from '../playtest/mouth-input.mjs'

function stub(t,object,key,value){
  const previous=Object.getOwnPropertyDescriptor(object,key)
  Object.defineProperty(object,key,{configurable:true,value})
  t.after(()=>{if(previous)Object.defineProperty(object,key,previous);else delete object[key]})
}
function fixture(t){
  const videos=[],errors=[],revoked=[],draws=[],transforms=[],requests=[]
  const track={readyState:'live',getSettings:()=>({deviceId:'chosen'}),stop(){this.readyState='ended'}}
  const stream={getTracks:()=>[track],getVideoTracks:()=>[track]}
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
      pause(){this.paused=true},play(){this.paused=false;return cfg.play()},removeAttribute(){},load(){}
    }
    videos.push(video)
    return video
  }})
  stub(t,URL,'createObjectURL',file=>'blob:'+file.name)
  stub(t,URL,'revokeObjectURL',url=>revoked.push(url))
  const input=new MouthInput({error:e=>errors.push(e)})
  t.after(()=>input.stop())
  const file=new File(['synthetic'],'test.webm',{type:'video/webm'})
  return {input,errors,videos,revoked,requests,draws,transforms,file,cfg,track,stream}
}

test('camera uses the chosen input, center crops and mirrors fresh video frames only',async t=>{
  const {input,requests,videos,transforms,draws,errors,track}=fixture(t)
  assert.equal(input.read(),null)
  assert.equal(await input.start('camera'),true)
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

test('local file plays muted and loops with transport, no capture and no mirroring',async t=>{
  const {input,requests,file,videos,transforms,draws,revoked}=fixture(t)
  assert.equal(await input.start(file),true)
  const [video]=videos
  assert.ok(video.loop&&video.muted&&video.playsInline)
  video.videoWidth=250
  input.read()
  assert.deepEqual(draws[0],[0,25,250,250,0,0,160,160])
  assert.deepEqual(transforms[0],[1,0,0,1,0,0])
  input.pause()
  assert.ok(video.paused)
  assert.equal(input.read(),null)
  assert.ok(input.read(true))
  await input.resume()
  assert.equal(video.paused,false)
  input.stop()
  input.stop()
  assert.deepEqual(requests,[])
  assert.deepEqual(revoked,['blob:test.webm'])
})

test('a superseded camera start settles immediately and releases a late grant without replacing the file',async t=>{
  const {input,cfg,track,stream,file,errors}=fixture(t)
  let grant
  cfg.getMedia=()=>new Promise(resolve=>grant=resolve)
  const pending=input.start('camera')
  assert.equal(await input.start(file),true)
  assert.equal(await pending,false)
  grant(stream)
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(track.readyState,'ended')
  assert.ok(input.read())
  assert.deepEqual(errors,[])
})

test('stopping pending file playback revokes its URL and ignores stale load errors',async t=>{
  const {input,cfg,file,errors,revoked}=fixture(t)
  let reject
  cfg.play=()=>new Promise((resolve,fail)=>reject=fail)
  const pending=input.start(file)
  input.stop()
  assert.equal(await pending,false)
  reject(Error())
  await new Promise(resolve=>setImmediate(resolve))
  assert.deepEqual(revoked,['blob:test.webm'])
  assert.deepEqual(errors,[])
})

test('capture and decoding failures leave the input idle with safe recovery text',async t=>{
  const {input,cfg,file,errors,revoked}=fixture(t)
  cfg.getMedia=async()=>{throw Object.assign(Error('private'),{name:'NotFoundError'})}
  assert.equal(await input.start('camera'),false)
  assert.match(errors[0],/Game Deck → Devices/)
  cfg.play=async()=>{throw Error('private')}
  assert.equal(await input.start(file),false)
  assert.match(errors[1],/different/)
  assert.doesNotMatch(errors.join(' '),/private/)
  assert.deepEqual(revoked,['blob:test.webm'])
  assert.equal(input.read(),null)
})
