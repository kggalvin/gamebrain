import test from 'node:test'
import assert from 'node:assert/strict'
import {defaults, routes} from '../sherlock-hums/routes.mjs'
import {circleRoutes, maxStrings, validCircleRule} from '../sherlock-hums/sticky-routes.mjs'
import {Instrument, tension} from '../sherlock-hums/strings.mjs'

const rule=(mode,swap=false)=>({...defaults(),mode,swap})
const modes=['pairs','split','reverse','custom']
const tips=links=>new Set(links.flatMap(([a,f,b,g])=>[5*a+f,5*b+g]))

test('A full circle plays 40 strings and uses all 80 fingertips in every preset',()=>{
  const hands=Array(16).fill(true)
  assert.equal(maxStrings,40)
  for(const mode of modes)for(const swap of [true,false]){
    const links=circleRoutes(hands,rule(mode,swap))
    assert.equal(links.length,40)
    assert.equal(tips(links).size,80)
  }
  for(const [a,f,b,g] of circleRoutes(hands)){
    assert.equal(b-a,8)
    assert.equal(f,g)
  }
  for(const [,f,,g] of circleRoutes(hands,rule('reverse')))assert.equal(f+g,4)
  const split=circleRoutes(hands,rule('split'))
  const partner=f=>split.find(([a,i])=>a===0&&i===f)[2]
  assert.deepEqual([0,1,2,3,4].map(partner),[8,8,1,15,15])
  assert.notDeepEqual(split,circleRoutes(hands,rule('split',true)))
})

test('Odd ensembles, missing hands and changing seat counts retain all active players',()=>{
  for(let n=3;n<=8;n++){
    for(let mask=0;mask<2**n;mask++){
      const hands=Array.from({length:2*n},(_,i)=>i%2===0||!!(mask&(1<<(i>>1))))
      const active=hands.filter(Boolean).length
      for(const mode of modes)for(const swap of [false,true]){
        const links=circleRoutes(hands,rule(mode,swap))
        assert.equal(links.length,Math.ceil(active/2)*5)
        assert.ok(links.length<=maxStrings)
        assert.equal(tips(links).size,5*active)
        const keys=new Set()
        for(const [a,f,b,g] of links){
          assert.ok(a!==b&&hands[a]&&hands[b])
          keys.add([5*a+f,5*b+g].sort().join(':'))
        }
        assert.equal(keys.size,links.length)
      }
    }
  }
  assert.deepEqual(circleRoutes([true,null]),[])
  assert.equal(circleRoutes([null,null,true,true]).length,5)
})

test('Two active players retain the original two-against-one, Split and Swap routes',()=>{
  for(const mode of modes)for(const swap of [false,true]){
    for(const mask of [5,6,7,9,10,11,13,14,15]){
      const hands=Array.from({length:4},(_,i)=>!!(mask&(1<<i)))
      const expected=routes(hands,rule(mode,swap))
      assert.deepEqual(circleRoutes(hands,rule(mode,swap)),expected)
      hands.splice(2,0,null,null)
      assert.deepEqual(circleRoutes(hands,rule(mode,swap)),expected.map(([a,f,b,g])=>
        [a<2?a:a+2,f,b<2?b:b+2,g]))
    }
  }
})

test('Custom strings address all sixteen slots and wait for missing hands instead of rerouting',()=>{
  const hands=Array(16).fill(true)
  const custom={...rule('custom'),picks:['2:16','11:12','1:16','off','auto']}
  assert.ok(validCircleRule(custom))
  const links=circleRoutes(hands,custom)
  assert.deepEqual(links.slice(0,3),[[1,0,15,0],[10,1,11,1],[0,2,15,2]])
  assert.equal(links.length,11)
  hands[15]=null
  assert.deepEqual(circleRoutes(hands,custom).filter(([,f])=>f!==4),[[10,1,11,1]])
  for(const p of ['1:1','2:1','1:17','01:4','1:2:3','1:2\n','12','0:2',null,{},1]){
    const bad={...custom,picks:['auto','auto',p,'off','off']}
    assert.equal(validCircleRule(bad),false)
    assert.deepEqual(circleRoutes(hands,bad),[])
  }
  assert.equal(validCircleRule({...custom,picks:Array(5)}),false)
  assert.equal(validCircleRule({...custom,swap:1}),false)
  assert.equal(validCircleRule({...custom,mode:'unknown'}),false)
})

test('Web Audio creates only played voices, pans by finger and scales down the full ensemble',async t=>{
  const param=()=>({value:0,setTargetAtTime(value){this.value=value}})
  const node=props=>({connect:dest=>dest,...props})
  const stopped=[]
  class AudioContext {
    currentTime=1
    createGain(){return node({gain:param()})}
    createDynamicsCompressor(){return node()}
    createOscillator(){return node({frequency:param(),start(){},stop(){stopped.push(this)}})}
    createStereoPanner(){return node({pan:param()})}
    createBiquadFilter(){return node({frequency:param(),Q:param()})}
    async resume(){}
    async close(){}
  }
  const before=globalThis.window
  globalThis.window={AudioContext}
  t.after(()=>{if(before===undefined)delete globalThis.window;else globalThis.window=before})
  const synth=new Instrument(),info=tension([.2,.5],[.8,.5],0,0)
  await synth.enable()
  synth.play(39,null,0,'wire')
  assert.equal(synth.notes.length,0)
  synth.play(39,info,1,'wire',0)
  assert.equal(synth.notes.filter(Boolean).length,1)
  assert.equal(synth.notes[39].pan.pan.value,-.46)
  assert.equal(synth.notes[39].o.frequency.value,info.pitch)
  const gain=synth.master.gain.value
  for(let i=0;i<40;i++)synth.play(i,info,1,'reed',i%5)
  assert.equal(synth.active,40)
  assert.equal(synth.notes[39].pan.pan.value,.46)
  assert.ok(synth.master.gain.value<gain && synth.master.gain.value>0)
  for(let i=5;i<40;i++)synth.play(i,null,0,'wire')
  assert.equal(synth.active,5)
  assert.equal(synth.master.gain.value,gain)
  synth.mute()
  assert.equal(stopped.length,40)
  assert.equal(synth.active,0)
  assert.equal(synth.master.gain.value,0)
  await synth.enable()
  synth.play(0,info,1,'glass')
  assert.equal(synth.active,1)
  synth.close()
})
