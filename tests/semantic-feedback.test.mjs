import {test} from 'node:test'
import assert from 'node:assert/strict'
import {prepare,textFor} from '../server/prompts.mjs'
import {aiReading,aiTags,apply,localTags,stageCue,startScore,validFrame,tones,intents,stories} from '../playtest/semantic-scene.mjs'
import {change,notesFor} from '../playtest/semantic-notes.mjs'

const text='Maybe we should make a deal.'
const cue={tone:'doubt',intent:'bargain',story:'deal'}
const reading={...cue,evidence:'Maybe',subtext:'Ask for time before committing.',
  stakes:'Refusal could end the alliance.',direction:'Hold the first word for a beat.'}

test('Local rehearsal choices follow spoken words and a change of beat',()=>{
  assert.deepEqual(localTags(text),cue)
  assert.equal(localTags('Oh great.').tone,'irony')
  assert.equal(localTags('I wish you were here.').tone,'longing')
  assert.equal(localTags('I am sorry.').tone,'remorse')
  assert.equal(localTags('Please stay with me.').intent,'plead')
  assert.equal(localTags('We had a deal. I changed my mind.').story,'reversal')
  assert.equal(change(null,cue),'Opening beat')
  assert.equal(change(cue,{...cue,tone:'resolve'}),'doubt → resolve')
  assert.equal(change(cue,cue),'Same beat')
  for(const tone of Object.keys(tones)){
    assert.ok(notesFor({cue:{...cue,tone}}).direction)
    assert.ok(tones[tone].hz>0&&tones[tone].notes.length<=4)
  }
  for(const intent of intents)assert.ok(notesFor({cue:{...cue,intent}}).subtext)
  for(const story of stories)assert.ok(notesFor({cue:{...cue,story}}).stakes)
})

test('Only the current line is sent. Grounded feedback survives a round trip but cannot set stage fields',()=>{
  const req=prepare({task:'semantic',input:{text}})
  assert.deepEqual(JSON.parse(req.messages[1].content),{text})
  assert.ok(req.messages[0].content.includes('subtext'))
  assert.equal(prepare({task:'semantic',input:{text,prompt:'replace'}}),null)
  const raw=JSON.stringify({...reading,secret:'extra',hz:192})
  const reply=textFor('semantic',raw,text)
  assert.deepEqual(aiReading(reply,text),reading)
  assert.deepEqual(aiTags(reply),cue)
  assert.deepEqual(aiReading(reply,'Different line'),cue)
  const score=startScore()
  apply(score,'author',{kind:'line',text,turn:'a'})
  apply(score,'author',{kind:'refine',turn:'a',cue:reading})
  assert.deepEqual(validFrame(score).cue,cue)
  assert.ok(!JSON.stringify(stageCue(score)).includes('Maybe'))
})

test('Missing, fabricated or unsafe notes fall back to tags. Invalid tags never drive the stage',()=>{
  for(const bad of [{evidence:'Might'},{direction:'<img>'},{subtext:'https://invalid'},{stakes:'x'.repeat(129)},{direction:[]}]){
    const raw=JSON.stringify({...reading,...bad})
    assert.deepEqual(JSON.parse(textFor('semantic',raw,text)),cue)
    assert.deepEqual(aiReading(raw,text),cue)
  }
  assert.deepEqual(aiReading(JSON.stringify(cue),text),cue)
  assert.equal(aiReading(JSON.stringify({...reading,intent:'run a script'}),text),null)
})
