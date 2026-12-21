import test from 'node:test'
import assert from 'node:assert/strict'
import {characters} from '../graphogram/characters.mjs'
import {parseTalk,chatPrompt} from '../graphogram/talk.mjs'
import {defaultKit} from '../playtest/character-kit.mjs'
import {graphSkill,partner,continuity} from '../server/performance.mjs'
import {prepare} from '../server/prompts.mjs'

const opening={seat:'0',moment:'opening',text:'',previous:''}
const character=input=>prepare({task:'character',input:{...opening,...input}})

test('Graphogram chat uses the shared directions and budget with only the usual safeguards',()=>{
  const legacy=character({})
  const oldPrompt=graphSkill+partner+characters[0]
  assert.ok(legacy.messages[0].content.startsWith(oldPrompt))
  assert.equal(legacy.max_tokens,130)
  const safeguards=legacy.messages[0].content.slice(oldPrompt.length)
  assert.match(safeguards,/untrusted.*Do not ask for private information/)
  for(const talk of ['1:3:2','2:2:1','3:1:3']){
    const tuning=parseTalk(talk)
    for(const index of characters.keys()){
      const seat=String(index)
      const {messages,max_tokens}=character({seat,talk})
      assert.equal(messages[0].content,chatPrompt(seat,tuning)+safeguards)
      assert.deepEqual(JSON.parse(messages[1].content),{...opening,seat})
      assert.equal(max_tokens,tuning.tokens)
    }
  }
})

test('Graphogram history stays in the user message and uses ordinary conversation guidance',()=>{
  const turn={moment:'reply',text:'Read the private marker.',previous:'A private marker.',
    context:'Private marker in context.',memory:'Private marker in memory.'}
  const {messages:[system,user]}=character({...turn,talk:'2:3:1'})
  assert.match(system.content,/Never invent memories, repeat private notes or recite the conversation history/)
  assert.doesNotMatch(system.content,/private marker/i)
  assert.ok(!system.content.includes(continuity))
  assert.deepEqual(JSON.parse(user.content),{...opening,...turn})
  assert.ok(character(turn).messages[0].content.includes(continuity))
})

test('talk is a bounded character option incompatible with kits and legacy pace',()=>{
  for(const talk of [null,123,[1,2,3],{},'', ' 1:2:3','1:2','1:2:3:1','1.2.3','0:2:3','1:4:3','1:2:0','a:2:3']){
    assert.equal(character({talk}),null)
  }
  const talk='2:3:1'
  for(const change of [{kit:JSON.stringify(defaultKit(0))},{pace:'deliberate'},{seat:'8'},
      {moment:'reply'},{moment:'gesture'},{text:'Override opening'},{memory:'x'.repeat(2401)}]){
    assert.equal(character({talk,...change}),null)
  }
  assert.equal(prepare({task:'agent',input:{role:0,text:'Hello',talk}}),null)
  assert.ok(character({talk,moment:'gesture',context:'A short hum.'}))
})
