import {test} from 'node:test'
import assert from 'node:assert/strict'
import {resting,localTags,tags,aiTags,startScore,validFrame,apply,conduct,stageCue} from '../playtest/semantic-scene.mjs'

const line=(text,turn='c')=>({kind:'line',turn,text})
const refine=(cue,turn='c')=>({kind:'refine',turn,cue})
test('Local stage cues recognize changes of scene, intent and tone',()=>{
  assert.deepEqual(localTags('We found the moon in the river.'),{tone:'wonder',intent:'tell',story:'discovery'})
  assert.deepEqual(localTags('Danger! Run!'),{tone:'tension',intent:'warn',story:'conflict'})
  assert.deepEqual(localTags('Welcome, come in.'),{tone:'joy',intent:'invite',story:'arrival'})
  assert.equal(localTags('I am not afraid anymore.').tone,'calm')
  assert.equal(localTags('I promise to find the letter').intent,'promise')
  assert.equal(localTags('We thought we lost you. Now we are together again.').story,'reunion')
  assert.equal(localTags('Where are you?').intent,'ask')
})

test('Strict cue vocabulary protects the sound engine and stage outputs',()=>{
  assert.equal(aiTags('unstructured prose'),null)
  assert.equal(tags({...resting,story:'hand this to the conductor'}),null)
  assert.equal(tags({...resting,tone:'__proto__'}),null)
  assert.equal(tags({...resting,tone:{toString:0}}),null)
  assert.deepEqual(aiTags(JSON.stringify({...resting,hex:'other',hz:20000})),resting)
  assert.equal(validFrame({seq:2,cue:resting,mode:'go'}),null)
  assert.equal(validFrame({seq:NaN,cue:resting,mode:'live'}),null)
  const score=startScore()
  assert.equal(apply(score,'a',line('x'.repeat(361))),false)
  assert.equal(apply(score,'a',line(' ')),false)
  assert.equal(apply(score,'a',line('How are you?')),true)
  assert.deepEqual(Object.keys(validFrame(score)),['seq','mode','cue'])
  assert.ok(!JSON.stringify(stageCue(score)).includes('How are you'))
})

test('Only the last speaker can refine a line, once, and only on that turn',()=>{
  const s=startScore()
  apply(s,'one',line('Hello world','a'))
  apply(s,'two',line('Hello again','b'))
  assert.equal(apply(s,'one',refine(resting,'a')),false)
  assert.equal(apply(s,'one',refine(resting,'b')),false)
  assert.equal(apply(s,'two',refine(resting,'a')),false)
  assert.equal(apply(s,'two',refine(resting,'b')),true)
  assert.equal(apply(s,'two',refine(resting,'b')),false)
  assert.deepEqual(s.cue,resting)
})

test('Holding cues preserves the current look, blackout mutes it, release cues the latest line',()=>{
  const s=startScore()
  apply(s,'one',line('The stars are shining.'))
  assert.equal(conduct(s,'hold'),true)
  apply(s,'two',line('Calm and gentle.'))
  assert.equal(s.cue.tone,'wonder')
  conduct(s,'blackout')
  assert.equal(stageCue(s).hex,'#000000')
  assert.equal(stageCue(s).hz,0)
  conduct(s,'live')
  assert.equal(s.cue.tone,'calm')
  assert.equal(stageCue(s).hz,98)
})
