// Two local print processes for the same set of stages. The fixed paper layers
// are cached. Camera fragments are composited separately and never cached.
const cream='#fff4d9',carbon='#131118',pink='#ff478c',yellow='#e4fc35'
const magenta='#ff4074',indigo='#19103b',mint='#55e9d2'
const sources=['telescope','window','light','train','telescope','heath',
               'window','train','light','heath','window','telescope']
const spot=['#ff589b','#ff6763','#dcfb3a','#b897ff','#60afff','#5766ff',
            '#ff683a','#ff7045','#87da88','#bc8eff','#fa4668','#ffc537']
const photos=new Map()
const tau=2*Math.PI
let cache
export function inks(look,base){
 if(look==='night')return [indigo,cream,'#ff6b45',mint,'#8f77c5']
 return base
}
function photo(name){
 if(!photos.has(name)){
   const image=new Image()
   image.src=new URL('../'+name+'.jpg',import.meta.url)
   photos.set(name,image)
 }
 return photos.get(name)
}
// Ragged paper fibres stay still even while the camera image changes.
function torn(points,depth=2.7){
 const p=new Path2D()
 p.moveTo(...points[0])
 points.forEach(([x,y],i)=>{
   const [u,v]=points[(i+1)%points.length]
   const n=Math.ceil(Math.hypot(u-x,v-y)/5)
   for(let k=1;k<n;k++){
     const r=depth*(Math.sin(k*26.14+i)+.45*Math.cos(k*2.65-i))
     p.lineTo(x+(u-x)*k/n+r,y+(v-y)*k/n+.75*r)
   }
   p.lineTo(u,v)
 })
 p.closePath()
 return p
}
function paste(g,path,bg,paper,draw){
 g.save()
 g.translate(5,8);g.fillStyle=carbon;g.fill(path)
 g.translate(-5,-8);g.strokeStyle=paper;g.lineWidth=10;g.stroke(path)
 g.fillStyle=bg;g.fill(path);g.clip(path)
 draw()
 g.restore()
}
function sheet(id,night,wash){
 const base=photo(sources[id]),insert=photo(night?'telescope':'heath')
 const key=[id,night,wash,base.naturalWidth,insert.naturalWidth].join('-')
 if(cache?.key===key)return cache.image
 const image=document.createElement('canvas')
 image.width=1000;image.height=600
 const g=image.getContext('2d'),color=spot[id]
 const paper=night?indigo:cream
 const ink=night?mint:color,accent=night?magenta:yellow
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function tint(pic,x,y,w,h,dye,offset=.08){
   if(!pic.naturalWidth)return
   const a=pic.naturalWidth,b=pic.naturalHeight
   g.save()
   g.filter=night?'grayscale(1) invert(1) contrast(1.6)':'grayscale(1) contrast(1.5)'
   g.drawImage(pic,offset*a,offset*b,a*(1-2*offset),b*(1-2*offset),x,y,w,h)
   g.filter='none'
   g.globalCompositeOperation='multiply';rect(x,y,w,h,dye)
   g.restore()
 }
 function disc(x,y,r,fill){
   g.beginPath();g.arc(x,y,r,0,tau);g.fillStyle=fill;g.fill()
 }
 function bend(x,y,a,draw){
   g.save();g.translate(x,y);g.rotate(a);draw();g.restore()
 }
 function screen(x,y,r,c){
   g.save()
   g.beginPath();g.arc(x,y,r,0,tau);g.clip()
   for(let b=-r;b<r;b+=8){
     for(let a=-r;a<r;a+=8)disc(x+a,y+b,1.95+1.6*a/r,c)
   }
   g.restore()
 }
 function radial(x,y,r,c){
   g.save();g.translate(x,y)
   for(let i=0;i<48;i++){
     g.rotate(tau/48);g.beginPath()
     g.moveTo(0,0);g.lineTo(r,-r*.031);g.lineTo(r,r*.031)
     g.fillStyle=c;g.fill()
   }
   g.restore()
 }
 if(night){
   rect(0,0,1000,600,paper)
   const moon=[.7,.35,.22,.78][id%4]*1000
   disc(moon,232,297,'#3c1d85');screen(moon,232,298,ink)
   // Expose a contact sheet through three slits at different magnifications.
   for(const [j,x] of [0,374,720].entries()){
     const y=(id+j)%2?-80:392
     bend(x,y,-.12,()=>{
       paste(g,torn([[-65,-20],[292,0],[310,242],[172,221],[-50,283]]),indigo,magenta,
         ()=>tint(j===1?insert:base,-70,-30,415,338,j===1?magenta:ink,.07+j*.05))
     })
   }
   for(let i=0;i<6;i++)bend(0,250+i*11,-.41,()=>rect(-12,0,900,2,accent))
   bend(900,528,.1,()=>{
     disc(0,0,143,magenta);radial(0,0,140,indigo);disc(0,0,43,cream)
   })
 }else if(id===3||id===8){
   // Repeated film frames form a registration grid for memory exercises.
   rect(0,0,1000,600,color)
   for(let j=0;j<5;j++){
     const x=200*j
     bend(x,j%2?25:-15,j%2?-.035:.035,()=>{
       paste(g,torn([[0,-43],[188,-43],[195,665],[4,655]]),cream,cream,
         ()=>tint(base,-380+64*j,-40,790,710,j%2?cream:ink))
     })
     for(let k=0;k<4;k++)rect(x+7+k*51,22,29,14,carbon)
   }
 }else if(id===5||id===6){
   // Fold a photograph across its own horizon.
   for(let side of [1,-1]){
     g.save();g.translate(500,300);g.scale(side,1)
     tint(base,0,-300,530,610,ink)
     screen(0,0,242,carbon)
     paste(g,torn([[0,-280],[527,-363],[505,-170],[125,-55]]),cream,cream,
       ()=>tint(insert,0,-350,540,360,accent))
     g.restore()
   }
 }else if(id===4||id===7||id===9){
   // A paper wheel sits behind the joint, rhythm and gesture scores.
   rect(0,0,1000,600,color)
   const x=id===4?230:id===7?840:480,y=id===9?315:153
   radial(x,y,1040,carbon)
   disc(x,y,247,cream)
   screen(x,y,243,carbon)
   bend(500,360,id===7?0:id===9?.4:-.33,()=>{
     const cut=torn([[-734,-147],[636,-187],[653,-162],[653,74],[-700,82]])
     paste(g,cut,cream,accent,()=>tint(base,-745,-520,1400,908,cream))
   })
 }else{
   rect(0,0,1000,600,paper)
   disc(854,79,289,ink)
   radial(854,79,287,carbon)
   screen(719,540,277,ink)
   bend(0,0,-.14+(id%4)*.08,()=>{
     const cut=torn([[-80,-72],[350,-72],[298,152],[332,172],[222,429],[20,640],[-93,650]])
     paste(g,cut,ink,cream,()=>tint(base,-170,-85,850,751,id%2?cream:ink))
   })
   const rip=torn([[-25,620],[-25,470],[130,404],[165,410],[272,339],[501,640]])
   paste(g,rip,color,cream,()=>tint(insert,-28,304,550,367,accent))
   bend(838,438,.17,()=>{
     paste(g,torn([[-67,-109],[213,-218],[238,234],[-26,192],[-11,52]]),cream,ink,
       ()=>tint(base,-314,-226,577,494,cream,.145))
   })
   bend(100,25,-.16,()=>{
     rect(-96,0,254,31,accent)
     for(let k=0;k<14;k++)rect(-77+k*14,14,2,k%5?6:12,carbon)
   })
 }
 if(wash){
   // Leave a quiet field behind small game targets.
   g.globalAlpha=night?.69:id===8?.5:.71
   rect(0,0,1000,600,wash)
   g.globalAlpha=1
 }
 // Dry black and unprinted specks, seeded so the sheet does not flicker.
 let seed=19+id
 const noise=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 for(let j=0;j<18000;j++){
   g.globalAlpha=.025+noise()*.105
   rect(noise()*1000,noise()*600,.7+noise()*1.8,.45+noise(),j%2?cream:carbon)
 }
 g.globalAlpha=1
 cache={key,image}
 return image
}

const strip=torn([[-115,-70],[114,-63],[105,-31],[111,-4],[114,74],[16,62],[-107,68]])
export function spread(g,id,look,paper,videos,grade,owner){
 const night=look==='night'
 const wash=[0,1,2,11].includes(id)?null:paper
 g.drawImage(sheet(id,night,wash),0,0)
 const roll=videos.filter(v=>v?.readyState>=2&&v.videoWidth&&v.srcObject?.getVideoTracks().length)
 if(!roll.length)return
 // The outer edge takes a live offcut. Full, uncropped feeds stay below the score.
 const left=night||id%2===1,x=left?103:902,y=left?131:109
 const video=roll[owner%roll.length]
 g.save()
 g.translate(x,y);g.rotate(left?-.14:.19)
 if(wash)g.globalAlpha=.54
 paste(g,strip,night?indigo:cream,night?mint:cream,()=>{
   g.scale(-1,1)
   g.filter=grade
   g.drawImage(video,-136,-86,272,172)
   g.filter='none'
   g.globalCompositeOperation='multiply'
   g.fillStyle=night?mint:spot[id];g.fillRect(-124,-84,252,169)
 })
 g.restore()
}

