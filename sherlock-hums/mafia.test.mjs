import test from 'node:test'
import assert from 'node:assert/strict'
import {act,deal,view,departed,tick} from './lab/mafia.mjs'

const seats=['a','b','c','d','e']
const first=()=>0
const action=(g,id,target=null,type='choose',text='')=>
  act(g,id,{game:g.game,turn:g.turn,type,target,text},first)

test('five to eight seats, two Mafia from seven, unique names and replay IDs',()=>{
  for(let size=5;size<=8;size++){
    const g=deal(seats,size)
    assert.equal(g.people.filter(p=>p.role==='Mafia').length,size>=7?2:1)
    for(const role of ['Detective','Doctor'])assert.equal(g.people.filter(p=>p.role===role).length,1)
    assert.equal(new Set(g.people.map(p=>p.name)).size,size)
    assert.notEqual(g.game,deal(seats,size).game)
    assert.equal(view(g,'outsider'),null)
    assert.equal(view(g,null),null)
  }
  assert.throws(()=>deal(['x','x'],5))
  assert.throws(()=>deal([],4))
})

test('a private view omits other live roles, target choices and private investigations',()=>{
  const g=deal(seats,7,first)
  assert.deepEqual(view(g,'a').people.map(p=>p.role),['Mafia',null,null,'Mafia',null,null,null])
  assert.deepEqual(view(g,'b').people.map(p=>p.role),[null,'Doctor',null,null,null,null,null])
  assert.equal(action(g,'a',3),false)
  assert.equal(action(g,'a',5),true)
  const v=view(g,'e')
  for(const key of ['checks','protected','accusations','votes'])assert.ok(!(key in v))
  assert.deepEqual(v.choices,[])
  assert.equal(v.chosen,false)
  assert.equal(v.notes.length,0)
  assert.equal(action(g,'b',5),true)
  assert.equal(action(g,'c',0),true)
  assert.equal(action(g,'d',5),true)
  assert.equal(action(g,'e'),true)
  assert.equal(g.phase,'discuss')
  assert.ok(g.seen.includes(0))
  assert.equal(g.seen.length,3)
  assert.equal(g.people.filter(p=>p.alive).length,7)
  assert.match(view(g,'c').notes[0],/Voss is Mafia/)
  assert.equal(view(g,'e').notes.length,0)
  assert.equal(view(g,'e').people[0].role,null)
})

test('public accusations record who picked whom and only typed chat is attributed as speech',()=>{
  const g=deal(['a'],5,first)
  assert.ok(action(g,'a',1))
  assert.equal(g.phase,'discuss')
  assert.equal(g.accusations.length,3)
  assert.ok(action(g,'a',2,'accuse'))
  assert.ok(action(g,'a',null,'chat','Check the clock.'))
  const lines=g.accusations.map(({from,to})=>'Accusation · '+g.people[from].name+' → '+g.people[to].name)
  lines.push('Voss — Check the clock.')
  assert.deepEqual(view(g,'a').discussion,lines)
  assert.ok(action(g,'a'))
  assert.deepEqual(view(g,'a').discussion,lines)
})

