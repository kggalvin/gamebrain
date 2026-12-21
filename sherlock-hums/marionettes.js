import {session} from './hand-room.js?v=doll2'
import {Puppet,figure} from './marionette.mjs?v=307e5605548a'
import {names,drawCreature} from './menagerie.mjs?v=307e5605548a'
import {PuppetHands} from './puppet-hands.mjs?v=doll3'
import {clamp,flip,inks} from './strings.mjs?v=307e5605548a'

const $=id=>document.getElementById(id)
const stage=$('stage'),g=$('wires').getContext('2d')
const dyes=[
 ['#ff3763','#2831c6','#ffe740','#fff7e5','#180928'],
 ['#d44819','#126260','#e5a64c','#fff4cb','#261629'],
 ['#a5ff47','#a940fc','#00ecdd','#f1fbff','#0d0c24'],
 ['#4f4f4f','#888888','#bbbaba','#ffffff','#0a0a0a']
]
const actors=[],reversed=[]
let drag,previous=0,sent=0,partner=[1,10],cast=[0,5],mirror=false
const costumes=[...names,'Bird mask','Moon surveyor']
function drawn(side,two){
 return [0,1].map(i=>{
   if(i&&!two)return null
   const center=two?(i?.386:.134):.26
   const points=[[-.161,.43],[-.076,.604],[0,.664],[.069,.614],[.146,.494]]
   const hand=points.map(([x,y])=>[center+x*(two?.71:1),y])
   return side==='left'?hand:flip(hand)
 })
}
const room=session({
 label:'marionettes-2',Tracker:PuppetHands,solo:'Solo',localFirst:true,reset(){drag=null},
 cast(ids){
   if(Array.isArray(ids)&&ids.length===2&&ids.every(i=>Number.isInteger(i)&&costumes[i]))partner=ids
 }
},null,drawn)
for(const [i,select] of [...document.querySelectorAll('.role')].entries()){
 costumes.forEach((name,id)=>select.add(new Option(name,id)))
 select.value=(i<2?cast:partner)[i%2]
 select.onchange=()=>{(i<2?cast:partner)[i%2]=Number(select.value)}
}
$('oneHand').onclick=()=>{if(room.two)room.paper(false)}
$('extra').onclick=()=>{if(!room.two)room.paper(true)}
$('echo').onclick=()=>{mirror=!mirror;$('echo').setAttribute('aria-pressed',mirror);$('echo').textContent=mirror?'Mirror on':'Mirror off'}
$('palette').onchange=()=>{
 const [a,b,c,p,k]=dyes[+$('palette').value]
 for(const [name,v] of Object.entries({a,b,c,p,k}))document.body.style.setProperty('--'+name,v)
}
const point=e=>{
 const r=stage.getBoundingClientRect()
 return [(e.clientX-r.x)/r.width,(e.clientY-r.y)/r.height*1200/425]
}
stage.onpointerdown=e=>{
 if(e.button!==0||!e.isPrimary)return
 if(room.read(performance.now()).liveCam)return
 const [x,y]=point(e)
 let best=Infinity
 room.local.forEach((hand,j)=>hand?.forEach(([a,b],i)=>{
   const d=Math.hypot(a-x,(b-y)*.425)
   if(d<best){
     best=d
     drag={hand,j,i:d<.043?i:-1,x,y}
   }
 }))
 if(drag)stage.setPointerCapture(e.pointerId)
}
stage.onpointermove=e=>{
 if(!drag||!e.isPrimary)return
 const {x,y,i,j,hand}=drag,[a,b]=point(e)
 room.local[j]=hand.map(([u,v],f)=>i<0||i===f?[clamp(u+a-x,.014,.986),clamp(v+b-y,.055,.955)]:[u,v])
}
stage.onlostpointercapture=stage.onpointercancel=()=>{drag=null}
function circle(x,y,r,color){
 g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()
}
function stroke(x,y,u,v,color,w){
 g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=color;g.lineWidth=w;g.stroke()
}
function paper(tips,color,num,shade){
 const [a,b,c,p,k]=shade,x=tips.reduce((n,t)=>n+t[0]/5,0),y=tips[2][1]-127
 const sign=tips[0][0]<tips[4][0]?1:-1
 g.save()
 g.lineCap='round'
 const bases=[[-87,-37],[-52,2],[0,12],[49,3],[89,-15]]
 for(const out of [true,false]){
   const fill=out?k:color,extra=out?8:0
   stroke(x,-90,x,y-50,fill,117+extra)
   stroke(x-52,y-50,x+52,y-50,fill,107+extra)
   tips.forEach(([u,v],i)=>{
     const [dx,dy]=bases[i]
     stroke(x+sign*dx*.69,y-49,x+sign*dx,y+dy,fill,43+extra)
     stroke(x+sign*dx,y+dy,u,v,fill,(i===0?45:38)+extra)
   })
 }
 for(let i=-5;i<=5;i++)stroke(x+i*10,-1,x+i*8,y-87,p,1.3)
 tips.forEach(([u,v],i)=>{
   const [dx,dy]=bases[i],X=x+sign*dx,Y=y+dy
   stroke(X,Y,u,v,k,2)
   for(let n=0;n<3;n++){circle(X+(u-X)*n*.32,Y+(v-Y)*n*.32,6,k);circle(X+(u-X)*n*.32,Y+(v-Y)*n*.32,3,p)}
 })
 circle(x,y-43,30,p)
 g.textAlign='center';g.fillStyle=k;g.font='bold 38px Georgia';g.fillText(num,x,y-30)
 g.restore()
}
// The camera is square. Move each hand along the entire proscenium,
// keeping the skin and the five tips at the same undistorted scale.
// When two hands share a feed, divide their matte at the perpendicular
// bisector between fingertip centroids, including vertical crossings.
function project(hands,j,side){
 const tips=hands[j]
 if(!tips)return
 const video=$(side).querySelector('video')
 const center=h=>h.reduce(([x,y],[u,v])=>[x+u/5,y+v/5],[0,0])
 const [x,y]=center(tips),dx=575*x
 if(video.readyState>=2){
   g.save()
   g.translate(dx,0);g.scale(425,425)
   if(hands[j^1]){
     const [u,v]=center(hands[j^1])
     g.save()
     g.translate((x+u)/2,(y+v)/2);g.rotate(Math.atan2(v-y,u-x))
     g.beginPath();g.rect(-2,-2,2,4)
     g.restore();g.clip()
   }
   g.globalCompositeOperation='multiply'
   if(document.body.classList.contains('mono'))g.filter='grayscale(1)'
   g.translate(1,0);g.scale(-1,1)
   g.drawImage(video,0,0,1,1);g.restore()
 }
 return tips.map(([u,v])=>[u*425+dx,v*425])
}
function floor([a,b,c,p,k]){
 g.fillStyle=p;g.fillRect(0,425,1000,775)
 g.fillStyle=k
 for(let i=-40;i<40;i+=2){
   g.beginPath()
   g.moveTo(500+14*i,1120);g.lineTo(500+26*i,1200);g.lineTo(526+26*i,1200);g.lineTo(514+14*i,1120);g.fill()
 }
 g.fillRect(0,1120,1000,3)
 for(let j=0;j<2;j++){
   g.save()
   if(j){g.translate(1000,0);g.scale(-1,1)}
   for(let i=17;i>0;i--){
     g.fillStyle=i%2?k:(j?a:b)
     g.beginPath();g.moveTo(0,425);g.lineTo(i*10,425)
     g.bezierCurveTo(i*2,563,i*2,703,0,1015);g.fill()
   }
   g.restore()
 }
}
function draw(now){
 const dt=Math.min(.08,(now-previous)/1000);previous=now
 const {local,liveCam,side,other,drawing}=room.read(now)
 if(room.paired&&now-sent>33){room.send({hands:local,cast,drawing:!liveCam});sent=now}
 const right=side==='right',second=room.paired?other:mirror?local.map(h=>h&&flip(h)):[null,null]
 const hands=right?[...second,...local]:[...local,...second],ids=right?[...partner,...cast]:[...cast,...partner]
 const count=hands.filter(Boolean).length
 const key=[room.paired,liveCam,mirror,room.two,side,...hands.map(Boolean),...partner].join()
 if(key!==stage.dataset.key){
   stage.dataset.key=key;stage.dataset.hands=hands.map((h,i)=>h?i+1:'').join('')
   stage.dataset.strings=count*5
   $('oneHand').setAttribute('aria-pressed',!room.two)
   $('extra').setAttribute('aria-pressed',room.two)
   $('echo').hidden=room.paired
   const tracked=local.filter(Boolean).length
   let hint='Drag a dot to pull a string. Drag the palm to travel.'
   if(liveCam){
     if(!tracked)hint=room.two?'Show both palms apart, fingertips down.':'Show a hand, fingertips pointing down.'
     else if(room.two&&tracked===1)hint='One hand tracked. Show your other palm to add its puppet.'
     else hint=room.two?'Two hands tracked. Lift a finger to pull a string.':'Curl a finger. Choose 2 hands to play both puppets.'
   }
   $('hint').textContent=hint
   $('theirs').parentElement.parentElement.hidden=!second.some(Boolean)
   $('mine').textContent=right?'B':'A';$('theirs').textContent=right?'A':'B'
   document.querySelectorAll('.role').forEach((s,i)=>{
     s.disabled=i>1&&room.paired
     s.parentElement.hidden=i<2?!room.two&&i===1:!second[i%2]
     if(i>1)s.value=partner[i%2]
   })
 }
 const d=Math.min(2,devicePixelRatio),w=Math.round(stage.clientWidth*d)
 if(g.canvas.width!==w){g.canvas.width=w;g.canvas.height=Math.round(w*1.2)}
 g.setTransform(w/1000,0,0,w/1000,0,0);g.clearRect(0,0,1000,1200);g.lineJoin='round'
 const shade=dyes[+$('palette').value]
 floor(shade)
 g.fillStyle=shade[3];g.fillRect(0,0,1000,425)
 const scaled=hands.map((h,j)=>{
   const localSide=(j>=2)===right
   if(localSide?liveCam:room.paired&&!drawing)return project(hands,j,j>=2?'right':'left')
   return h?.map(([x,y])=>[x*1000,y*425])
 })
 scaled.forEach((tips,j)=>{
   if(!tips)return
   if((j>=2)===right?!liveCam:!room.paired||drawing)paper(tips,shade[j<2?0:1],'AB'[j>>1]+(1+j%2),shade)
 })
 for(let j=0;j<4;j++){
   const tips=scaled[j]
   if(!tips){actors[j]=null;continue}
   // A curled finger crossing the pinky must not reverse all five strings.
   if(!actors[j])reversed[j]=tips[0][0]>tips[4][0]
   const p=actors[j]??=new Puppet(tips[2][0])
   const rev=reversed[j]
   p.advance(dt,rev?tips.slice().reverse():tips)
   const scale=count>3?.68:count>2?.82:1
   const center=p.nodes[0],offset=(1-scale)*190+((j%2)*35)
   tips.forEach(([x,y],i)=>{
     const node=p.nodes[p.lines[rev?4-i:i].n]
     const u=center.x+(node.x-center.x)*scale,v=center.y+(node.y-center.y)*scale+offset
     stroke(x,y,u,v,shade[3],6);stroke(x,y,u,v,shade[4],2.5)
     const size=((j>=2)===right?liveCam:room.paired&&!drawing)?7:15
     circle(x,y,size,shade[4]);circle(x,y,size*.78,shade[3]);circle(x,y,size*.55,inks[i])
   })
   g.save();g.translate(center.x,center.y+offset);g.scale(scale,scale);g.translate(-center.x,-center.y)
   if(ids[j]<names.length)drawCreature(g,p,ids[j],shade)
   else figure(g,p,ids[j]-names.length,shade)
   g.restore()
 }
 requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
