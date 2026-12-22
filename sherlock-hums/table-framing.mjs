// The wireframe bust is about 45% head-width with 3% air above it.
// Coordinates are fractions of one square seat, before local mirroring.
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v))
const median=values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)]

// Use just the matte already decoded for this participant. The longest
// connected run in a scanline ignores isolated fingers and video noise.
function headOutline({width,data}){
 const step=Math.max(1,Math.round(width/80)),rows=[]
 for(let y=0;y<.83*width;y+=step){
   let start=0,best=0,center=0
   for(let x=0;x<=width;x+=step){
     if(x<width&&data[4*(y*width+x)+3]>144)continue
     if(x-start>best){best=x-start;center=(start+x)/2}
     start=x+step
   }
   if(best>.08*width)rows.push({x:center/width,y:y/width,width:best/width})
 }
 // Look upwards through the main silhouette. A raised arm at the edge
 // shouldn't move the entire camera or change the size of the head.
 const body=rows.filter(r=>r.y>=.35&&r.y<.77)
 if(body.length<6)return
 const axis=median(body.map(r=>r.x))
 const middle=rows.filter(r=>Math.abs(r.x-axis)<r.width*.5)
 const crown=middle.find((r,i)=>middle[i+3]&&middle[i+3].y-r.y<.055)
 if(!crown)return
 const band=middle.filter(r=>r.y>crown.y+.14*(1-crown.y)&&r.y<crown.y+.41*(1-crown.y))
 if(band.length<4)return
 return {x:median(band.map(r=>r.x)),y:crown.y,width:median(band.map(r=>r.width))}
}

export function frameAtTable(image,previous){
 const head=headOutline(image)
 if(!head)return previous
 // Keep a close-up full size and limit zoom on a small mask. The bottom
 // of a short camera view must still reach the table.
 const side=clamp(Math.min(head.width/.45,(1-head.y)/.96),.43,1)
 const x=clamp(head.x-side/2,0,1-side)
 const y=clamp(head.y-side*.04,0,1-side)
 const crop={x,y,side}
 if(previous){
   // Keep small movements within the seat and reframe larger ones gradually.
   for(const k of ['x','y','side']){
     const delta=crop[k]-previous[k]
     crop[k]=previous[k]+(Math.abs(delta)<.026?0:.32*delta)
   }
   crop.x=clamp(crop.x,0,1-crop.side)
   crop.y=clamp(crop.y,0,1-crop.side)
 }
 // Props use the same transform as the picture, before the self-view flip.
 crop.head={
   x:clamp((head.x-crop.x)/crop.side,0,1),
   y:clamp((head.y-crop.y)/crop.side,0,1),
   width:clamp(head.width/crop.side,.2,.61)
 }
 return crop
}

export function tableStyle({x,y,side},self){
 const scale=1/side
 const left=self?1+x*scale:-x*scale
 return {
   transformOrigin:'0 0',
   transform:'translate('+100*left+'%,'+(-100*y*scale)+'%) scale('+(self?-scale:scale)+','+scale+')',
   clipPath:'inset('+100*y+'% '+100*(1-x-side)+'% '+100*(1-y-side)+'% '+100*x+'%)'
 }
}
