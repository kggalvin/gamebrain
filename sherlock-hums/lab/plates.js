import {parts,role,loop,verbs,countIn,cutOrder} from './repertoire.mjs?v=4'
import {spread,inks} from './collage.js?v=4'
const tau=Math.PI*2
const films=new Map()
export function clearCuts(){films.clear()}
const features=[[497,104,246,91],[374,219,224,133],[626,218,223,133],[498,326,146,136],[500,459,284,137]]
const ratios=[.93,.42,.42,.47,.68]
// When landmarks are unavailable, the performer can line up with the live cuts.
const centered=[[.5,.33],[.4,.42],[.6,.42],[.5,.54],[.5,.64],[.5,.4],.54]
let lastGame,stock
function palette(game){
 if(game!==lastGame){
   lastGame=game
   const style=getComputedStyle(document.body)
   stock=['paper','ink','red','blue','grey'].map((name,i)=>style.getPropertyValue('--print-'+name).trim()||
    ['#f4f1e7','#191914','#da381a','#123ca0','#bbb7a9'][i])
 }
 return stock
}
// One transparent work surface per feature, discarded when the cast changes.
// Capture locally from the same mirrored square used by the tracker.
function still(video,face,k){
 if(!face||!video?.videoWidth||video.readyState<2||!video.srcObject?.getVideoTracks().length)return null
 const [,,w,h]=features[k],c=document.createElement('canvas')
 c.width=w;c.height=h
 const ctx=c.getContext('2d'),W=video.videoWidth,H=video.videoHeight,m=Math.min(W,H)
 const sw=m*face[6]*ratios[k],sh=sw*h/w,[x,y]=face[k]
 ctx.translate(w,0);ctx.scale(-1,1)
 ctx.drawImage(video,(W-m)/2+(1-x)*m-sw/2,(H-m)/2+y*m-sh/2,sw,sh,0,0,w,h)
 return c
}
export function plate(canvas,s,inputs,videos=[],player=0,small=false){
 const treatment=document.getElementById('treatment').value
 const collage=treatment==='collage'||treatment==='night'
 const [paper,ink,red,blue,grey]=inks(treatment,palette(s.game))
 const colors=[red,blue,'#146741','#822e52','#695200']
 const grade=document.body.classList.contains('bw')?'grayscale(1) contrast(1.2)':'none'
 const g=canvas.getContext('2d'),d=s.t-s.a,i=role(s),v=inputs[i],n=inputs.length
 g.setTransform(canvas.width/1000,0,0,canvas.height/600,0,0)
 g.fillStyle=paper;g.fillRect(0,0,1000,600)
 if(collage)spread(g,s.game,treatment,paper,videos,grade,i)
 g.lineJoin='round'
 function dot(x,y,r,f=ink,o=null,w=1,h=r){
   g.beginPath();g.ellipse(x,y,r,h,0,0,tau)
   if(f){g.fillStyle=f;g.fill()}
   if(o){g.strokeStyle=o;g.lineWidth=w;g.stroke()}
 }
 function line(points,c=ink,w=1,fill){
   g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))
   if(fill){g.fillStyle=fill;g.fill()}
   g.lineWidth=w;g.strokeStyle=c;g.stroke()
 }
 function path(p,f=paper,c=ink,w=2){
   const q=new Path2D(p)
   if(f){g.fillStyle=f;g.fill(q)}
   g.lineWidth=w;g.strokeStyle=c;g.stroke(q)
 }
 function text(t,x,y,size=22,c=ink,align='center'){
   if(small)return
   g.font=size+'px Mono,monospace';g.textAlign=align
   if(collage&&(s.game===1||s.game===5)){
     const w=g.measureText(t).width
     g.fillStyle=paper;g.fillRect(x-w/2-7,y-size-3,w+14,size+10)
   }
   g.fillStyle=c;g.fillText(t,x,y)
 }
 function rays(x,y,a,b,num,c=ink,offset=0){
   for(let j=0;j<num;j++){
     const u=tau*j/num
     line([[x+a*Math.cos(u),y+a*Math.sin(u)],[x+b*Math.cos(u+offset),y+b*Math.sin(u+offset)]],c,j%4?1.3:2.4)
   }
 }
 function ring(x,y,r,c=ink){
   for(let j=0;j<9;j++)dot(x,y,r+j*5,null,c,1.55)
 }
 function cross(x,y,r,c=red){
   dot(x,y,r,null,c,3);line([[x-r-20,y],[x+r+20,y]],c,2);line([[x,y-r-20],[x,y+r+20]],c,2)
 }
 function print(x,y,w,h,draw){
   g.save();g.translate(x,y);g.scale(w/200,h/100);draw();g.restore()
 }
 function eye(closed,color=blue){
   if(!closed){
     path('M-100 0 Q-5 -88 99 0Q7 83 -100 0Z',paper,ink,3)
     dot(0,0,38,color,ink,2)
     rays(0,0,12,37,64,paper,.025);dot(0,0,19);dot(-9,-7,6,paper)
   }
   for(let j=0;j<10;j++){
     path(`M-99 ${j*.7}Q-2 ${-90-j*3} 99 ${j}`,null,ink,1)
     path(`M-99 0Q-7 ${(closed?24:80)+j*3} ${96-j*2} ${j*2}`,null,ink,j?1:4)
   }
   for(let j=0;j<34;j++){
     const x=-98+j*5.9,y=(1-x*x/10000)*(closed?12:-44)
     line([[x,y],[x+x*.12,y-10-8*Math.sin(j*.7)]],ink,1.2)
   }
 }
 function lips(open){
   path('M-100 0Q-31 -53 0 -36Q33 -56 100 0Q0 103 -100 0Z',red)
   for(let a=-85;a<=85;a+=5)line([[a*.87,-36+a*a*.0034],[a,0],[a*.91,47-a*a*.0047]],ink,1)
   path(open?'M-86 0Q0 -55 86 0Q0 74 -86 0Z':'M-86 0Q0 -4 86 0Q0 7 -86 0Z',ink)
   if(open)for(let j=-4;j<4;j++){
     const x=j*14
     path(`M${x} ${-24+x*x/210}h13v13q-6 4 -13 0Z`,paper,ink,1)
   }
 }
 function organ(part,v,j){
   if(part===0){
     for(let k=0;k<60;k++)path(`M${-90+k*3} 20q-12 -${v.brow?65:31} 32 -${36+10*Math.sin(k/10)}`,null,ink,1.8)
   }else if(part<3)eye(v.blink,colors[(j+part)%5])
   else if(part===3){
     path('M-16 -43Q-14 -13 -63 18Q-70 34 -31 33L3 41 56 33Q80 21 35 10L23 -30',paper)
     for(let k=0;k<20;k++)path(`M${k*2-15} -32q-8 34 -${34-k} 62`,null,ink,1)
     for(let x of [-34,35])dot(x,29,15,ink,null,1,4)
   }else lips(v.jaw)
 }
 // Pixel sources and landmarks both refer to the centre square, mirrored.
 function image(j,x,y,w,h,centre=[.5,.5],size=1,alpha=1){
   const video=videos[j]
   if(!video||video.readyState<2||!video.srcObject?.getVideoTracks().length)return false
   const W=video.videoWidth,H=video.videoHeight,m=Math.min(W,H)
   g.save();g.beginPath();g.rect(x-w/2,y-h/2,w,h);g.clip()
   g.globalAlpha=alpha;g.filter=grade
   g.translate(x,y);g.scale(-1,1)
   const sw=Math.max(.04,size)*m,sh=sw*h/w
   g.drawImage(video,(W-m)/2+(1-centre[0])*m-sw/2,(H-m)/2+centre[1]*m-sh/2,sw,sh,-w/2,-h/2,w,h)
   g.restore();return true
 }
 function cut(part,j,x,y,w,h){
   const q=inputs[j],face=q.face
   g.save()
   g.beginPath();g.ellipse(x,y,w/2,h/2,0,0,tau);g.clip()
   dot(x,y,w/2,paper,null,1,h/2)
   const use=face&&image(j,x,y,w,h,face[part],face[6]*ratios[part])
   if(!use)print(x,y,w*.86,h*.7,()=>organ(part,q,j))
   g.restore();dot(x,y,w/2,null,ink,2,h/2)
 }
 const pos=p=>[p[0]*1000,p[1]*600]
 function hand(q,j){
   if(q.seen||small){const [x,y]=pos(q.p);dot(x,y,15,colors[j],paper,3);text(j+1,x,y+6,17,paper)}
 }
 switch(s.game){
 case 0:{
   const tear=treatment==='tear'||collage,op=treatment==='op'
   const [bg,fg,accent,spot]=treatment==='night'?['#19103b','#fff4d9','#ff476e','#33178e']:
     tear?['#fff3cf','#121110','#ff2879','#beff33']:
     op?['#fbf9ff','#160668','#ff3d13','#70ffe8']:['#f3eddf','#181609','#b2200c','#f7eabc']
   const [cx,cy]=s.center||[.5,.5],act=s.act
   const wave=Math.sin(d*10)*Math.min(1,Math.max(0,(2.2-d)*2))
   const bend=act===0?wave*.14:0,shake=act===1?wave:0
   const x0=s.awake?257+486*cx+shake*34:500,y0=s.awake?204+cy*188+bend*112:300
   const scale=s.awake?.74:1
   if(!collage){g.fillStyle=bg;g.fillRect(0,0,1000,600)}
   if(collage){
     rays(x0,y0,185,387,127,fg,.19)
   }else if(tear||op){
     const X=op?x0:770,Y=op?y0:90
     for(let j=0;j<52;j++){
       const t=tau*j/52
       line([[X,Y],[X+1250*Math.cos(t),Y+1250*Math.sin(t)],[X+1250*Math.cos(t+.055),Y+1250*Math.sin(t+.055)],[X,Y]],fg,1,fg)
     }
     if(tear){
       dot(160,482,229,accent)
       for(let j=0;j<19;j++)dot(160,482,11+j*12,null,fg,5)
       path('M680 603L980 136L1000 132V600Z',spot,fg)
     }
   }else rays(x0,y0,205,790,206,fg,.39)
   g.save();g.translate(x0,y0)
   g.rotate(act===2?-.17:shake*.12)
   g.scale(scale,scale*(1+bend));g.translate(-500,-300)
   for(let j=0;j<13;j++)dot(500,303,287-j*5,bg,fg,op?3:1,303-j*5)
   if(tear){
     path('M285 156L634 38L772 272L545 560L291 470Z',accent,fg,4)
     path('M245 290L660 80L665 402L358 438Z',spot,fg)
   }
   const countdown=countIn(s)
   features.forEach(([x,y,w,h],k)=>{
     const j=(k+s.offset)%n,q=inputs[j],current=!s.awake&&k===s.k
     // The order is 0, 2, 4, 1, 3. A capture follows the host's cue.
     const complete=s.turn>cutOrder.indexOf(k)
     const anchors=q.face||centered
     if(complete&&!films.has(k))films.set(k,still(videos[j],anchors,k))
     const photo=films.get(k),mouth=k===4,eye=k===1||k===2
     const active=s.awake&&(q[verbs[k]]||mouth&&(act===3||act===4)||eye&&act===2)
     let sy=1,dx=0,dy=0,sx=1
     if(s.awake){
       if(eye)sy=(q.blink||act===2&&k===2)?.22:1
       if(k===0)dy=(q.brow?-24:0)+(act===2?-22:0)
       if(k===3)dx=act===1?wave*19:0
       if(mouth){
         sy=act===4?1.17+.21*wave:act===3?.91+.34*Math.sin(23*d):q.jaw?1.21:.68
         sx=act===4?.68:act===3||q.smile?1.21:1
       }
     }
     g.save();g.translate(x+dx,y+dy)
     g.rotate(tear?[-.09,.12,-.13,.135,-.05][k]:0)
     if(k===0&&act===2)g.rotate(.28)
     g.scale(sx,sy)
     const border=current?accent:fg,f=current?9:3
     const cutout=new Path2D()
     if(tear){
       const X=w*.51,Y=h*.52
       cutout.moveTo(-X,-Y);cutout.lineTo(.31*X,-Y*1.1);cutout.lineTo(.35*X,-Y*.94);cutout.lineTo(X,-Y*.98);cutout.lineTo(X*.9,Y);cutout.lineTo(-.22*X,Y*.91);cutout.lineTo(-X,Y*1.06);cutout.closePath()
     }else cutout.ellipse(0,0,w/2,h/2,0,0,tau)
     if(tear){
       g.save();g.translate(10,9);g.fillStyle=fg;g.fill(cutout);g.restore()
     }
     g.fillStyle=bg;g.fill(cutout)
     g.save();g.clip(cutout)
     if(photo){
       g.filter=grade;g.drawImage(photo,-w/2,-h/2,w,h)
     }else if(complete||!image(j,0,0,w,h,anchors[k],anchors[6]*ratios[k])){
       const pose=complete?{[verbs[k]]:!s.awake||active}:q
       print(0,0,w*.85,h*.73,()=>organ(k,pose,j))
     }
     g.restore();g.strokeStyle=border;g.lineWidth=f;g.stroke(cutout);g.restore()
   })
   g.restore()
   canvas.dataset.crops=[...films.values()].filter(Boolean).length
   if(!s.awake){
     const stamp=(x,y,word,color,size,angle,fgColor)=>{
       g.save();g.translate(x,y);g.rotate(angle);g.font='900 '+size+'px Arial,sans-serif'
       const w=g.measureText(word).width+32
       g.fillStyle=color;g.fillRect(-w/2,-size*.72,w,size*1.44)
       g.fillStyle=fgColor;g.textAlign='center';g.fillText(word,0,size*.34);g.restore()
     }
     stamp(128,102,parts[s.k].toUpperCase(),fg,32,-.12,bg)
     stamp(869,475,s.waiting?'1 / 5':countdown?String(countdown):'NOW',spot,countdown&&!s.waiting?118:62,.13,fg)
   }
   break
 }
 case 1:{
   for(let j=0;j<2;j++){
     const x=250+500*j
     const voices=inputs.map((_,a)=>a).filter(a=>a%2===j)
     const voice=voices[Math.floor(s.turn/2)%voices.length]??-1
     const open=voice===-1?s.turn%2===1:inputs[voice].jaw
     for(let k=0;k<24;k++)dot(x,300,235-k*6,null,j?blue:ink,1.8,260-k*8)
     if(voice===-1)print(x,300,356,222,()=>lips(open))
     else cut(4,voice,x,300,390,230)
     text(voice<0?'Mirror':'No. '+(voice+1),x,33,23)
     text((j+s.turn)%2?'REST':'SING',x,580,24)
   }break
 }
 case 2:{
   const witness=(i+1)%n
   rays(500,192,157,430,122,ink)
   if(n>1)cut(1,witness,500,192,531,252)
   else print(500,192,492,271,()=>eye(s.blind))
   line([[105,464],[895,464]],ink,3);ring(895,464,35)
   const x=105+s.fill*790
   dot(x,464,49,red,ink,2);dot(x-11,446,10,paper);break
 }
 case 3:{
   for(let a=0;a<15;a++)dot(500,300,a*35,null,grey,1.5,a*21)
   const show=s.stamps.length<3||d<1.15
   s.stamps.forEach((p,j)=>{
     if(!show&&j>=s.step)return
     const [x,y]=pos(p)
     ring(x,y,30);dot(x,y,30,red);text(j+1,x,y+10,30,paper)
   })
   hand(v,i);break
 }
 case 4:{
   const shape=v.pose||[[.5,.16],[.22,.54],[.75,.64],[.32,.44],[.68,.39],[.41,.76],[.58,.73],[.28,.95],[.67,.95]]
   if(!v.manual&&v.seen)image(i,500,300,600,600,[.5,.5],1,.39)
   const nodes=shape.map((p,j)=>v.manual&&s.joint===j?v.p:p)
   for(let j=1;j<9;j++){
     const other=nodes[[0,3,4,0,0,0,0,5,6][j]],p=nodes[j]
     if(p&&other){line([pos(p),pos(other)],ink,10);line([pos(p),pos(other)],paper,5)}
   }
   nodes.forEach((p,j)=>{if(p)dot(...pos(p),j===0?39:16,j===s.joint?red:paper,ink,3)})
   cross(...pos(s.target),75);break
 }
 case 5:{
   const x=880*Math.min(d/2.75,1)+60,y=s.target[1]*600
   for(let j=0;j<28;j++)dot(500,300,40+j*6.2,null,ink,2,36+j*10)
   const left=s.turn%2
   if(d<1.13||d>1.68)dot(left?1000-x:x,y,33,red,ink,2)
   line([[left?60:940,v.p[1]*600-84],[left?60:940,v.p[1]*600+84]],blue,21)
   text('IN',left?914:86,57);text('OUT',left?86:914,57);break
 }
 case 6:{
   for(let j=0;j<2;j++){
     const x=j?663:337
     for(let k=0;k<56;k++)dot(x,302,34+9*k,null,j?blue:ink,2)
     dot(x,302,98,s.result?.[j]?paper:ink,red,5)
     if(!s.result){
       if(inputs[j]?.face&&!s.ready.includes(j))cut(1+j,j,x,300,156,94)
       else print(x,300,147,92,()=>eye(s.ready.includes(j)))
     }
   }break
 }
 case 7:{
   const x=160+Math.min(1,d/3)*800
   for(let j=0;j<5;j++){
     const px=160+j*160
     rays(px,300,31,75,55,j===4?red:ink)
     dot(px,300,32,j===4?red:ink)
   }
   if(d<1.89)line([[x,62],[x,534]],blue,6)
   else line([[800,78],[800,522]],red,4)
   text('1      2      3      4      ?',480,490,38);break
 }
 case 8:{
   if(d>=3&&d<3.6){g.fillStyle=grey;g.fillRect(0,0,1000,600);break}
   for(let j=0;j<5;j++){
     const x=103+198*j,k=s.marks[j]??j%4
     dot(x,306,93,paper,ink,2,166)
     cut(1+j%2,j%n,x,280,172,103)
     cut(4,j%n,x,386,119,71)
     const r=42
     rays(x,141,20,r+9,21,ink)
     dot(x,141,r,paper,ink,2)
     for(let l=0;l<=k;l++)dot(x+(l-k/2)*18,141,7,red)
     text(j+1,x,534,36)
   }break
 }
 case 9:{
   for(let j=0;j<60;j++)dot(...pos(loop(j/60*tau)),5,grey)
   if(s.trail.length)for(let k=-3;k<4;k++)line(s.trail.map(([x,y])=>[1000*x+k*5,600*y+k*3]),k?ink:red,k?1.8:4)
   cross(...pos(s.target),45)
   inputs.forEach(hand);break
 }
 case 10:{
   g.save();g.globalCompositeOperation=treatment==='night'?'screen':'multiply'
   inputs.forEach((q,j)=>{
     const [x,y]=pos(q.p)
     if(!image(j,x,y,825,825,q.p,1,.47)){
       g.save();g.translate(x,y);g.rotate((j-1)*.12)
       for(let k=0;k<24;k++)dot(0,0,100+k*4,null,colors[j],2,130+k*5)
       print(-64,-55,112,57,()=>eye(false));print(64,-55,112,57,()=>eye(false))
       print(0,64,146,80,()=>lips(q.jaw));g.restore()
     }
   })
   g.restore();cross(...pos(s.target),88)
   inputs.forEach(hand);break
 }
 case 11:{
   for(let j=0;j<Math.max(n,2);j++){
     const w=1000/Math.max(n,2),x=w*(j+.5)
     g.save();g.beginPath();g.rect(x-w*.46,37,w*.92,526);g.clip()
     if(!image(j,x,300,w*.92,526,w<370?[.5,.5]:[.5,.48],Math.min(1,w/560))){
       for(let k=0;k<40;k++)line([[x-w*.5,0],[x+w*.5,k*30]],ink,1.6)
       dot(x,300,w*.41,paper,ink,2,214)
       print(x,267,w*.69,138,()=>eye(false))
       print(x,387,w*.47,90,()=>lips(j%2))
     }
     g.restore()
   }break
 }
 }
 if(!small&&s.fill>0){g.fillStyle=red;g.fillRect(0,586,1000*s.fill,14)}
}
