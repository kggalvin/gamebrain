// Build a single closed gallery. Start with six loops of four stations.
// Removing the two facing edges and joining their ends merges two loops.
// A randomized spanning tree of these cuts visits every station exactly once.
const columns=6,rows=4,total=columns*rows
const wrap=x=>x-Math.floor(x)
const clamp=(x,lo=0,hi=1)=>Math.max(lo,Math.min(hi,x))
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t)}
const mix=(a,b,t)=>a+(b-a)*t
export function random(seed){
 let z=seed>>>0
 return ()=>{
   z=(Math.imul(z,1664525)+1013904223)>>>0
   return z/4294967296
 }
}
function circuit(rand){
 const edges=Array.from({length:total},()=>new Set())
 const join=(a,b)=>{edges[a].add(b);edges[b].add(a)}
 const split=(a,b)=>{edges[a].delete(b);edges[b].delete(a)}
 const roots=Array.from({length:total},(_,i)=>i)
 const root=a=>roots[a]===a?a:root(roots[a])
 const cuts=[]
 for(let j=0;j<rows;j+=2)for(let i=0;i<columns;i+=2){
   const a=i+j*columns
   join(a,a+1);join(a+1,a+1+columns);join(a+1+columns,a+columns);join(a+columns,a)
   if(i+2<columns)cuts.push([a,a+2,a+1,columns,1])
   if(j+2<rows)cuts.push([a,a+2*columns,a+columns,1,columns])
 }
 while(cuts.length){
   const [a,b,i,e,d]=cuts.splice(Math.floor(rand()*cuts.length),1)[0]
   if(root(a)===root(b))continue
   roots[root(a)]=root(b)
   split(i,i+e);split(i+d,i+d+e)
   join(i,i+d);join(i+e,i+d+e)
 }
 const order=[Math.floor(rand()*total)]
 while(order.length<total){
   const candidates=[...edges[order.at(-1)]].filter(q=>q!==order.at(-2))
   order.push(candidates[Math.floor(rand()*candidates.length)])
 }
 return order
}
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const lerp=(a,b,t)=>({x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)})
export function makeTrail(seed){
 const rand=random(seed)
 const nodes=circuit(rand).map(index=>({
   x:91+(index%columns)*818/(columns-1)+(rand()-.5)*29,
   y:87+Math.floor(index/columns)*466/(rows-1)+(rand()-.5)*28
 }))
 // Rounded corners keep the leading jaws and trailing abdomen on the same turn.
 const mids=nodes.map((a,i)=>lerp(a,nodes[(i+1)%total],.5))
 const points=[]
 for(const [i,p] of nodes.entries()){
   const a=mids[(i+total-1)%total],b=mids[i]
   const bend=.51+.095*rand()
   const c=lerp(a,p,bend),d=lerp(b,p,bend)
   for(let j=0;j<64;j++){
     const u=j/64,q=1-u
     const coord=k=>a[k]*q**3+3*c[k]*q*q*u+3*d[k]*q*u*u+b[k]*u**3
     points.push({x:coord('x'),y:coord('y')})
   }
 }
 // Parametrize by actual arc length. The host's lap counter now gives
 // a constant walking speed even through folds of sharply differing lengths.
 let length=0
 points.push(points[0])
 const distances=points.map((p,i)=>{
   if(i)length+=distance(p,points[i-1])
   return length
 })
 function at(lap){
   const d=wrap(lap)*length
   let a=0,b=points.length-1
   while(a+1<b){
     const mid=(a+b)>>1
     if(distances[mid]<=d)a=mid
     else b=mid
   }
   const p=points[a],q=points[b],len=distances[b]-distances[a]
   const point=lerp(p,q,(d-distances[a])/len)
   return {...point,dx:(q.x-p.x)/len,dy:(q.y-p.y)/len}
 }
 // Leave the witness letter in a solid patch of earth, clear of traffic.
 let clearance=-Infinity,letter
 for(let y=125;y<530;y+=14)for(let x=115;x<900;x+=14){
   const point={x,y}
   let nearest=Infinity
   for(let k=0;k<points.length;k+=10){
     const dx=Math.max(0,Math.abs(x-points[k].x)-42)
     const dy=Math.max(0,Math.abs(y-points[k].y)-22)
     nearest=Math.min(nearest,dx*dx+dy*dy)
   }
   const score=Math.sqrt(nearest)-distance(point,{x:500,y:320})*.03
   if(score>clearance){clearance=score;letter=point}
 }
 return {length,at,letter}
}

// Head-on walkers probe one another with antennae, move to the right,
// then stay on that side long enough for both abdomens to clear. A faster
// worker overtakes to the left. The lap crossing still controls delivery.
export function encounters(route,ants,dt){
 const laps=ants.map(a=>a.x+a.v*dt)
 const walkers=ants.map((a,i)=>{
   const dir=Math.sign(a.v)||a.facing||1
   let passing=0,overtake=0,lag=0,attention=0
   for(const [j,b] of ants.entries()){
     if(i===j)continue
     const gap=(wrap((laps[j]-laps[i])*dir+.5)-.5)*route.length
     const reverse=dir!==(Math.sign(b.v)||b.facing||1)
     if(reverse){
       const near=smooth((205-gap)/177)*smooth((377+gap)/145)
       // Hold the feelers together for a beat at the instant of contact.
       const probe=Math.exp(-((gap/108)**2))
       lag=Math.max(lag,(26-gap*.35)*probe)
       attention=Math.max(attention,probe)
       passing=Math.max(passing,near*35)
     }else{
       const rank=Math.sign(Math.abs(b.v)-Math.abs(a.v))||Math.sign(j-i)
       overtake+=rank*34*smooth((248-Math.abs(gap))/172)
     }
   }
   const lap=laps[i]-dir*lag/route.length
   const head=route.at(lap)
   const side=clamp(passing+overtake,-39,39)
   const offset=dir*(side+3.2*Math.sin(2*Math.PI*lap*13+i*2))
   const x=head.x-offset*head.dy,y=head.y+offset*head.dx
   const angle=Math.atan2(dir*head.dy,dir*head.dx)
   const bend=travel=>{
     const p=route.at(lap-dir*travel/route.length)
     return Math.atan2(head.y-p.y,head.x-p.x)
   }
   return {x,y,angle,neck:bend(58),back:bend(132),attention,
     stride:dir*lap*route.length/37*Math.PI*2+i,dir}
 })

 // At a three-way encounter, share the remaining clearance without
 // covering anybody's face. Never change the authoritative lap positions.
 const clearance=ants.length>5?68:78
 for(let pass=0;pass<4;pass++){
   for(const [i,a] of walkers.entries()){
     for(const b of walkers.slice(i+1)){
       const d=distance(a,b)
       if(d>=clearance)continue
       const k=(clearance-d)*.5
       const x=d?(a.x-b.x)*k/d:k,y=d?(a.y-b.y)*k/d:0
       a.x+=x;a.y+=y;b.x-=x;b.y-=y
     }
   }
   for(const w of walkers){w.x=clamp(w.x,44,956);w.y=clamp(w.y,44,596)}
 }
 return walkers
}
