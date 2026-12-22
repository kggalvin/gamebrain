import test from 'node:test'
import assert from 'node:assert/strict'
import {create,add,change,view,tick} from './engine.mjs'
import {publicMurder} from './murder.mjs'
import {board} from './playbill.js'
import {machines,recording} from './cast-names.js'
import {machine,discharge} from './mechanical.js'

const move=(r,p,op,choice,now=200)=>change(r,p,{op,turn:r.current,choice},now)
const play=(r,p,format)=>change(r,p,{op:'switchGame',format,start:true},150)

test('first solo case always teaches the clue, then the human tries to lie',()=>{
  const {r,p}=create('ABC','You',true,100,'shoulder',true)
  play(r,p,'murder')
  const add=view(r,p,160).standins[0].name
  change(r,p,{op:'switchGame',format:'murder',start:true,add},180)
  assert.equal(r.players.length,5)
  assert.equal(view(r,p,190).show.mine.killer,false)
  move(r,p,'submit',0)
  tick(r,1500)
  const {show,turn}=view(r,p,1600)
  assert.equal(r.phase,'accuse')
  const {prop,detail}=show.clue
  assert.equal(show.claims.filter(q=>q.prop===prop).length,2)
  const suspect=show.claims.findIndex(q=>q.prop===prop&&q.label!==detail+' '+prop)
  assert.ok(suspect>0)
  change(r,p,{op:'submit',turn,choice:suspect},1700)
  assert.equal(view(r,p,1800).show.votes,undefined)
  tick(r,3000)
  assert.equal(r.phase,'verdict')
  assert.equal(view(r,p,3050).show.caught,true)
  move(r,p,'cut',null,3100)
  const card=view(r,p,3150).show.mine
  assert.ok(card.killer)
  assert.equal(card.choices.length,2)
})

test('only one of eight players gets the killer card and no ballot is exposed until the verdict',()=>{
  const {r,p}=create('CAT','Host',false,100,'murder',true)
  for(let i=1;i<8;i++)add(r,'Guest '+i,110)
  assert.throws(()=>add(r,'Ninth',120),/full/)
  const guest=r.players[1]
  move(r,p,'start')
  const cards=r.players.map(q=>view(r,q,210).show)
  assert.equal(cards.filter(t=>t.mine.killer).length,1)
  for(const t of cards){
    assert.deepEqual(publicMurder(t),publicMurder(cards[0]))
    for(const k of ['mine','killer','cards','owner','ballots','claims','votes'])assert.ok(!(k in publicMurder(t)))
  }
  const turn=r.current
  assert.throws(()=>move(r,guest,'cut'),/host/)
  for(const q of r.players)move(r,q,'submit',0)
  assert.equal(r.phase,'accuse')
  assert.throws(()=>change(r,p,{turn,op:'submit',choice:2},300),/ended/)
  assert.throws(()=>move(r,p,'submit',0),/another/)
  const suspect=cards.findIndex(t=>t.mine.killer)
  for(const [i,q] of r.players.entries()){
    const t=view(r,q,310).show
    assert.equal(t.claims.filter(c=>c.prop===t.clue.prop).length,2)
    assert.equal(t.killer,undefined)
    assert.equal(t.votes,undefined)
    move(r,q,'submit',i===suspect?(i+1)%8:suspect,320)
  }
  assert.equal(r.phase,'verdict')
  const verdict=view(r,p,330).show
  assert.equal(verdict.killer,r.players[suspect].name)
  assert.equal(verdict.votes.length,8)
  assert.ok(verdict.caught)
})

test('sealed choices, abstentions, ties and a changed cast',()=>{
  const {r,p}=create('SET','Host',false,100,'murder',true)
  const guest=add(r,'Other',110)
  add(r,'Third',115)
  move(r,p,'start')
  move(r,guest,'pass')
  assert.throws(()=>move(r,guest,'submit',0),/sealed/)
  move(r,p,'cut')
  move(r,guest,'pass')
  assert.throws(()=>move(r,guest,'pass'),/voted/)
  move(r,p,'cut')
  assert.equal(view(r,p,230).show.accused,null)
  move(r,p,'cut')
  move(r,guest,'leave')
  assert.equal(r.phase,'lobby')
  assert.equal(view(r,p,240).show,null)
})

