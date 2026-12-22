import {session} from './hand-room.js?v=duet2'
import {fingers,inks,flip,tension,clamp,Instrument} from './strings.mjs?v=circle1'
import {defaults,pairNames,routes} from './routes.mjs?v=307e5605548a'
const $=id=>document.getElementById(id)
const stage=$('stage'),sound=new Instrument()
const wire=$('wires').getContext('2d')
const base=[[.52,.155],[.803,.324],[.885,.494],[.818,.661],[.66,.812]]
const bases=[[.26,.36],[.45,.415],[.49,.53],[.46,.635],[.385,.708]]
const originalHint=$('hint').textContent
const canvas=side=>$(side).querySelector('canvas')
// Paper hands share the exact fingertip coordinates used by live video.
const scale=.565
const anchor=i=>[.205,i?.49:-.007]
function drawn(id,two=false){
 const hands=two?[0,1].map(i=>base.map(p=>p.map((v,k)=>anchor(i)[k]+scale*v))):[base,null]
 return id==='left'?hands:hands.map(h=>h&&flip(h))
}
const paper=(side,hands)=>{
 const c=canvas(side),g=c.getContext('2d')
 const key=JSON.stringify(hands)
 if(c.dataset.hand===key)return
 c.dataset.hand=key
 g.setTransform(640,0,0,640,0,0)
 g.clearRect(0,0,1,1)
 if(!hands)return
 const two=hands.every(Boolean)
 hands.forEach((hand,i)=>{
   if(hand)drawHand(g,side==='left'?hand:flip(hand),side==='right',two?scale:1,two?anchor(i):[0,0])
 })
}
function drawHand(g,tips,right,zoom,[dx,dy]){
 const end=tips.map(([x,y])=>[(x-dx)/zoom,(y-dy)/zoom])
 g.setTransform(right?-640:640,0,0,640,right?640:0,0)
 g.translate(dx,dy);g.scale(zoom,zoom)
 const delta=u=>end.reduce((d,p,i)=>d+(p[u]-base[i][u])*.17,0)
 const x=delta(0),y=delta(1)
 g.lineCap=g.lineJoin='round'
 function bones(i){
   const a=bases[i],b=end[i]
   const ax=a[0]+x,ay=a[1]+y
   g.beginPath();g.moveTo(ax,ay)
   g.quadraticCurveTo((ax+b[0])*.5,(ay+b[1])*.5-.017,...b)
 }
 const palm=new Path2D('M-.5 .43L.065 .43Q.133 .38 .26 .357L.46 .389Q.535 .519 .471 .669L.38 .728Q.246 .76 .078 .665L-.5 .69Z')
 for(const outline of [true,false]){
   g.strokeStyle=g.fillStyle=outline?'#161817':'#f9f8f1'
   g.save();g.translate(x,y);g.fill(palm);g.lineWidth=outline ? .035:.022;g.stroke(palm);g.restore()
   end.forEach((point,i)=>{bones(i);g.lineWidth=(i===0 ? .108:i===4 ? .07:.086)+(outline ? .01:0);g.stroke()})
 }
 g.strokeStyle='#73736e';g.lineWidth=.0026
 end.forEach(([bx,by],i)=>{
   const [ax,ay]=[bases[i][0]+x,bases[i][1]+y]
   for(const f of [.44,.71]){
     const mx=ax+(bx-ax)*f,my=ay+(by-ay)*f
     g.beginPath();g.arc(mx,my,.018,0,2*Math.PI);g.stroke()
   }
   bones(i);g.stroke()
 })
 g.save();g.translate(x,y)
 for(let i=0;i<11;i++){
   g.beginPath();g.moveTo(-.5,.452+.018*i);g.quadraticCurveTo(.12,.47+i*.017,.36,.405+.028*i);g.stroke()
 }
 g.restore()
}
let rule=defaults(),lastLayout=''
const strings=Array.from({length:10},()=>({level:0,last:0}))
let side='left',remote='right',liveCam=false,drag,enableMirror=false,doubleMirror=null,lastSend=0
const duet=session({
 reset(){drag=null;enableMirror=false},
 live(){if(duet.host)duet.send({rule})},
 route(next){rule=next;if(duet.host)duet.send({rule})},
 note:i=>pluck(i,false)
},sound,drawn)
let local=duet.local
const audible=duet.audible
function pluck(i,share=true){
 strings[i].level=strings[i+5].level=1
 if(share)duet.send({pluck:i})
}
for(const [i,name] of fingers.entries()){
 const button=document.createElement('button')
 button.style.setProperty('--note',inks[i]);button.textContent=name
 button.title='Pluck '+name+' · '+(i+1)
 button.onclick=()=>{audible();pluck(i)}
 document.querySelector('.notes').append(button)
}
window.addEventListener('keydown',e=>{
 if(!$('dialog').open&&!e.repeat&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.target.closest('select,input,textarea,dialog')&&/^[1-5]$/.test(e.key)){audible();pluck(+e.key-1)}
})
function point(e){
 const box=$(side).getBoundingClientRect()
 const x=(e.clientX-box.x)/box.width,y=(e.clientY-box.y)/box.height
 return [x,y]
}
stage.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 audible();enableMirror=true
 if(liveCam)return
 const [x,y]=point(e)
 if(x<0||x>1)return
 let distance=Infinity,slot=0,index=0
 local.forEach((hand,j)=>hand?.forEach(([a,b],i)=>{
   const d=Math.hypot(x-a,y-b)
   if(d<distance){distance=d;slot=j;index=i}
 }))
 if(distance>(local[1]?.075:.11))index=-1
 drag={x,y,slot,hand:local[slot],i:index}
 stage.setPointerCapture(e.pointerId)
 if(index>=0)pluck(index)
}
stage.onpointermove=e=>{
 if(!e.isPrimary||!drag||liveCam)return
 const [x,y]=point(e)
 local[drag.slot]=drag.hand.map(([a,b],i)=>drag.i<0||i===drag.i?
  [clamp(a+x-drag.x,.035,.965),clamp(b+y-drag.y,.035,.965)]:[a,b])
}
stage.onlostpointercapture=stage.onpointercancel=()=>{drag=null}
function mirror(now){
 const active=local.filter(Boolean)
 const two=doubleMirror??active.length===2
 return drawn(remote,two).map((rest,j)=>{
   if(!rest)return null
   const hand=active[j]||active[0]
   const target=hand?flip(hand):rest
   // Preserve room between the two drawings when just one player has two hands.
   const same=!!active[1]===two
   return rest.map(([x,y],i)=>{
     const t=now*.0015+i*.87+j*2
     const ty=!same&&two?anchor(j)[1]+scale*target[i][1]:target[i][1]
     return [clamp(x*.56+target[i][0]*.44+(enableMirror?.04*Math.sin(t):0)),
       clamp(y*.54+ty*.46+(enableMirror?.055*Math.cos(t*1.35):0))]
   })
 })
}
function setRule(next){
 rule=next
 duet.send({rule})
}
for(const b of document.querySelectorAll('[data-rule]'))b.onclick=()=>{
 const mode=b.dataset.rule
 if(!duet.paired&&mode==='split'&&local.filter(Boolean).length<2)doubleMirror=true
 setRule({...rule,mode})
}
$('swap').onclick=()=>setRule({...rule,swap:!rule.swap})
for(const [f,name] of fingers.entries()){
 const pick=document.createElement('select')
 pick.setAttribute('aria-label',name+' connection')
 pick.add(new Option('Pairs','auto'))
 for(const pair of pairNames)pick.add(new Option(pair[0]+'–'+pair[1],pair))
 pick.add(new Option('Off','off'))
 pick.onchange=()=>{
   const picks=rule.picks.slice()
   picks[f]=pick.value
   setRule({...rule,picks})
 }
 $('patch').append(pick)
}
for(const id of ['left','right'])$('extra-'+id).onclick=()=>{
 if(id===side&&!liveCam){
   duet.paper(!local[1]);local=duet.local
 }else if(id===remote&&!duet.paired)doubleMirror=!(doubleMirror??local.every(Boolean))
}
function controls(hands){
 const key=[hands.map(Boolean),liveCam,side,duet.paired,rule]
 const layout=JSON.stringify(key)
 if(lastLayout===layout)return
 lastLayout=layout
 const count=hands.filter(Boolean).length
 for(const id of ['left','right']){
   const b=$('extra-'+id)
   b.hidden=id===side?liveCam:!!duet.paired
   b.textContent=hands[id==='left'?1:3]?'− Hand':'+ Hand'
 }
 for(const b of document.querySelectorAll('[data-rule]'))b.setAttribute('aria-pressed',String(b.dataset.rule===rule.mode))
 $('swap').hidden=count<3||rule.mode==='custom'||!hands.slice(0,2).some(Boolean)||!hands.slice(2).some(Boolean)
 $('swap').setAttribute('aria-pressed',String(rule.swap))
 $('patch').hidden=rule.mode!=='custom'
 for(const [i,pick] of [...$('patch').children].entries()){
   const pair=rule.picks[i]
   pick.value=pair
   pick.classList.toggle('missing',pair.length===2&&(!hands[pair[0]-1]||!hands[pair[1]-1]))
 }
 $('ruleHint').textContent={
   pairs:'Like fingers play together. A single hand can play both partners.',
   split:count<3?'Add a third hand to split the strings.':'Thumb and index pair up. Ring and pinky cross. Middle fingers link nearby hands.',
   reverse:'Thumb to pinky. Index to ring. Middle to middle.',
   custom:'Pick hand numbers below each finger. A dashed choice waits for a missing hand.'
 }[rule.mode]
 if(liveCam)$('hint').textContent=local.some(Boolean)?'Raise a second hand or bend a finger to change the sound.':'Show one or two hands to play.'
 else $('hint').textContent=originalHint
}
function badge(hand,i,unit,dual,paper){
 const x=paper?(i<2?.105:.895):clamp(hand.reduce((s,p)=>s+p[0]/5,0),.06,.94)
 const y=paper?(dual?(i%2?.77:.27):.51):clamp(Math.min(...hand.map(p=>p[1]))-.085,.059,.94)
 const size=clamp(unit*.055,13,20)
 wire.font='600 '+size+'px DM, sans-serif'
 wire.textAlign='center';wire.textBaseline='middle'
 const X=(x+(i>=2?1.2:0))*unit,Y=y*unit
 wire.lineWidth=3.5;wire.strokeStyle='#fff';wire.strokeText(i+1,X,Y)
 wire.fillStyle='#171817';wire.fillText(i+1,X,Y)
}
let previous=0
function draw(now){
 const dt=clamp((now-previous)/1000,.001,.12);previous=now
 const state=duet.read(now)
 ;({local,side,remote,liveCam}=state)
 const {other,drawing}=state
 if(duet.paired&&now-lastSend>40){
   duet.send({hands:local,tips:local.find(Boolean)||null,drawing:!liveCam});lastSend=now
 }
 const partner=duet.paired?other:mirror(now)
 paper(side,liveCam?null:local)
 paper(remote,!duet.paired||drawing?partner:null)
 const hands=side==='left'?[...local,...partner]:[...partner,...local]
 controls(hands)
 const links=routes(hands,rule)
 const width=stage.clientWidth,unit=width/2.2,dpr=Math.min(2,window.devicePixelRatio||1)
 const w=Math.round(width*dpr),height=Math.round(unit*dpr)
 if(wire.canvas.width!==w||wire.canvas.height!==height){wire.canvas.width=w;wire.canvas.height=height}
 wire.setTransform(dpr,0,0,dpr,0,0);wire.clearRect(0,0,width,unit)
 if(stage.dataset.strings!==String(links.length))stage.dataset.strings=links.length
 const handSlots=hands.map((h,i)=>h?i+1:'').join('')
 if(stage.dataset.hands!==handSlots)stage.dataset.hands=handSlots
 const used=new Set(),dots=new Map()
 for(const [l,f,r,g] of links){
   const i=used.has(f)?f+5:f
   used.add(i)
   const v=strings[i],a=hands[l][f],b=hands[r][g]
   const offset=l<2&&r>=2?1.2:0
   const info=tension(a,b,f,offset),key=[l,f,r,g].join()
   if(v.key!==key){v.level=0;v.a=null;v.key=key}
   const motion=v.a?Math.hypot(a[0]-v.a[0],a[1]-v.a[1],b[0]-v.b[0],b[1]-v.b[1]):0
   if(motion>.026&&now-v.last>110){
     v.level=Math.max(v.level,clamp(motion*9));v.last=now
   }
   const x=((l>=2?1.2:0)+a[0])*unit,y=a[1]*unit,X=((r>=2?1.2:0)+b[0])*unit,Y=b[1]*unit
   const wobble=Math.sin(now*.052+i)*v.level*unit*.047
   const sag=unit*.055/(.62+info.length)
   const bend=offset?0:(l<2?1:-1)*unit*.13
   wire.beginPath();wire.moveTo(x,y)
   wire.bezierCurveTo(x+(X-x)*.33+bend,y+sag+wobble,X-(X-x)*.33+bend,Y+sag-wobble,X,Y)
   wire.strokeStyle='#ffffffab';wire.lineWidth=4+v.level*2;wire.stroke()
   wire.strokeStyle=inks[f];wire.lineWidth=1.8+v.level*2;wire.stroke()
   dots.set(l*5+f,[inks[f],v.level]);dots.set(r*5+g,[inks[f],v.level])
   v.a=a;v.b=b
   sound.play(i,info,v.level,$('voice').value)
   v.level*=Math.exp(-dt*6.2)
 }
 strings.forEach((v,i)=>{
   if(!used.has(i)&&v.key){
     sound.play(i,null,0,$('voice').value);v.key=null;v.level=0
   }
 })
 hands.forEach((h,j)=>{
   if(!h)return
   h.forEach(([x,y],f)=>{
     const [color,energy]=dots.get(j*5+f)||[inks[f],0]
     wire.beginPath()
     wire.arc(((j<2?0:1.2)+x)*unit,y*unit,Math.max(3,unit*.012)+energy*3,0,2*Math.PI)
     wire.fillStyle=color;wire.fill();wire.strokeStyle='#fff';wire.lineWidth=1.2;wire.stroke()
   })
   const virtual=(j<2)===(side==='left')?!liveCam:!duet.paired||drawing
   badge(h,j,unit,!!hands[j^1],virtual)
 })
 requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