test('actions require correct phase, current game, real actor, valid target and unused turn',()=>{
  const g=deal(seats,5,first)
  const m={game:g.game,turn:g.turn,type:'choose',target:2}
  assert.equal(act(g,'x',m),false)
  assert.equal(act(g,'a',{...m,game:'previous'}),false)
  assert.equal(act(g,'a',{...m,turn:m.turn-1}),false)
  assert.equal(act(g,'a',{...m,target:0}),false)
  assert.equal(act(g,'a',{...m,target:'2'}),false)
  assert.equal(act(g,'a',{...m,target:8}),false)
  assert.equal(action(g,'a',3,'accuse'),false)
  assert.equal(action(g,'b',3,'chat','noise'),false)
  assert.equal(act(g,'a',m),true)
  assert.equal(act(g,'a',m),false)
  assert.equal(action(g,'b',1),true)
  assert.equal(action(g,'c',2),false)
  assert.equal(action(g,'c',1),true)
  assert.equal(action(g,'d'),true)
  assert.equal(action(g,'e'),true)
  assert.equal(g.phase,'discuss')
  assert.equal(action(g,'c'),false)
  assert.equal(action(g,'e',0,'accuse'),true)
  assert.equal(action(g,'e',1,'accuse'),false)
  for(let i=0;i<6;i++)assert.equal(action(g,'e',null,'chat','test'),true)
  assert.equal(action(g,'e',null,'chat','seventh'),false)
  assert.equal(action(g,'e',null,'chat','a'.repeat(161)),false)
  for(const id of ['a','b','d','e'])action(g,id)
  assert.equal(g.phase,'vote')
  assert.equal(action(g,'b',1),false)
  assert.equal(action(g,'a',1),true)
  assert.equal(action(g,'b',0),true)
  assert.equal(view(g,'d').log.some(x=>x.includes('Ballot')),false)
  assert.equal(action(g,'d',0),true)
  assert.equal(action(g,'e',0),true)
  assert.equal(g.winner,'Town')
  assert.equal(g.phase,'end')
  assert.equal(view(g,'b').people[0].role,'Mafia')
  assert.equal(action(g,'b',0),false)
})

test('a doctor cannot repeat a shield, ties resolve and Mafia win at parity',()=>{
  const g=deal(seats,5,first)
  for(const [id,target] of [['a',1],['b',1],['c',4],['d',null],['e',null]])action(g,id,target)
  for(const id of seats)action(g,id)
  for(const [i,id] of seats.entries())action(g,id,[4,2,4,2,3][i])
  assert.ok(g.log.some(x=>x.includes('Tie')))
  assert.equal(g.phase,'night')
  assert.equal(g.people[2].alive,false)
  assert.equal(action(g,'b',1),false)
  assert.equal(action(g,'b',0),true)
  action(g,'a',1);action(g,'d');action(g,'e')
  for(const id of ['a','d','e'])action(g,id)
  action(g,'a',3);action(g,'d',0);action(g,'e',3)
  assert.equal(g.winner,'Mafia')
})

test('departures, inactive seats and spectator turns cannot stall a game',()=>{
  const g=deal(['a','b'],5,first)
  action(g,'a',1)
  assert.equal(departed(g,['a'],first),true)
  assert.equal(g.phase,'discuss')
  assert.equal(g.people[1].id,null)
  assert.equal(view(g,'b'),null)
  assert.equal(g.deadline,0)
  assert.equal(action(g,'b'),false)
  const idle=deal(['a','b'],6,first)
  assert.equal(tick(idle,idle.deadline-1),false)
  assert.equal(tick(idle,idle.deadline,first),true)
  assert.equal(idle.phase,'discuss')
  for(let i=0;i<20&&!idle.winner;i++)assert.equal(tick(idle,idle.deadline,first),true)
  assert.ok(idle.winner)
  assert.equal(tick(idle,Infinity),false)
})

test('randomized solo and group deals reach a result within one day per seat',()=>{
  for(let n=0;n<200;n++){
    const ids=seats.slice(0,1+n%5)
    const g=deal(ids,5+n%4)
    for(let turn=0;turn<24&&!g.winner;turn++){
      const before=g.turn
      if(g.phase==='discuss')assert.ok(g.seen.some(i=>g.people[i].role==='Mafia'))
      if(g.day===1&&ids.length===1)assert.ok(g.people[0].alive)
      for(const id of ids){
        const v=view(g,id)
        if(!v.people[v.me].alive)continue
        const target=g.phase==='discuss'?null:v.choices[0]??null
        assert.ok(act(g,id,{game:g.game,turn:before,type:'choose',target}))
        if(g.turn!==before)break
      }
      if(g.turn===before)assert.ok(tick(g,g.deadline))
    }
    assert.ok(g.winner)
  }
})