test('Hmmm signals suspicion to every seat without revealing roles, sealing a claim or casting a vote',()=>{
  const {r,p}=create('SET','Host',false,100,'murder',true)
  const guest=add(r,'Other',110)
  add(r,'Third',115)
  move(r,p,'start')
  const invoke={op:'invoke',kind:'suspicion'}
  change(r,guest,invoke,300)
  for(const q of r.players){
    const state=view(r,q,400)
    assert.deepEqual(state.hum,{kind:'suspicion',at:300,by:guest.id})
    assert.equal(state.show.mine.submitted,false)
    const html=board(state)
    const guilty=state.show.mine.killer
    assert.match(html,guilty?/Pick a false claim/:/Claim your object/)
    assert.equal(html.includes('data-do="pass"'),guilty)
    assert.equal((html.match(/data-do="submit"/g)||[]).length,guilty?2:1)
    assert.ok(!board(state,true).includes('Private'))
    move(r,q,'submit',0,500)
  }
  assert.equal(r.phase,'accuse')
  assert.throws(()=>change(r,p,invoke,4799),/chorus/)
  change(r,p,invoke,4800)
  for(const q of r.players){
    const state=view(r,q,4900)
    assert.equal(state.hum.by,p.id)
    assert.equal(state.show.mine.submitted,false)
    assert.match(board(state),/data-do="pass"/)
    assert.equal(view(r,q,10800).hum,null)
  }
})

test('eight seats can move between every Wireframe game without rejoining',()=>{
  const {r,p}=create('BAG','Host',false,100,'murder',true)
  while(r.players.length<8)move(r,p,'bot')
  const seats=r.players.map(q=>q.id)
  assert.equal(new Set(r.players.map(q=>q.avatar)).size,8)
  assert.equal(view(r,p,125).standins.length,0)
  assert.throws(()=>play(r,r.players[1],'radio'),/host/)
  for(const format of ['murder','shoulder','jam','radio','show','mystery','murder']){
    play(r,p,format)
    tick(r,5500)
    for(const q of r.players){
      const s=view(r,q,5600)
      assert.equal(s.code,'BAG')
      assert.equal(s.format,format)
      assert.deepEqual(s.players.map(v=>v.id),seats)
      if(format==='shoulder'){
        assert.deepEqual(new Set(s.show.partners.map(v=>v.name)),new Set(machines))
        assert.ok(s.show.partners.every(v=>recording(v.name)!==v.name))
      }
    }
  }
})

test('classic hosts keep the original cast and capacity',()=>{
  const {r,p}=create('OLD','Host',false,100)
  assert.equal(view(r,p,125).standins[0].name,'Midge')
  for(let i=1;i<6;i++)add(r,'Guest '+i,130)
  assert.throws(()=>add(r,'Seventh',140),/full/)
})

test('a two-seat Wireframe game always casts both silhouettes',()=>{
  const {r,p}=create('ART','Host',true,100,'shoulder',true)
  for(let i=0;i<12;i++){
    const portraits=view(r,p,160).show.partners.map(q=>machine(q.avatar))
    assert.equal(portraits.length,2)
    assert.equal(portraits.filter(svg=>svg.includes('automaton cabinet')).length,1)
    assert.equal(portraits.filter(svg=>svg.includes('automaton gremlin')).length,1)
    play(r,p,'shoulder')
  }
})

test('each shoulder portrait is distinct and keeps the reveal out of previews',()=>{
  const portraits=machines.map((_,i)=>machine(i))
  assert.equal(new Set(portraits).size,machines.length)
  for(const [i,svg] of portraits.entries()){
    assert.match(svg,/data-mouth="jaw"/)
    assert.match(svg,/--coat:#[0-9a-f]{6}/)
    assert.match(svg,i%2?/<g class="spring">/:/<g class="pincer">/)
    assert.doesNotMatch(svg,/discharge|NaN|undefined/)
    assert.match(discharge(i),/class="discharge (fire|arc)"/)
  }
})
