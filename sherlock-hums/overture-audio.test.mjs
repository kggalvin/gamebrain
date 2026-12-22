import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {OvertureAudio} from './overture-audio.js'
import {beats} from './overture.mjs'

const lengths={
  welcome:1.56,select:4.59,reveal:2.52,market:2.36,backstage:2.92,vote:1.12,
  guilty:1.36,solved:.98,unsolved:1.12,n1:.6,n2:.6,n3:.6,n4:.6,n5:.6,n6:.6,n7:.6,n8:.6
}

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
    _voice:(group,piece,part,amount,skip)=>parts.push({at:group.t,skip,piece,amount}),
    _fade:key=>fades.push(key)
  }
  // Test scheduling without HTTP. In the browser these buffers decode in the lobby.
  audio.choir=choir
  for(const name of [...Object.keys(lengths),'glass','vault','fall']){
    audio.clips.set(name,{name,duration:lengths[name]??2})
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
  for(const name of [...Object.keys(lengths),...cries]){
    const data=readFileSync(new URL('./overture/'+name+'.mp3',import.meta.url))
    assert.ok(data.length>12000&&data.length<100000)
  }
})

test('all seats hear the same public narrator, even if the host changes phase mid-line',()=>{
  for(const mine of [undefined,{killer:true},{killer:false}]){
    const {s,update,clips,fades,parts}=stage(2)
    Object.assign(s,{now:35000,at:35000,phase:'alibi',show:{snapshots:true,mine}})
    let energy=0
    for(const [phase,clip] of [['alibi','reveal'],['market','market'],['backstage','backstage'],['accuse','vote']]){
      s.at=s.now;s.phase=phase
      update();update()
      assert.deepEqual(clips.at(-1),[clip,.38,0])
      const {piece,amount}=parts.at(-1)
      const peak=Math.max(...piece.score.map(row=>row[1]))*amount
      assert.ok(peak>energy)
      energy=peak
      for(const [time,level,opening,...pitches] of piece.score){
        if(time<.38+lengths[clip]/.96)assert.ok(level*amount<=.04)
        assert.ok(opening>=0&&opening<4)
        assert.equal(pitches.length,6)
      }
      assert.equal(piece.score.at(-1)[1],0)
      s.now+=700
    }
    assert.equal(clips.length,4)
    assert.equal(parts.length,24)
    for(const key of ['reveal','market','backstage','hum-alibi','hum-market','hum-backstage']){
      assert.ok(fades.includes('overture-'+key))
    }
    update(false)
    assert.equal(fades.at(-1),'overture-vote')
    s.phase='verdict'
    update()
    assert.equal(clips.length,4)
  }
})

function ending(skin=2){
  const setup=stage(skin)
  const names=['Ann','Bea','Cam','Din','Em','Flo','Gus','Hal']
  Object.assign(setup.s,{
    now:45000,at:45000,phase:'verdict',players:names.map(name=>({name})),
    show:{snapshots:true,finished:true,killer:'Din',solvers:names.filter(n=>n!=='Din')}
  })
  return setup
}

test('the full public verdict plays each number once and resolves after the last solver',()=>{
  for(const [skin,speed] of [.96,1.02,1].entries()){
    const {s,clips,parts,update}=ending(skin)
    update()
    for(let i=0;i<55;i++){s.now+=250;update()}
    assert.deepEqual(clips.map(([name])=>name),['guilty','n4','solved','n1','n2','n3','n5','n6','n7','n8'])
    let end=0
    for(const [name,time,skip] of clips){
      assert.equal(skip,0)
      assert.ok(time>=end-1e-6,'no syllables overlap')
      end=time+lengths[name]/speed
    }
    assert.equal(parts.length,6)
    assert.ok(parts[0].at>end)
    const muted=ending(skin)
    muted.update(false)
    assert.deepEqual(muted.clips,[])
    assert.equal(muted.parts[0].at,parts[0].at)
  }
})

test('TV, late join and pause follow public time without announcing the role early or restarting the verdict',()=>{
  const {s,clips,parts,fades,update}=ending()
  s.show.finished=false
  update()
  assert.equal(clips.length,0)
  s.show.finished=true
  s.show.solvers=[]
  update()
  assert.deepEqual(clips.map(c=>c[0]),['guilty','n4','unsolved'])
  s.paused=true;s.now+=1200;update()
  assert.deepEqual(fades,['overture-guilty','overture-n4','overture-unsolved','overture-resolution'])
  s.paused=false;s.now+=3000;s.at+=3000;update()
  assert.deepEqual(clips.slice(3),[['guilty',0,.82],['n4',.54,0],['unsolved',1.42,0]])
  const late=ending()
  late.s.show.solvers=[]
  late.s.now+=4500
  late.update()
  assert.deepEqual(late.clips,[])
  assert.equal(late.parts.length,6)
  assert.ok(Math.abs(late.parts[0].skip-(4.5-parts[0].at))<1e-6)
  s.show=null;s.intro.start=null;s.phase='lobby';update()
  assert.equal(fades.at(-1),'overture-resolution')
})

test('lobby preloads every shared recording once, including all eight numbers',async t=>{
  const {audio,s,choir,update}=stage()
  const requested=[]
  t.mock.method(globalThis,'fetch',async url=>{
    requested.push(url)
    return {ok:true,arrayBuffer:async()=>new ArrayBuffer(10)}
  })
  audio.clips.clear()
  choir.ctx.decodeAudioData=async()=>({duration:1})
  s.intro.start=null
  update();update()
  assert.deepEqual(requested.map(q=>q.pathname.split('/').at(-1)).sort(),
    ['fall',...Object.keys(lengths)].map(q=>q+'.mp3').sort())
  assert.ok(requested.every(q=>q.search==='?v=witness1'))
  audio.close()
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(audio.clips.size,0)
})
