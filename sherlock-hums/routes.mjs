import {fingertips,valid} from './strings.mjs?v=307e5605548a'

// Every browser sees slots 1,2 on the left and slots 3,4 on the right.
// Keep a gap when a hand disappears so manual connections never change hands.
export const empty=()=>[null,null]
export const validHands=h=>Array.isArray(h)&&h.length===2&&h.every(a=>a===null||valid(a))
export const pairNames=['13','14','23','24','12','34']
export const presets=['pairs','split','reverse','custom']
export const defaults=()=>({mode:'pairs',swap:false,picks:Array(5).fill('auto')})
export const validRule=r=>!!r&&presets.includes(r.mode)&&typeof r.swap==='boolean'&&
 Array.isArray(r.picks)&&r.picks.length===5&&r.picks.every(k=>k==='auto'||k==='off'||pairNames.includes(k))

export class Hands{
 slots=empty()
 read(landmarks,labels=[],now=performance.now()){
   const prev=this.slots.map(h=>h&&now-h.at<750?h:null)
   const hands=landmarks.slice(0,2).map((h,i)=>{
     const x=(h[0].x+h[9].x)/2,y=(h[0].y+h[9].y)/2
     return {tips:fingertips(h),x,y,label:labels[i],at:now}
   })
   // Choose the lowest combined error across BOTH hands. A detector can
   // report the same hands in a different order from frame to frame.
   function cost(h,old){
     if(!old)return .46
     const ahead=Math.min(100,now-old.at)
     const distance=Math.hypot(h.x-old.x-old.vx*ahead,h.y-old.y-old.vy*ahead)
     return distance+(h.label&&old.label&&h.label!==old.label?.42:0)
   }
   let first=0
   if(!prev[0]&&!prev[1]){
     if(hands.length===2&&hands[0].y>hands[1].y)first=1
   }else if(hands.length){
     const err=i=>cost(hands[0],prev[i])+(hands[1]?cost(hands[1],prev[1-i]):0)
     if(err(1)<err(0))first=1
   }
   hands.forEach((h,j)=>{
     const i=j^first,old=prev[i]
     const dt=old?Math.max(30,now-old.at):Infinity
     h.vx=old&&dt<200?(h.x-old.x)/dt:0
     h.vy=old&&dt<200?(h.y-old.y)/dt:0
     prev[i]=h
   })
   this.slots=prev
   return this.current(now)
 }
 current(now){return this.slots.map(h=>h&&now-h.at<240?h.tips:null)}
}

// Links use [hand, finger, hand, finger]. Each color can sound twice.
export function routes(hands,rule){
 const live=i=>!!hands[i]
 const a=[0,1].filter(live),b=[2,3].filter(live)
 const out=[]
 const connect=(i,j,f,g=f)=>{if(live(i)&&live(j))out.push([i,f,j,g])}
 for(let f=0;f<5;f++){
   const pick=rule.mode==='custom'?rule.picks[f]:'auto'
   if(pick==='off')continue
   if(pick!=='auto'){connect(+pick[0]-1,+pick[1]-1,f);continue}
   if(!a.length||!b.length)continue
   const split=rule.mode==='split'&&a.length+b.length>=3
   if(split&&f===2){
     if(a.length===2)connect(0,1,f)
     if(b.length===2)connect(2,3,f)
     continue
   }
   const cross=Number(rule.swap!==!!(split&&f>2))
   const n=split?Math.min(a.length,b.length):Math.max(a.length,b.length)
   for(let k=0;k<n;k++){
     const l=a[(b.length===1?k^cross:k)%a.length],r=b[(k^cross)%b.length]
     connect(l,r,f,rule.mode==='reverse'?4-f:f)
   }
 }
 return out
}
