import test from 'node:test'
import assert from 'node:assert/strict'
import {create,add,change,view,tick} from './engine.mjs'
import {inNest,nestIndex} from './colony.mjs'
import {help,board,file,gameTitle} from './playbill.js'

const now=10000
const room=(solo=false)=>create('ABC','Walker',solo,now,'ants',true)
const carry=(r,p,line)=>change(r,p,{op:'ant',turn:r.current,action:'carry',line},now)

test('Ant Farm opens on the track without a story and cannot change games',()=>{
 const {r,p}=room(true)
 const state=view(r,p,now)
 assert.equal(state.phase,'roam')
 assert.equal(state.players.length,4)
 assert.ok(inNest(state))
 assert.equal(gameTitle(state),'Ant Farm')
 assert.equal(board(state),'')
 assert.equal(file(state),'')
 assert.doesNotMatch(help(state.format,true),/queen|murder|alibi|hint|poison/i)
 assert.equal(state.case,null)
 assert.equal(state.show.murder,undefined)
 for(const op of ['submit','reset','switchGame','setRoom','format','pass']){
   assert.throws(()=>change(r,p,{op,format:'murder',setting:0,turn:r.current},now))
 }
 tick(r,now+26000)
 assert.deepEqual(view(r,p,now+26000).show.mine.box.mail,[])
 assert.equal(view(r,p,now+26000).phase,'roam')
})

test('Joining a running farm keeps the trail. Only the next ant gets a carried note',()=>{
 const {r,p}=room()
 const start=view(r,p,now)
 const q=add(r,'Guest',now)
 carry(r,p,'Under a leaf')
 assert.ok(!JSON.stringify(view(r,q,now)).includes('Under a leaf'))
 tick(r,now+6000)
 const after=view(r,p,now+6000)
 assert.equal(after.show.trail[0].seed,start.show.trail[0].seed)
 assert.equal(after.show.mine.box.sent,'Guest')
 const letters=view(r,q,now+6000).show.mine.box.mail
 assert.equal(letters.length,1)
 assert.equal(letters[0].line,'Under a leaf')
 const third=add(r,'Another',now+8000)
 assert.ok(!JSON.stringify(view(r,third,now+8000)).includes('Under a leaf'))
 const before=view(r,third,now+8000).show.trail
 change(r,q,{op:'leave'},now+8000)
 const current=view(r,third,now+8000)
 assert.deepEqual(current.show.trail,[before[0],before[2]])
 assert.deepEqual(current.players.map(q=>q.id),[p.id,third.id])
 change(r,third,{op:'ant',action:'turn',turn:r.current},now+8000)
 const reversed=view(r,third,now+8000).show.trail
 assert.equal(reversed[1].v,-before[2].v)
 change(r,p,{op:'settings',setting:'lock',on:true},now+8000)
 assert.throws(()=>add(r,'Closed',now+8000))
})

test('Host can add and remove silent bots while the walker stays on the same track',()=>{
 const {r,p}=room()
 for(let i=0;i<7;i++)change(r,p,{op:'bot'},now)
 assert.throws(()=>change(r,p,{op:'bot'},now))
 assert.throws(()=>add(r,'Ninth',now))
 const {players,show}=view(r,p,now)
 assert.equal(players.length,8)
 for(const guest of players.slice(1))change(r,p,{op:'remove',id:guest.id},now+900)
 const single=view(r,p,now+900)
 assert.equal(single.show.trail.length,1)
 assert.equal(single.show.trail[0].seed,show.trail[0].seed)
 assert.equal(single.phase,'roam')
})

test('The Sherlock nest still plays The Queen Is Dead',()=>{
 const {r,p}=create('ABC','Reader',true,now,'murder',true)
 change(r,p,{op:'setRoom',setting:nestIndex},now)
 const state=view(r,p,now)
 assert.equal(state.phase,'alibi')
 assert.ok(state.show.murder)
 assert.ok(inNest(state))
 assert.equal(gameTitle(state),'The Queen Is Dead')
 assert.match(board(state),/alibi/i)
 tick(r,now+6000)
 assert.ok(view(r,p,now+6000).show.mine.box.mail.length)
})
