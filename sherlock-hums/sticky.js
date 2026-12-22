import {StickyRoom} from './sticky-room.js?v=ensemble2'
import {circleRoutes,maxStrings} from './sticky-routes.mjs'
import {stageLayout} from './sticky-stage.mjs?v=ensemble1'
import {fingers,inks,flip,tension,gesture,clamp,Instrument} from './strings.mjs?v=bend1'
import {defaults} from './routes.mjs?v=307e5605548a'
const $=id=>document.getElementById(id)
const stage=$('stage'),sound=new Instrument()
const wire=$('wires').getContext('2d')
const base=[[.52,.155],[.803,.324],[.885,.494],[.818,.661],[.66,.812]]
const bases=[[.26,.36],[.45,.415],[.49,.53],[.46,.635],[.385,.708]]
const originalHint=$('hint').textContent
// Paper hands share the exact fingertip coordinates used by live video.
const scale=.565
const anchor=i=>[.205,i?.49:-.007]
function drawn(two=false){
 return two?[0,1].map(i=>base.map(p=>p.map((v,k)=>anchor(i)[k]+scale*v))):[base,null]
}
const paper=(el,hands,right)=>{
 const c=el.querySelector('canvas'),g=c.getContext('2d')
 const key=JSON.stringify([hands,right])
 if(c.dataset.hand===key)return
 c.dataset.hand=key
 g.setTransform(640,0,0,640,0,0)
 g.clearRect(0,0,1,1)
 if(!hands)return
 const two=hands.every(Boolean)
 hands.forEach((hand,i)=>{
   if(hand)drawHand(g,right?flip(hand):hand,right,two?scale:1,two?anchor(i):[0,0])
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
let rule=defaults(),lastLayout='',lastPatch='',cam=false,muted=false,ready=false,exiting=false
let drag,enableMirror=false,doubleMirror=null,local=drawn(),localIndex=0
let layout,score,room
const packets=new Map(),feeds=new Map(),admissions=new Map(),bursts=new Set()
const dialog=$('dialog'),narrow=matchMedia('(max-width:650px) and (orientation:portrait)')
const plates=[$('left'),$('right')]
const press=(id,value)=>$(id).setAttribute('aria-pressed',String(value))
const status=message=>{$('status').textContent=message}
const solo=()=>room.ids.length===1
const seatCount=()=>Math.max(2,room.ids.length)
function promptGuest(){
 if(dialog.open||!admissions.size)return
 $('joinForm').hidden=true;$('request').hidden=false
 dialog.showModal()
}
function decide(allow,id=admissions.keys().next().value){
 const resolve=admissions.get(id)
 if(!resolve)return
 const first=admissions.keys().next().value===id
 admissions.delete(id)
 if(first)dialog.close()
 resolve(allow)
 promptGuest()
}
function attach(video,id){
 const stream=feeds.get(id)||null
 video.hidden=!stream?.getVideoTracks().length
 video.muted=!id||id===room.id
 if(video.srcObject!==stream)video.srcObject=stream
 if(stream&&video.paused)video.play().catch(()=>{})
}
function position(){
 drag=null
 score=stageLayout(room.ids.length)
 layout=narrow.matches?stageLayout(room.ids.length,true):score
 const {width,height,frames}=layout
 stage.style.aspectRatio=width+'/'+height
 stage.style.maxWidth=frames.length>2?'min(100%,'+(width/height*65)+'svh)':''
 while(plates.length>frames.length){
   const plate=plates.pop()
   attach(plate.querySelector('video'),null)
   plate.remove()
 }
 frames.forEach(({x,y,right},i)=>{
   if(!plates[i]){
     const el=$('left').cloneNode(true)
     el.removeAttribute('id');el.querySelector('canvas').removeAttribute('data-hand')
     stage.insertBefore(el,wire.canvas)
     plates.push(el)
   }
   const el=plates[i]
   Object.assign(el.style,{width:100/width+'%',left:x*100/width+'%',top:y*100/height+'%'})
   el.classList.toggle('facingLeft',right)
   const tag=el.querySelector('.player')
   tag.hidden=frames.length<=2
   tag.textContent=i===localIndex?'YOU':String(i+1)
   attach(el.querySelector('video'),room.ids[i])
 })
 lastLayout=lastPatch=''
}
function arrange(){
 localIndex=room.ids.indexOf(room.id)
 stage.dataset.players=room.ids.length
 const group=room.ids.length>2
 document.body.classList.toggle('group',group)
 $('name-left').textContent=group||localIndex===0?'You':'Partner'
 $('name-right').textContent=group?room.ids.length+' / 8':solo()?'Mirror':localIndex===1?'You':'Partner'
 $('copy').hidden=!ready||room.ids.length>=room.capacity
 $('camera').disabled=$('mic').disabled=false
 status(solo()?ready?'Waiting for a partner':'Solo · Mirror partner':(group?room.ids.length+' players':'Duet')+' · '+room.code)
 for(const map of [packets,feeds])for(const id of map.keys())if(!room.ids.includes(id))map.delete(id)
 position()
}
const ui={
 status,
 admit:id=>new Promise(resolve=>{admissions.set(id,resolve);promptGuest()}),
 dismiss:id=>decide(false,id),
 ready(code){
   ready=true
   $('copy').textContent=code+' · Copy link'
   history.replaceState(null,'','#'+code)
   if(room.host)arrange()
 },
 roster:arrange,
 mask:mode=>{$('mask').value=mode},
 media({cam:active,mic,busy,error}){
   if(active!==cam){cam=active;drag=null}
   for(const [name,on] of [['camera',cam],['mic',mic]]){
     $(name).disabled=busy||(!room.host&&solo())
     press(name,on);$(name).textContent=(name==='mic'?'Mic':'Camera')+(on?' on':' off')
   }
   if(error)status(error)
 },
 stream(id,stream){
   if(stream)feeds.set(id,stream)
   else feeds.delete(id)
   const plate=plates[room.ids.indexOf(id)]
   if(plate)attach(plate.querySelector('video'),id)
 },
 receiveHands(id,hands,drawing){packets.set(id,{hands,drawing,at:performance.now()})},
 rule:next=>{rule=next},
 note:i=>pluck(i,false),
 end(reason){
   for(const resolve of admissions.values())resolve(false)
   admissions.clear();dialog.close()
   for(const el of plates)attach(el.querySelector('video'),null)
   feeds.clear();packets.clear()
   if(exiting)return
   ready=cam=enableMirror=false;doubleMirror=null;local=drawn()
   sound.mute();press('sound',false);$('sound').textContent='Sound off'
   rule=defaults()
   history.replaceState(null,'',location.pathname+location.search)
   $('join').hidden=$('host').hidden=false
   $('leave').hidden=true
   room=new StickyRoom(ui)
   room.setMask($('mask').value)
   arrange()
   if(reason)status(reason)
 }
}
room=new StickyRoom(ui)
arrange()
narrow.addEventListener('change',position)
function openRoom(code){
 $('join').hidden=$('host').hidden=true;$('leave').hidden=false
 if(code){
   $('camera').disabled=$('mic').disabled=true
   cam=false;local=drawn(!!local[1])
 }
 room.open(code)
}
$('host').onclick=()=>openRoom()
$('join').onclick=()=>{
 $('joinForm').hidden=false;$('request').hidden=true
 $('code').value=/^#[A-Z]{3}$/i.test(location.hash)?location.hash.slice(1):''
 dialog.showModal();$('code').focus()
}
$('joinForm').onsubmit=e=>{
 e.preventDefault();dialog.close();openRoom($('code').value.toUpperCase());audible()
}
$('accept').onclick=()=>{decide(true);audible()}
$('cancel').onclick=()=>{if(admissions.size)decide(false);else dialog.close()}
dialog.oncancel=e=>{e.preventDefault();$('cancel').click()}
$('copy').onclick=async()=>{
 const code=room.code
 try{
   await navigator.clipboard.writeText(location.href)
   $('copy').textContent='Copied'
   setTimeout(()=>{if(room.code===code)$('copy').textContent=code+' · Copy link'},1400)
 }catch{status('Invite code · '+code)}
}
$('leave').onclick=()=>room.close()
window.addEventListener('pagehide',()=>{exiting=true;room.close();sound.close()})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
if(/^#[A-Z]{3}$/i.test(location.hash))$('join').click()
async function audible(){
 if(muted||sound.enabled&&sound.ctx?.state==='running')return
 try{await sound.enable();press('sound',true);$('sound').textContent='Sound on'}
 catch{status('Tap Sound to enable audio.')}
}
function silence(){sound.mute();press('sound',false);$('sound').textContent='Sound off'}
$('sound').onclick=()=>{muted=!!sound.enabled;if(muted)silence();else audible()}
document.addEventListener('visibilitychange',()=>{if(document.hidden&&sound.enabled)silence()})
$('mic').onclick=()=>room.toggleMic()
$('camera').onclick=()=>{if(!cam)audible();room.toggleCam()}
$('mask').onchange=()=>room.setMask($('mask').value)
$('color').onclick=()=>{
 const mono=document.body.classList.toggle('mono')
 press('color',!mono);$('color').textContent=mono?'B&W':'Color'
}
function pluck(i,share=true){
 bursts.add(i)
 if(share)room.pluck(i)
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
 const box=plates[localIndex].getBoundingClientRect()
 const u=(e.clientX-box.x)/box.width
 return [layout.frames[localIndex].right?1-u:u,(e.clientY-box.y)/box.height]
}
stage.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 audible();enableMirror=true
 if(cam)return
 const [x,y]=point(e)
 if(x<0||x>1||y<0||y>1)return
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
 if(!e.isPrimary||!drag||cam)return
 const [x,y]=point(e)
 local[drag.slot]=drag.hand.map(([a,b],i)=>drag.i<0||i===drag.i?
  [clamp(a+x-drag.x,.035,.965),clamp(b+y-drag.y,.035,.965)]:[a,b])
}
stage.onlostpointercapture=stage.onpointercancel=()=>{drag=null}
function mirror(now,mine){
 const active=mine.filter(Boolean)
 const two=doubleMirror??active.length===2
 return drawn(two).map((rest,j)=>{
   if(!rest)return null
   const hand=active[j]||active[0]
   const target=hand||rest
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
function setRule(next){room.rule(next)}
for(const b of document.querySelectorAll('[data-rule]'))b.onclick=()=>{
 const mode=b.dataset.rule
 if(solo()&&mode==='split'&&local.filter(Boolean).length<2)doubleMirror=true
 setRule({...rule,mode})
}
$('swap').onclick=()=>setRule({...rule,swap:!rule.swap})
function patchPanel(){
 const key=seatCount()+':'+rule.picks.join(',')
 if(lastPatch===key)return
 lastPatch=key
 $('patch').replaceChildren()
 const n=seatCount()*2
 for(const [f,name] of fingers.entries()){
   const pick=document.createElement('select')
   pick.setAttribute('aria-label',name+' connection')
   pick.add(new Option('Pairs','auto'))
   for(let i=1;i<n;i++){
     const group=document.createElement('optgroup')
     group.label='Hand '+i
     for(let j=i+1;j<=n;j++)group.append(new Option(i+'–'+j,i+':'+j))
     pick.append(group)
   }
   pick.add(new Option('Off','off'))
   pick.value=rule.picks[f]
   pick.onchange=()=>{
     const picks=rule.picks.slice();picks[f]=pick.value
     setRule({...rule,picks})
   }
   $('patch').append(pick)
 }
}
function isLocal(i){return i===0?localIndex!==1||seatCount()>2:localIndex===1&&seatCount()===2}
for(const [i,id] of ['left','right'].entries())$('extra-'+id).onclick=()=>{
 if(isLocal(i)&&!cam){
   local=drawn(!local[1]);drag=null
 }else if(i===1&&solo())doubleMirror=!(doubleMirror??local.every(Boolean))
}
function controls(hands,mine){
 const key=JSON.stringify([hands.map(Boolean),cam,localIndex,room.ids.length,rule])
 if(lastLayout===key)return
 lastLayout=key
 const count=hands.filter(Boolean).length
 for(const [i,id] of ['left','right'].entries()){
   const b=$('extra-'+id)
   b.hidden=isLocal(i)?cam:!solo()
   b.textContent=hands[isLocal(i)?2*localIndex+1:3]?'− Hand':'+ Hand'
 }
 for(const b of document.querySelectorAll('[data-rule]'))b.setAttribute('aria-pressed',String(b.dataset.rule===rule.mode))
 $('swap').hidden=count<3||rule.mode==='custom'
 press('swap',rule.swap)
 $('patch').hidden=rule.mode!=='custom'
 if(!$('patch').hidden){
   patchPanel()
   for(const pick of $('patch').children){
     const missing=pick.value.includes(':')&&pick.value.split(':').some(id=>!hands[Number(id)-1])
     pick.classList.toggle('missing',missing)
   }
 }
 $('ruleHint').textContent={
   pairs:'Like fingers play together. A single hand can play both partners.',
   split:count<3?'Add a third hand to split the strings.':'Thumb and index pair up. Ring and pinky cross. Middle fingers link nearby hands.',
   reverse:'Thumb to pinky. Index to ring. Middle to middle.',
   custom:'Choose a pair of hand numbers for each finger. A dashed choice waits for a missing hand.'
 }[rule.mode]
 $('hint').textContent=cam&&!mine.some(Boolean)?'Bring one or two hands into view.':originalHint
}
function badge(hand,i,unit,dual,paper){
 const frame=layout.frames[i>>1]
 const x=paper?(frame.right?.895:.105):clamp(hand.reduce((s,p)=>s+p[0]/5,0),.06,.94)
 const y=paper?(dual?(i%2?.77:.27):.51):clamp(Math.min(...hand.map(p=>p[1]))-.085,.059,.94)
 const size=clamp(unit*.055,12,20)
 wire.font='600 '+size+'px DM, sans-serif'
 wire.textAlign='center';wire.textBaseline='middle'
 const X=(x+frame.x)*unit,Y=(y+frame.y)*unit
 wire.lineWidth=3.5;wire.strokeStyle='#fff';wire.strokeText(i+1,X,Y)
 wire.fillStyle='#171817';wire.fillText(i+1,X,Y)
}
let previous=0
const strings=Array.from({length:maxStrings},()=>({level:0,last:0}))
function draw(now){
 const dt=clamp((now-previous)/1000,.001,.12);previous=now
 const mine=room.hands(now)??local
 room.sendHands(mine,!cam)
 const hands=[],played=[],drawings=[]
 for(const [i,frame] of layout.frames.entries()){
   const id=room.ids[i],packet=packets.get(id)
   const virtual=i===localIndex?!cam:!id||packet?.drawing
   const pair=i===localIndex?mine:!id?mirror(now,mine):
       packet&&now-packet.at<1100?packet.hands:[null,null]
   const posed=virtual&&frame.right?pair.map(hand=>hand&&flip(hand)):pair
   const tuned=virtual&&score.frames[i].right!==frame.right?posed.map(h=>h&&flip(h)):posed
   played.push(...tuned)
   paper(plates[i],virtual?posed:null,frame.right)
   hands.push(...posed)
   drawings.push(virtual)
 }
 controls(hands,mine)
 const links=circleRoutes(hands,rule)
 const width=stage.clientWidth,unit=width/layout.width,dpr=Math.min(2,window.devicePixelRatio||1)
 const w=Math.round(width*dpr),height=Math.round(stage.clientHeight*dpr)
 if(wire.canvas.width!==w||wire.canvas.height!==height){wire.canvas.width=w;wire.canvas.height=height}
 wire.setTransform(dpr,0,0,dpr,0,0);wire.clearRect(0,0,width,stage.clientHeight)
 const ids=hands.flatMap((h,i)=>h?[i+1]:[])
 if(stage.dataset.strings!==String(links.length))stage.dataset.strings=links.length
 if(stage.dataset.hands!==ids.join(',')){
   stage.dataset.hands=ids.join(',');stage.dataset.handCount=ids.length
 }
 const dots=new Map()
 const voices=[0,0,0,0,0]
 for(const [l,f,r,g] of links){
   const i=f+5*voices[f]++
   const v=strings[i],a=hands[l][f],b=hands[r][g]
   const key=[l,f,r,g].join()
   // Instrument positions belong to the shared score. Narrow screens only
   // change where the cameras and strings are drawn.
   const left=score.frames[l>>1],right=score.frames[r>>1]
   const u=played[l][f],t=played[r][g]
   const info=tension(u,t,f,right.x-left.x,right.y-left.y,2.2/score.width)
   if(v.key!==key)Object.assign(v,{level:0,depth:0,delta:null,a:null,key})
   info.pitch*=gesture(v,u,t,now,dt,bursts.has(f))
   const [x,y]=layout.frames[l>>1].project(a).map(k=>k*unit)
   const [X,Y]=layout.frames[r>>1].project(b).map(k=>k*unit)
   const wobble=Math.sin(now*.052+i)*v.level*unit*.047
   const sag=unit*.055/(.62+info.length)
   const bend=(l>>1)===(r>>1)?(layout.frames[l>>1].right?-1:1)*unit*.13:0
   wire.beginPath();wire.moveTo(x,y)
   wire.bezierCurveTo(x+(X-x)*.33+bend,y+sag+wobble,X-(X-x)*.33+bend,Y+sag-wobble,X,Y)
   wire.strokeStyle='#ffffffab';wire.lineWidth=3.6+v.level*2;wire.stroke()
   wire.strokeStyle=inks[f];wire.lineWidth=1.7+v.level*2;wire.stroke()
   dots.set(l*5+f,[inks[f],v.level]);dots.set(r*5+g,[inks[f],v.level])
   sound.play(i,info,v.level,$('voice').value,f)
 }
 bursts.clear()
 strings.forEach((v,i)=>{
   if(i>=voices[i%5]*5&&v.key){
     sound.play(i,null,0,$('voice').value);v.key=null;v.level=0
   }
 })
 hands.forEach((h,j)=>{
   if(!h)return
   const frame=layout.frames[j>>1]
   h.forEach(([x,y],f)=>{
     const [color,energy]=dots.get(j*5+f)||[inks[f],0]
     wire.beginPath()
     wire.arc((frame.x+x)*unit,(frame.y+y)*unit,Math.max(2.6,unit*.012)+energy*3,0,2*Math.PI)
     wire.fillStyle=color;wire.fill();wire.strokeStyle='#fff';wire.lineWidth=1.2;wire.stroke()
   })
   if(seatCount()===2||rule.mode==='custom')badge(h,j,unit,!!hands[j^1],drawings[j>>1])
 })
 requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
