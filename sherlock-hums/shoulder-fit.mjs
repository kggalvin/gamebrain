// Work in unmirrored camera coordinates. A low resolution scan of the alpha
// channel is enough to locate the neck-to-shoulder step on each side.
const n=96
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi))
const mid=(a,b,c)=>a+b+c-Math.min(a,b,c)-Math.max(a,b,c)

export function shoulders({data,width:w,height=w}){
 const edges=[[],[]],spans=[]
 for(let row=0;row<n;row++){
   const y=Math.floor((row+.5)*height/n)
   let start=0,l=0,r=0
   // A separate hand or sleeve shouldn't extend the head to the frame edge.
   for(let col=0;col<n;col++){
     const x=Math.floor((col+.5)*w/n)
     if(data[(y*w+x)*4+3]<135)start=col+1
     else if(col+1-start>r-l){l=start;r=col+1}
   }
   edges[0].push(l);edges[1].push(r);spans.push(r-l)
 }
 const bottom=spans.findLastIndex(w=>w>=12)
 if(bottom<18)return null
 // Estimate the trunk from several rows, ignoring a raised arm or a bad row.
 const widths=spans.slice(Math.floor(bottom*.71),bottom+1).sort((a,b)=>a-b)
 let width=widths[Math.floor(widths.length*.69)]
 let body=spans.lastIndexOf(width)
 // Sometimes crossed arms leave just a fragment of the torso in the mask.
 // Fall back to a broad continuous band instead of perching both feet on a wrist.
 let broad=0,row=0
 for(let i=2;i<bottom-1;i++){
   const span=Math.min(spans[i-2],spans[i-1],spans[i],spans[i+1],spans[i+2])
   if(span>broad){broad=span;row=i}
 }
 const partial=bottom<n*.88&&broad>width*1.35
 if(partial){body=row;width=broad}
 if(width<15)return null
 const top=spans.findIndex(w=>w>=width*.31)
 if(top<0||bottom-top<width*.31||top===0&&width>92&&spans[3]>88)return null
 const center=(edges[0][body]+edges[1][body])/2
 const radius=Math.max(2,Math.round(width*.095))
 const lo=Math.round(top+width*.34),hi=bottom-2
 const slope=(edge,sign)=>{
   if(partial)return null
   const target=center+sign*width*.33
   const at=y=>mid(edge[y-1],edge[y],edge[y+1])
   let best=0,ledge=null
   for(let y=lo;y<=hi;y++){
     const before=y-radius,after=Math.min(bottom-1,y+radius)
     if(spans[before]<width*.2||spans[after]<width*.48)continue
     // Reward a sustained outward flare, close to the expected collar line.
     const reach=sign*(at(after)-center)/width
     if(reach<.22)continue
     const gain=sign*(at(after)-at(before))/width
     const score=gain-.27*Math.abs((y-top)/width-.63)-.24*Math.abs(reach-.4)
     if(score>best&&gain>.085){
       best=score
       const x=clamp((at(before)+2*at(after))/3,target-width*.09,target+width*.09)
       let row=before
       while(row<after&&sign*(at(row)-x)<0)row++
       ledge={x:x/n,y:row/n}
     }
   }
   return ledge
 }
 let left=slope(edges[0],-1),right=slope(edges[1],1)
 // One shoulder can be hidden by hair, a raised arm or the edge of the crop.
 const level=Math.min(bottom,top+width*.65)/n
 if(left&&right&&Math.abs(left.y-right.y)>width*.32/n){
   if(Math.abs(left.y-level)>Math.abs(right.y-level))left=null
   else right=null
 }
 left??={x:(center-.33*width)/n,y:right?.y??level}
 right??={x:(center+.33*width)/n,y:left.y}
 return {left,right,width:width/n}
}

// Follow large movements promptly, but suppress small changes in mask edges.
// A brief loss of the mask is common when someone gestures or turns away.
export function follow(previous,frame,now){
 const goal=frame&&shoulders(frame)
 if(!goal)return previous&&now-previous.at<340?previous:null
 const next={...goal,at:now}
 if(!previous||now-previous.at>=340)return next
 const blend=(a,b)=>{
   const d=Math.abs(a-b)
   if(d<.006)return a
   const weight=clamp(d*9,.22,.94)
   return b+(a-b)*Math.pow(1-weight,(now-previous.at)/65)
 }
 for(const side of ['left','right']){
   for(const axis of ['x','y'])next[side][axis]=blend(previous[side][axis],goal[side][axis])
 }
 next.width=blend(previous.width,goal.width)
 return next
}

// Project the square portrait back through the displayed video crop. The
// original edition uses object-fit:cover. The parlour shows the whole matte.
export function perch(pose,left,self,w,h,diameter,wire,aspect=1){
 const a=pose[left!==self?'left':'right']
 const vw=Math.max(w,h*aspect),vh=vw/aspect
 const square=Math.min(vw,vh)
 const x=w/2+(self ? .5-a.x : a.x-.5)*square
 const y=(h-vh)/2+(vh-square)*.35+a.y*square
 const d=Math.min(diameter,Math.max(diameter*.58,square*pose.width*.405))
 const feet=wire ? .36 : .29
 return [clamp(x,d*.48,w-d*.48),clamp(y-feet*d,d*.5,h-d*.5),d]
}
