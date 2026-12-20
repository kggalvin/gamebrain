import {test} from 'node:test'
import assert from 'node:assert/strict'
import {AntVoices,proximity} from './earshot.mjs'
import {Mesh} from './mesh.js'

const still=x=>({x,v:0})
test('Sound follows the shorter tunnel distance, including across the lap seam',()=>{
 const p=still(.98)
 assert.equal(proximity(p,still(.01)),1)
 assert.equal(proximity(p,still(4.01)),1)
 assert.equal(proximity(p,still(.12)),0)
 assert.equal(proximity(p,undefined),0)
 const fade=Array.from({length:15},(_,i)=>proximity(p,still(.98+i/100)))
 assert.ok(fade.every((v,i)=>!i||fade[i-1]>=v))
 assert.ok(fade.filter(v=>v>0&&v<1).length>=6)
 assert.equal(proximity(p,still(1.05)),proximity(still(1.05),p))
})
test('A passing voice fades both ways and matching pace sustains conversation',()=>{
 const a={x:0,v:1/22000},b={x:.2,v:-1/22000}
 const levels=[0,1300,2200,3100,4400].map(ms=>proximity(a,b,ms))
 assert.equal(levels[0],0)
 assert.ok(levels[1]>0&&levels[1]<1)
 assert.equal(levels[2],1)
 assert.ok(Math.abs(levels[1]-levels[3])<1e-8)
 assert.equal(levels[4],0)
 assert.equal(proximity(a,{x:.02,v:a.v},27000),1)
})

function context(){
 const ramps=[]
 return {ramps,state:'running',currentTime:0,
   createMediaStreamSource:()=>({connect(){},disconnect(){}}),
   createGain(){
     const ramp=[];ramps.push(ramp)
     return {gain:{cancelAndHoldAtTime(){ramp.length=0},linearRampToValueAtTime(v,t){ramp.push([v,t])}},connect(){},disconnect(){}}
   },
   createMediaStreamDestination(){
     const track={stop(){this.stopped=true}}
     return {stream:{getAudioTracks:()=>[track]}}
   }}
}
const room=()=>({
 me:'a',players:['a','b','c','robot'].map(id=>({id,bot:id==='robot',online:true})),
 show:{trail:[still(0),still(.01),still(.3),still(.02)]}
})
test('Each human gets a separate, stable track. Missing, stale and unavailable routes fall silent',t=>{
 const ctx=context(),mix=new AntVoices(),mic={}
 const old=globalThis.MediaStream
 globalThis.MediaStream=class {}
 t.after(()=>{if(old)globalThis.MediaStream=old;else delete globalThis.MediaStream})
 const lobby=room()
 lobby.show=null
 assert.equal(mix.update(lobby,ctx,mic,0).size,0)
 const outputs=mix.update(room(),ctx,mic,10)
 assert.deepEqual([...outputs.keys()],['b','c'])
 assert.notEqual(outputs.get('b'),outputs.get('c'))
 assert.notEqual(outputs.get('b'),mic)
 assert.equal(ctx.ramps[0][0][0],1)
 assert.equal(ctx.ramps[0].at(-1)[0],0)
 assert.ok(ctx.ramps[1].every(([v])=>v===0))
 assert.equal(mix.level('b',3000),0)
 const next=room()
 next.show.trail[1]=still(.35)
 assert.equal(mix.update(next,ctx,mic,4000),outputs)
 assert.equal(ctx.ramps[0][0][0],0)
 next.players[1].online=false
 assert.equal(mix.update({...next},ctx,mic,4100).size,1)
 assert.ok(outputs.get('b').stopped)
 assert.equal(mix.update(next,ctx,null,4150).size,0)
 assert.ok(outputs.get('c').stopped)
 ctx.state='suspended'
 assert.equal(mix.update(room(),ctx,mic,4300).size,0)
 assert.ok(mix.unavailable)
})
test('A routed connection never defaults to a raw mic, and only the mic changes when leaving',async()=>{
 const mesh=Object.create(Mesh.prototype)
 const mic={},video={},near={},sent=[]
 mesh.tracks={audio:mic,video};mesh.peers=new Map()
 mesh._send=(_,kind,data)=>sent.push(data)
 function slot(kind){
   return {sender:{track:null,async replaceTrack(track){this.track=track}},receiver:{track:{kind}}}
 }
 const audioSlot=slot('audio'),videoSlot=slot('video')
 const peer={id:'b',sentRevision:0,pc:{getTransceivers:()=>[audioSlot,videoSlot]}}
 for(const [map,expected] of [[new Map(),null],[new Map([['b',near]]),near],[null,mic]]){
   mesh.setAudioOutputs(map)
   await mesh._publish(peer)
   assert.equal(audioSlot.sender.track,expected)
   assert.equal(sent.at(-1).mic,!!expected)
   assert.equal(videoSlot.sender.track,video)
 }
})
