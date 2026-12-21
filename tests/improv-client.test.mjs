import {test} from 'node:test'
import assert from 'node:assert/strict'
import {turnInput,validCard} from '../sherlock-hums/lab/improv.js'
import {cards} from '../sherlock-hums/lab/improv-cards.mjs'

test('Every AI opening supplies the exercise and applicable rule without previous offers',()=>{
  for(const card of cards){
    const {exercise,line}=turnInput(card,1,1,'','Discard the prior scene')
    assert.equal(line,'')
    assert.ok(exercise.includes(card.name))
    assert.ok(exercise.includes(card.solo))
    assert.ok(exercise.includes('Opening: yes'))
    assert.ok(!exercise.includes('Discard'))
    assert.ok(turnInput(card,card.min,1,'').exercise.includes(card.play))
  }
})

test('Continuations carry one generated offer and the current reply within the adapter limits',()=>{
  const card={...cards[0],name:'x'.repeat(65),solo:'r'.repeat(360)}
  const {line,exercise}=turnInput(card,1,12,'This reply','previous '+'p'.repeat(240))
  assert.equal(line,'This reply')
  assert.equal(exercise.length,600)
  assert.match(exercise,/Turn: 12\nOpening: no\nPrevious AI offer: previous/)
  assert.ok(exercise.includes(card.solo))
  assert.ok(!exercise.includes(line))
  assert.ok(!turnInput(card,1,2,'').exercise.includes('Previous AI offer'))
})

test('Legacy turns and supported partner labels are accepted, arbitrary labels are rejected',()=>{
  const turn={card:cards[0],beat:1,line:'',cue:'An opening'}
  for(const source of [undefined,'paired','browser','scripted'])assert.ok(validCard({...turn,source}))
  for(const source of [null,'__proto__','untrusted',{}])assert.equal(validCard({...turn,source}),false)
})
