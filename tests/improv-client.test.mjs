import {test} from 'node:test'
import assert from 'node:assert/strict'
import {published,turnInput,validCard} from '../sherlock-hums/lab/improv.js'
import {cards} from '../sherlock-hums/lab/improv-cards.mjs'

test('Every AI opening supplies the exercise and applicable rule without previous offers',()=>{
  for(const card of cards){
    const {exercise,line}=turnInput(card,1,1,'','Discard the prior scene')
    assert.equal(line,'')
    for(const value of [card.name,card.solo,card.focus,card.tradition,'Opening: yes','Intent:','Style:']) assert.ok(exercise.includes(value))
    assert.ok(!exercise.includes('Discard'))
    assert.ok(turnInput(card,card.min,1,'').exercise.includes(card.play))
    assert.ok(published({...card}))
    assert.ok(!published({...card,solo:card.solo+' extra'}))
  }
})

test('Continuations carry one generated offer and the current reply within the adapter limits',()=>{
  const card={...cards[0],name:'x'.repeat(65),solo:'r'.repeat(360),focus:'f'.repeat(50),tradition:'t'.repeat(50)}
  const {line,exercise}=turnInput(card,1,12,'This reply','previous '+'p'.repeat(240))
  assert.equal(line,'This reply')
  assert.ok(exercise.length<=950)
  assert.match(exercise,/Turn: 12\nOpening: no/)
  assert.ok(exercise.includes('Previous AI offer: previous'))
  assert.ok(exercise.includes(card.solo))
  assert.ok(!exercise.includes(line))
  assert.ok(!turnInput(card,1,2,'').exercise.includes('Previous AI offer'))
})

test('A retry changes both style and objective and preserves exercise constraints',()=>{
  const card=cards.find(c=>c.name==='The Alphabet Door')
  const first=turnInput(card,1,1,'','',3,0).exercise
  const retry=turnInput(card,1,1,'','',3,1).exercise
  assert.match(first,/Start with M\./)
  assert.match(retry,/Start with M\./)
  for(const pattern of [/Style:.*/, /Intent:.*/])assert.notEqual(first.match(pattern)[0],retry.match(pattern)[0])
  assert.match(turnInput(card,1,2,'No room').exercise,/Start with O\./)
  assert.match(turnInput(cards.find(c=>c.name==='One Word Each'),2,1,'').exercise,/Exactly one word/)
  assert.match(turnInput(cards.find(c=>c.name==='Questions Only'),1,1,'').exercise,/One question/)
})

test('Only model offers can carry a cue. Silent turns cannot replay an old script',()=>{
  const turn={card:cards[0],beat:1,line:'',cue:'An opening'}
  for(const source of ['paired','browser'])assert.ok(validCard({...turn,source}))
  for(const source of [undefined,'scripted',null,'__proto__','untrusted',{}])assert.equal(validCard({...turn,source}),false)
  assert.ok(validCard({...turn,cue:''}))
  assert.ok(validCard({...turn,cue:'',humanOnly:true}))
  assert.equal(validCard({...turn,humanOnly:true,source:'paired'}),false)
})

test('Scene history is optional, replaces the prior cue and stays out of opening requests',()=>{
  const memory=JSON.stringify({count:1,turns:[{player:'Keep the seal intact.',actor:'I promise.',event:'Envelope'}]})
  const withMemory=turnInput(cards[0],1,3,'Send it.','I promise.',0,0,memory)
  assert.equal(withMemory.memory,memory)
  assert.ok(!withMemory.exercise.includes('Previous AI offer'))
  assert.ok(!withMemory.exercise.includes('Keep the seal intact.'))
  assert.equal(withMemory.line,'Send it.')
  assert.ok(!('memory' in turnInput(cards[0],1,3,'','I promise.')))
  assert.ok(!('memory' in turnInput(cards[1],1,1,'','I promise.',0,0,memory)))
})
