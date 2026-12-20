import {test} from 'node:test'
import assert from 'node:assert/strict'
import {scripts,programmeOrder} from '../sherlock-hums/cinema.mjs'
import {create,add,change,view} from '../sherlock-hums/engine.mjs'
import {filmProps} from '../sherlock-hums/scenes.mjs'
import {board,filmSource} from '../sherlock-hums/playbill.js'

function room(set,size){
 const {r,p}=create('ABC','one',false,100,'film',true)
 for(let i=1;i<size;i++)add(r,'guest'+i,100)
 const send=(player,op,move={})=>change(r,player,{turn:r.current,op,...move},200)
 const cut=(action,more={})=>send(p,'cut',{action,...more})
 const show=()=>view(r,p,200).show
 // The director and the actor share the same turn token.
 send(p,'start')
 cut('select',{scene:scripts.findIndex(x=>x.set===set)})
 return {r,p,send,cut,show}
}

test('The scene picker contains every script once with a dated dialogue credit',()=>{
 assert.deepEqual([...programmeOrder].sort((a,b)=>a-b),scripts.map((_,i)=>i))
 for(const s of scripts){
   assert.match(filmSource(s),/\b\d{4}\b/)
   if(s.source)assert.match(s.source,/^https:\/\//)
 }
 assert.match(scripts.find(s=>s.set==='diamond').credit,/1938.*2026/)
})

for(const set of ['diamond','removal','council'])test(set+' alternates sync with extras and support retakes',()=>{
 const {r,p,send,cut,show}=room(set,8)
 cut('rotate')
 for(let i=0;!show().choices&&i<show().count+1;i++)cut('next')
 const {choices,actor,index}=show()
 assert.equal(choices.length,3)
 const reader=r.players.find(q=>q.id===actor)
 assert.notEqual(reader,p)
 assert.throws(()=>send(p,'submit',{pick:1}))
 assert.throws(()=>send(reader,'submit',{pick:3}))
 assert.equal(show().index,index)
 assert.ok(board(view(r,reader,200),false).includes('filmMove'))
 assert.ok(!board(view(r,reader,200),true).includes('filmMove'))
 const answers=new Set()
 for(let pick=0;pick<choices.length;pick++){
   const turn=r.current
   send(reader,'submit',{pick})
   assert.throws(()=>send(reader,'submit',{pick,turn}))
   answers.add(show().text)
   assert.equal(view(r,reader,200).show.text,show().text)
   assert.equal(show().index,index+1)
   assert.throws(()=>cut('next',{pick:2}))
   cut('back')
 }
 assert.equal(answers.size,3)
 cut('next',{pick:2})
 cut('reset')
 assert.equal(show().pick,undefined)
})

test('News keeps its edition credit, escapes supplied source names and refuses props',()=>{
 const {r,p,cut,show,send}=room('news',2)
 assert.deepEqual(filmProps.news,[])
 assert.throws(()=>send(p,'prop',{action:'wear',item:'pencil',wearer:p.id,rev:0}))
 cut('bulletin',{edition:{headline:{title:'Test',by:'A & B',at:100}}})
 assert.match(filmSource(show()),/A &amp; B/)
 assert.match(filmSource(show()),/UTC/)
 cut('select',{scene:0})
 assert.doesNotMatch(filmSource(show()),/A &amp; B/)
})

test('Direct a news inset on every screen without restarting the line',()=>{
 for(const size of [2,3,8]){
   const {r,p,show,cut,send}=room('news',size)
   assert.deepEqual(show().roles.slice(0,2).map(q=>q.name),['Anchor 1','Anchor 2'])
   const last=r.players.at(-1)
   if(size>2)assert.match(show().roles.at(-1).name,/Reporter/)
   assert.match(board(view(r,p,200),false),/newsWindow/)
   assert.doesNotMatch(board(view(r,last,200),false),/newsWindow/)
   cut('next')
   const turn=r.current
   for(const window of [last.id,p.id,'']){
     cut('shot',{window})
     assert.equal(show().window,window||null)
     assert.equal(view(r,last,200).show.window,window||null)
     assert.equal(r.current,turn)
     assert.equal(show().index,0)
   }
   assert.throws(()=>send(last,'cut',{action:'shot',window:p.id}))
   assert.throws(()=>cut('shot',{window:'outside'}))
   cut('select',{scene:0})
   assert.equal(show().window,undefined)
   assert.throws(()=>cut('shot',{window:p.id}))
 }
})

test('Each reader can change only their own wig and the desk starts clean',()=>{
 const {r,p,show,cut,send}=room('news',2)
 const actor=r.players[1]
 send(actor,'hair',{style:'wave',id:p.id})
 assert.deepEqual(show().hair,{[actor.id]:'wave'})
 assert.throws(()=>send(actor,'hair',{style:'<image>'}))
 cut('next')
 send(p,'hair',{style:'coil'})
 assert.equal(show().index,0)
 assert.equal(show().hair[actor.id],'wave')
 cut('select',{scene:0})
 assert.equal(show().hair,undefined)
})
