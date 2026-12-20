import {fingertips} from './strings.mjs?v=307e5605548a'

// Marionettes has an explicit puppet count. A missed palm or a change in
// handedness must never create an actor. Keep motion separate from casting.
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function cost(a,b){
 if(!b)return 1
 const future=Math.min(85,a.at-b.at)
 return Math.min(.95,distance(a,{x:b.x+future*b.vx,y:b.y+future*b.vy}))+
   (a.label&&b.label&&a.label!==b.label?.16:0)
}
export class PuppetHands{
  two=false
  slots=[null,null]
  read(landmarks,labels=[],now=performance.now()){
    const seen=landmarks.slice(0,2).map((hand,i)=>({
      x:(hand[0].x+hand[9].x)*.5,y:(hand[0].y+hand[9].y)*.5,
      source:hand,tips:fingertips(hand),label:labels[i],at:now
    }))
    if(!seen.length)return []
    const slots=this.slots
    for(let i=0;i<2;i++)if(slots[i]&&now-slots[i].at>950)slots[i]=null
    if(seen.length===2&&distance(...seen)<.055)seen.pop()
    if(!this.two){
      if(seen.length===2&&cost(seen[1],slots[0])<cost(seen[0],slots[0]))seen.reverse()
      seen.length=1
    }
    let first=0
    if(this.two){
      const total=k=>cost(seen[0],slots[k])+(seen[1]?cost(seen[1],slots[1-k]):0)
      // A single observation always stays in its existing slot. When both
      // puppets are known, nearest-palm assignment tolerates detector reordering.
      if(!slots[0]&&slots[1])first=1
      else if(slots[0]&&slots[1]&&total(1)<total(0))first=1
      else if(seen.length===2&&slots[0]&&!slots[1]&&total(1)<total(0))first=1
    }
    seen.forEach((hand,j)=>{
      const i=first^j,prior=slots[i]
      const dt=prior?now-prior.at:Infinity
      const smooth=dt<190
      hand.vx=smooth?(hand.x-prior.x)/Math.max(32,dt):0
      hand.vy=smooth?(hand.y-prior.y)/Math.max(32,dt):0
      hand.frames=prior&&(dt<240||prior.frames>=3)?prior.frames+1:1
      if(smooth){
        hand.tips=hand.tips.map((tip,f)=>tip.map((x,k)=>{
          const old=prior.tips[f][k]
          const blend=Math.min(.88,.42+Math.abs(x-old)*6)
          return old+(x-old)*blend
        }))
      }
      slots[i]=hand
    })
    return seen.filter((hand,j)=>!(first^j)||hand.frames>=3).map(hand=>hand.source)
  }
  current(now,two=this.two){
    this.two=two
    if(!two)this.slots[1]=null
    return this.slots.map((slot,i)=>slot&&(!i||slot.frames>=3)&&now-slot.at<480?slot.tips:null)
  }
}
