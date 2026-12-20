import {test} from 'node:test'
import assert from 'node:assert/strict'
import {apply,expire,changeDeck,newShow,roster,view} from '../playtest/party-rounds.js'
import {customDeck,prompts} from '../playtest/charades-deck.js'
import {questions} from '../playtest/trivia-deck.js'

const play=(g,id,type,value,time=0)=>apply(g,id,{turn:g.turn,type,value},time)
const deal=g=>play(g,'host','next')
const charades=()=>newShow('charades','host',['Wave at a cat'])
const trivia=()=>newShow('trivia','host',questions,()=>0.3)

test('cards are distinct, answerable and suitable for the renderer',()=>{
  assert.equal(new Set(prompts).size,72)
  assert.equal(new Set(questions.map(q=>q.prompt)).size,36)
  for (const q of questions) {
    assert.equal(new Set(q.options).size,4)
    assert.ok(q.options.includes(q.correct))
  }
  assert.deepEqual(customDeck(' Wave \nWave\n  \nShuffle'),['Wave','Shuffle'])
  assert.throws(()=>customDeck('x'.repeat(101)))
  assert.throws(()=>customDeck('cat\n'.repeat(81)))
})

test('only the actor gets the hidden prompt, and only the actor awards a guess',()=>{
  const g=charades()
  roster(g,['host','guest'])
  assert.ok(!play(g,'guest','next'))
  deal(g)
  assert.equal(view(g,'host',0).prompt,'Wave at a cat')
  assert.ok(!JSON.stringify(view(g,'guest',0)).includes('Wave at a cat'))
  assert.equal(view(g,'other',0),null)
  assert.ok(!play(g,'guest','award','guest'))
  assert.ok(!play(g,'host','award','host'))
  assert.ok(!play(g,'host','guess','Wave at a cat'))
  assert.ok(play(g,'guest','guess','Wave'))
  assert.ok(play(g,'host','award','guest'))
  assert.ok(!play(g,'host','award','guest'))
  assert.equal(view(g,'guest',0).prompt,'Wave at a cat')
  deal(g)
  assert.equal(g.actor,'guest')
  assert.ok(!JSON.stringify(view(g,'host',0)).includes('Wave at a cat'))
  assert.ok(play(g,'host','guess','WAVE at a cat!'))
  assert.deepEqual([...g.points.values()],[2,2])
})

test('custom cards are host-only until drawn, stale inputs cannot cross turns, and an actor leaving cannot stall the room',()=>{
  const g=charades()
  assert.ok(changeDeck(g,['Solo prompt']))
  deal(g)
  assert.ok(!changeDeck(g,['Trick']))
  assert.ok(play(g,'host','award','host'))
  roster(g,['host','guest'])
  deal(g)
  assert.ok(!apply(g,'guest',{turn:1,type:'pass'},10))
  assert.equal(g.phase,'playing')
  roster(g,['host'])
  assert.equal(g.phase,'reveal')
  assert.deepEqual([...g.points.values()],[1])
  deal(g)
  assert.ok(expire(g,60000))
  assert.ok(!expire(g,60001))
})

test('a quiz round locks one private pick per seat and awards once even if someone leaves',()=>{
  const g=trivia()
  roster(g,['host','guest','third'])
  deal(g)
  const key=g.options.indexOf(g.card.correct)
  const other=(key+1)%4
  assert.ok(!play(g,'guest','answer',4))
  assert.ok(!play(g,'intruder','answer',0))
  assert.ok(play(g,'guest','answer',key))
  assert.ok(!play(g,'guest','answer',other))
  assert.ok(play(g,'host','answer',other))
  const waiting=view(g,'host',0)
  assert.equal(waiting.locked,2)
  assert.equal(waiting.pick,other)
  for (const secret of ['picks','card','correct','source']) assert.ok(!Object.hasOwn(waiting,secret))
  assert.equal(waiting.seats[1].points,0)
  roster(g,['host','guest'])
  assert.equal(view(g,'guest',0).correct,key)
  assert.deepEqual([...g.points.values()],[0,1])
  assert.ok(!play(g,'host','answer',key))
  assert.ok(!expire(g,55000))
})

test('a late answer is never counted, decks run without repeating and scores reset between matches',()=>{
  const g=trivia(),seen=new Set()
  for (let i=0;i<questions.length;i++) {
    deal(g)
    assert.equal(g.points.get('host'),i%5)
    assert.ok(!seen.has(g.card.prompt))
    seen.add(g.card.prompt)
    play(g,'host','answer',g.options.indexOf(g.card.correct),i===35?30000:0)
  }
  assert.equal(g.points.get('host'),0)
  assert.equal(g.reason,'Time’s up')
  assert.equal(g.phase,'reveal')
})
