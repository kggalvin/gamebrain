import {test} from 'node:test'
import assert from 'node:assert/strict'
import {book,fresh,tick,visible,action,role,verbs,loop} from './lab/repertoire.mjs'
import {cards,reply} from './lab/improv-cards.mjs'
function make(game,n=1){
 const s=fresh(game,n)
 const rows=Array.from({length:n},()=>({p:[.5,.5],seen:true}))
 const run=(n=1)=>{for(let j=0;j<n;j++)tick(s,rows,.05)}
 const send=(type,value,i=role(s))=>action(s,rows,i,type,value)
 return {s,rows,run,send}
}
test('The five-person specimen gives each seat a distinct cue',()=>{
 const {s,rows,run}=make(0,5)
 const actors=new Set()
 for(let j=0;j<5;j++){
   actors.add(role(s));rows[role(s)][verbs[s.k]]=true;run(53);assert.equal(s.turn,j);for(let t=0;t<20&&s.turn===j;t++)run()
 }
 assert.equal(actors.size,5);assert.equal(s.points,5);assert.ok(s.awake);assert.ok(!s.over)
})
test('Twin opposites and the blinking witness use different simultaneous constraints',()=>{
 const {s,rows,run}=make(1,2)
 rows[0].jaw=rows[1].jaw=true;run(14);assert.equal(s.points,0)
 rows[1].jaw=false;run(14);assert.equal(s.points,1)
 const thief=make(2,2)
 thief.rows[0].pinch=true;thief.run(31);assert.equal(thief.s.points,0)
 thief.rows[1].blink=true;thief.run(32);assert.equal(thief.s.points,1)
})
test('A three-stamp memory passes to the next reader, then swaps',()=>{
 const {s,rows,send}=make(3,2)
 for(let k=0;k<3;k++){rows[0].p=[.2+k*.25,.4];send('stamp')}
 assert.equal(role(s),1)
 send('stamp',null,0);assert.equal(s.step,0)
 for(let k=0;k<3;k++){rows[1].p=[.2+k*.25,.4];send('stamp')}
 assert.equal(s.points,1);assert.equal(s.stamps.length,0);assert.equal(role(s),1)
})
test('Pose, portal and tracing respond to live or simulated coordinates',()=>{
 const pose=make(4);pose.rows[0].pose=[null,pose.s.target];pose.run(8);assert.equal(pose.s.points,1)
 const portal=make(5);portal.rows[0].p=portal.s.target;portal.run(56);assert.equal(portal.s.points,1)
 const pen=make(9,3)
 for(let i=0;i<60;i++){pen.rows[role(pen.s)].p=loop(i/60*2*Math.PI);pen.run()}
 assert.equal(pen.s.ink,60);assert.equal(pen.s.points,6);assert.equal(pen.s.over,true)
})
test('Shutters commit once in private, reveal together and reset',()=>{
 const {s,send,run}=make(6,3);s.k=1
 send('choice',1,0);send('choice',0,0)
 assert.deepEqual(visible(s).ready,[0]);assert.ok(!('choices' in visible(s)))
 send('choice',0,1);send('choice',0,2);assert.deepEqual(s.result,[1,0,0])
 run(33);assert.equal(s.points,1);assert.equal(s.result,null)
})
test('Beat window, altered print, composite target and catalogue',()=>{
 const rhythm=make(7);rhythm.run(48);rhythm.send('beat');assert.equal(rhythm.s.points,1)
 const game=make(8);game.run();const a=visible(game.s)
 game.run(74);const b=visible(game.s)
 assert.equal(a.marks.filter((q,i)=>b.marks[i]!==q).length,1);assert.ok(!('k'in b))
 game.send('guess',game.s.k);assert.equal(game.s.points,1)
 const reg=make(10,4)
 reg.rows.forEach(p=>p.p=reg.s.target)
 reg.run(16);assert.equal(reg.s.points,1)
 assert.equal(new Set(book.map(q=>q.id)).size,12)
 assert.equal(new Set(cards.map(q=>q.name)).size,48)
 assert.equal(cards.filter(c=>c.tradition==='Team challenges').length,12)
 for(const c of cards){
   assert.ok(c.play.length<=360&&c.solo.length<=360&&c.min>=2&&c.min<=5)
   assert.ok(reply(c,0,'')?.length)
 }
 assert.ok(cards.every(c=>c.play&&c.solo&&reply(c,1,'Who is at the door?')))
})

test('The assembly opens a shared performance after five timed cuts',()=>{
 const {s,send,run}=make(0,2)
 for(let j=0;j<5;j++){
   send('pose',s.k);assert.equal(s.turn,j)
   run(62);send('pose',s.k,1-role(s));assert.equal(s.turn,j)
   send('pose',s.k);assert.equal(s.turn,j+1)
 }
 send('move',[-1,.3]);send('move',[5,NaN]);assert.deepEqual(s.center,[0,.3])
 send('act',3);send('act',5);assert.equal(s.act,3)
 run(45);assert.equal(s.act,null)
})
