import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {OvertureAudio} from './overture-audio.js'
import {beats} from './overture.mjs'

function stage(skin=0){
  const audio=new OvertureAudio()
  const s={intro:{skin,start:10000,scare:null},now:9350}
  const clips=[],parts=[],fades=[],bells=[]
  const param={setValueAtTime(){},exponentialRampToValueAtTime(){},linearRampToValueAtTime(){}}
  const choir={
    enabled:true,
    ctx:{
      state:'running',
      createBufferSource:()=>({
        playbackRate:{},connect(){},
        start(at,skip){clips.push([this.buffer.name,at,skip])}
      }),
      createOscillator:()=>({frequency:param,connect:g=>g}),
      createGain:()=>({gain:param,connect(){}})
    },
    _group:()=>({t:0,sources:[],play:(_,start)=>bells.push(start)}),
    _voice:(group,piece,part,amount,skip)=>parts.push({at:group.t,skip,piece}),
    _fade:key=>fades.push(key)
  }
  // Test scheduling without HTTP. In the browser these buffers decode in the lobby.
  audio.choir=choir
  for(const name of ['welcome','select','reveal','vote','glass','vault','fall']){
    audio.clips.set(name,{name,duration:name==='select'?5.28:2})
  }
  const update=(enabled=true)=>audio.update(s,choir,enabled)
  return {s,choir,update,audio,clips,parts,fades,bells}
}

test('Opening uses the host clock, waits for the object lock and schedules a single cue per beat',()=>{
  const {s,update,clips,parts,bells}=stage()
  update()
  update()
  assert.deepEqual(clips,[['welcome',.65,0],['select',(650+beats.request)/1000,0]])
  assert.equal(parts.length,6)
  assert.equal(parts[0].at,(650+beats.melody)/1000)
  assert.equal(bells.length,0)
  s.now=61000
  update()
  assert.equal(parts.length,6)
  s.intro.scare=61420
  update()
  update()
  assert.equal(parts.length,12)
  assert.equal(parts[6].at,.42)
  assert.deepEqual(clips[2],['fall',(420+beats.cry)/1000,0])
  assert.equal(bells.length,6)
  assert.equal(bells[0],(420+beats.reveal)/1000)
})

test('Voice mute leaves the choir available. Pausing, show mute and leaving cancel active cues',()=>{
  const {s,choir,update,audio,clips,parts,fades}=stage()
  update(false)
  assert.equal(clips.length,0)
  assert.equal(parts.length,6)
  s.now=13000
  s.paused=true
  update()
  assert.deepEqual(fades,['overture-melody'])
  s.paused=false
  update()
  assert.equal(parts[6].skip,.6)
  assert.equal(clips[0][0],'select')
  choir.enabled=false
  update()
  assert.deepEqual(fades.slice(1),['overture-melody','overture-select'])
  choir.enabled=true
  s.now=18000
  update()
  assert.deepEqual(clips.at(-1),['select',0,.8*.96])
  s.intro=null
  update()
  assert.equal(audio.started.size,0)
  assert.equal(audio.clips.size,0)
  assert.equal(fades.at(-1),'overture-select')
})

test('Three skins have distinct melodies, omens and local cries. A late join never restarts old beats',()=>{
  const melodies=new Set(),omens=new Set(),cries=new Set()
  for(let skin=0;skin<3;skin++){
    const {s,update,parts,clips,bells}=stage(skin)
    s.intro.scare=24000
    update()
    melodies.add(JSON.stringify(parts[0].piece))
    omens.add(JSON.stringify(parts[6].piece))
    cries.add(clips[2][0])
    const late=stage(skin)
    late.s.intro.scare=24000
    late.s.now=24000+beats.cry+550
    late.update()
    assert.deepEqual(late.clips,[[clips[2][0],0,.55]])
    assert.equal(late.parts.length,0)
    assert.equal(late.bells.length,bells.length)
  }
  for(const set of [melodies,omens,cries])assert.equal(set.size,3)
  for(const name of ['welcome','select','reveal','vote',...cries]){
    const data=readFileSync(new URL('./overture/'+name+'.mp3',import.meta.url))
    assert.ok(data.length>12000&&data.length<100000)
  }
})

test('all seats hear the same public narrator, even if the host changes phase mid-line',()=>{
  for(const mine of [undefined,{killer:true},{killer:false}]){
    const {s,update,clips,fades}=stage(2)
    Object.assign(s,{now:35000,at:35000,phase:'alibi',show:{snapshots:true,mine}})
    update();update()
    assert.deepEqual(clips,[['reveal',.15,0]])
    Object.assign(s,{now:35700,at:35500,phase:'accuse'})
    update();update()
    assert.ok(fades.includes('overture-reveal'))
    assert.deepEqual(clips.at(-1),['vote',0,.05])
    update(false)
    assert.equal(fades.at(-1),'overture-vote')
    s.phase='verdict'
    update()
    assert.equal(clips.length,2)
  }
})
