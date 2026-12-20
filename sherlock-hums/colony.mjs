// The host advances a continuous lap counter per ant. An integer change
// in the relative lap means they met, even if two polls were far apart.
import {roomIndex,stories} from './scenes.mjs?v=307e5605548a'
export const nestIndex=Number(Object.keys(stories).find(i=>stories[i].set==='nest'))
export const inNest=r=>r.format==='ants'||r.format==='murder'&&stories[roomIndex(r)]?.set==='nest'
const crew=r=>r.players.filter(p=>!p.gone)
// Ant Farm uses the same track and private mailboxes as the Sherlock case.
// It has no rounds, story, inventory or scoring. People may join mid-walk.
export function begin(r,now){
 r.setting=nestIndex;r.phase='roam';r.current='roam';r.since=now
 r.take={ants:true};r.props={}
 startTrail(r,now)
}
export const tick=(r,now)=>walk(r,now)
export function view(r,p,now){
 const {trail,box}=trailView(r,p,now)
 return {ants:true,trail,mine:{box}}
}
function ant(id,x,i){
 return {id,x,v:(i%2?-1:1)*(1+.071*i)/22000,mail:[],next:'',sent:'',touch:0}
}
export function enter(r,p,now){
 tick(r,now)
 // Start halfway along the largest gap, going against the nearest neighbour.
 const ants=r.colony.ants
 const sorted=ants.map(({x,v})=>({x:x-Math.floor(x),v})).sort((a,b)=>a.x-b.x)
 let gap=-1,start
 sorted.forEach((a,i)=>{
   const length=(sorted[i+1]?.x??(sorted[0].x+1))-a.x
   if(length>gap){gap=length;start=a}
 })
 const newcomer=ant(p.id,start.x+gap/2,ants.length)
 newcomer.v=-Math.sign(start.v)*Math.abs(newcomer.v)
 ants.push(newcomer)
}
export function startTrail(r,now){
 delete r.colony
 if(!inNest(r)||!(r.take?.murder||r.take?.ants)||r.take.finished)return
 const cast=crew(r)
 r.colony={time:r.paused||now,seed:crypto.getRandomValues(new Uint32Array(1))[0],ants:cast.map((p,i)=>ant(p.id,i/cast.length,i))}
}
const scent=['There was sugar on the queen’s tongue.','The guard changed shifts early.','The royal nursery was locked from outside.','The honeydew smelled bitter.','Follow the missing worker.','Someone erased the scent trail.','I counted one extra egg.','Nobody checked the roots.']
export function walk(r,now,claim){
 const c=r.colony
 if(!c||r.take?.finished||r.paused||!inNest(r))return false
 const {ants}=c,dt=Math.min(30000,Math.max(0,now-c.time)),meets=[]
 for(const [i,a] of ants.entries())for(const b of ants.slice(i+1)){
   const d=a.x-b.x,v=a.v-b.v
   if(!v)continue
   for(let t=((v>0?Math.floor(d)+1:Math.ceil(d)-1)-d)/v;t<=dt;t+=1/Math.abs(v))meets.push({a,b,t})
 }
 function give(a,b,at){
   const other=crew(r).find(p=>p.id===b.id),player=crew(r).find(p=>p.id===a.id)
   const line=a.next||(r.take.ants?'':claim(a.id)||scent[(ants.indexOf(a)+a.touch)%scent.length])
   if(a.next){a.next='';a.sent=other.name}
   if(line){
     b.mail.unshift({from:player.name,line,at})
     b.mail.length=Math.min(5,b.mail.length)
   }
   a.touch++;a.last=at
 }
 for(const {a,b,t} of meets.sort((a,b)=>a.t-b.t)){
   const at=now-dt+t
   give(a,b,at);give(b,a,at)
 }
 for(const a of ants)a.x+=dt*a.v
 c.time=now
 return dt>0
}
export function carry(r,p,b){
 const ant=r.colony?.ants.find(a=>a.id===p.id)
 if(!ant||!inNest(r)||r.take.finished||r.paused)throw Error('The trail is closed.')
 if(b.action==='turn')ant.v=-ant.v
 else if(b.action==='carry'&&typeof b.line==='string'&&b.line.trim()){
   ant.next=b.line.trim().slice(0,96);ant.sent=''
 }else throw Error('Write a note for the next ant.')
}
export function trailView(r,p,now){
 if(!r.colony||!inNest(r))return null
 const {time,ants,seed}=r.colony,me=ants.find(a=>a.id===p.id)
 return {trail:ants.map(({x,v,last},i)=>({seed:i?undefined:seed,facing:Math.sign(v),x:r.take.finished?x:x+v*((r.paused||now)-time),v:r.paused||r.take.finished?0:v,last})),
   box:{mail:me.mail,next:me.next,sent:me.sent}}
}
