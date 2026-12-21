import {StickyRoom} from './sticky-room.js'
import {circleRoutes} from './sticky-routes.mjs'
import {radius,seatFrame,paperHands,drawSeat,label} from './sticky-stage.mjs'
import {defaults} from './routes.mjs?v=307e5605548a'
import {fingers,inks,tension,clamp,Instrument} from './strings.mjs?v=circle1'

const $=id=>document.getElementById(id)
const stage=$('stage'),canvas=$('wires'),g=canvas.getContext('2d'),sound=new Instrument()
const press=(el,on)=>el.setAttribute('aria-pressed',String(on))
const status=text=>{$('status').textContent=text}
const videos=new Map(),packets=new Map(),bursts=new Set()
const normalHint=$('hint').textContent
let paper=paperHands(false),drag,cam=false,mono=false,exiting=false
let rule=defaults(),ready=false,room=new StickyRoom({
 status,admit:()=>confirm('Let another player into the circle?'),
 ready(code){
   ready=true
   $('copy').textContent=code+' · Copy';$('copy').hidden=false
   history.replaceState(null,'','#'+code)
   arrange()
 },
 roster(ids){
   for(const id of packets.keys())if(!ids.includes(id))packets.delete(id)
   arrange()
 },
 media({cam:active,mic,busy,error}){
   cam=active
   if(cam)drag=null
   $('camera').disabled=$('mic').disabled=busy
   $('camera').textContent=cam?'Camera on':'Camera off';press($('camera'),cam)
   $('mic').textContent=mic?'Mic on':'Mic off';press($('mic'),mic)
   $('extra-left').hidden=cam;$('color').hidden=!cam&&!videos.size
   $('hint').textContent=error||(busy?'Opening device…':cam?'Show one or two hands. Spread your fingers and move them to bend the notes.':normalHint)
 },
 stream(id,stream){
   let video=videos.get(id)
   if(!stream){
     if(video){video.srcObject=null;video.remove();videos.delete(id)}
   }else{
     if(!video){
       video=document.createElement('video');video.autoplay=video.playsInline=true
       videos.set(id,video);$('feeds').append(video)
     }
     video.muted=id===room.id||!sound.enabled
     video.srcObject=stream
     video.play().catch(()=>{})
   }
   $('color').hidden=![...videos.values()].some(v=>v.srcObject?.getVideoTracks().length)
 },
 receiveHands(id,hands,drawing){packets.set(id,{hands,drawing,at:performance.now()})},
 rule(next){rule=next;showRule()},
 note:i=>pluck(i,false),
 end(reason){
   ready=false
   for(const video of videos.values()){video.srcObject=null;video.remove()}
   videos.clear();packets.clear()
   if(exiting)return
   room=new StickyRoom(this)
   rule=defaults()
   history.replaceState(null,'',location.pathname+location.search)
   $('join').hidden=$('host').hidden=false
   $('copy').hidden=$('leave').hidden=true
   arrange()
   if(reason)status(reason)
 }
})
function count(){return room.ids.length===1?Number($('size').value):room.ids.length}
let frames=[]
function arrange(){
 drag=null
 const n=room.ids.length
 $('practice').hidden=n>1
 status(n>1?n+' / 8 players':ready?'Waiting · Mirror hands':'Solo · Mirror hands')
 frames=Array.from({length:count()},(_,i)=>seatFrame(i,count()))
 stage.dataset.players=n
 showRule()
}
function open(code){
 $('join').hidden=$('host').hidden=true;$('leave').hidden=false
 room.open(code)
}
$('host').onclick=()=>open()
$('leave').onclick=()=>room.close()
$('copy').onclick=async()=>{
 const code=room.code
 try{
   await navigator.clipboard.writeText(location.href)
   $('copy').textContent='Copied'
   setTimeout(()=>{if(room.code===code)$('copy').textContent=code+' · Copy'},1400)
 }catch{status('Invite code · '+code)}
}
$('join').onclick=()=>{$('dialog').showModal();$('code').focus()}
$('cancel').onclick=()=>{$('dialog').close();history.replaceState(null,'',location.pathname+location.search)}
$('joinForm').onsubmit=e=>{e.preventDefault();$('dialog').close();open($('code').value.toUpperCase())}
if(/^#[a-z]{3}$/i.test(location.hash)){
 $('code').value=location.hash.slice(1).toUpperCase();$('join').click()
}
window.addEventListener('pagehide',()=>{exiting=true;room.close();sound.close()})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
$('mic').onclick=()=>room.toggleMic()
$('camera').onclick=()=>room.toggleCam()
$('extra-left').onclick=()=>{
 paper=paperHands(!paper[1]);drag=null
 press($('extra-left'),!!paper[1]);$('extra-left').textContent=paper[1]?'− Hand':'+ Hand'
}
$('size').onchange=()=>{
 room.rule({...rule,picks:rule.picks.map(p=>p==='off'?p:'auto')})
 arrange()
}
$('color').onclick=()=>{mono=!mono;press($('color'),!mono);$('color').textContent=mono?'B&W':'Color'}
async function audible(on=true){
 if(on&&!sound.enabled){
   try{await sound.enable()}catch{status('Sound unavailable.');return}
 }else if(!on)sound.mute()
 press($('sound'),on);$('sound').textContent=on?'Sound on':'Sound off'
 for(const [id,video] of videos){
   video.muted=id===room.id||!on
   if(on&&video.paused)video.play().catch(()=>{})
 }
}
$('sound').onclick=()=>audible(!sound.enabled)
function pluck(i,share=true){
 bursts.add(i)
 const button=document.querySelector('.notes').children[i]
 button.classList.add('struck')
 setTimeout(()=>button.classList.remove('struck'),190)
 if(share)room.pluck(i)
}
for(const [i,name] of fingers.entries()){
 const b=document.createElement('button')
 b.style.setProperty('--note',inks[i]);b.textContent=name;b.title='Pluck '+name+' · '+(i+1)
 b.onclick=()=>{audible();pluck(i)}
 document.querySelector('.notes').append(b)
}
window.addEventListener('keydown',e=>{
 if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('select,input,textarea,dialog')||document.querySelector('dialog[open]'))return
 if(/^[1-5]$/.test(e.key)){audible();pluck(+e.key-1)}
})
function point(e){
 const r=canvas.getBoundingClientRect()
 const seat=room.ids.indexOf(room.id)
 return frames[seat].inverse([(e.clientX-r.left)*1000/r.width,(e.clientY-r.top)*1000/r.height])
}
stage.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0||cam)return
 const [x,y]=point(e)
 if(x<0||x>1||y<0||y>1)return
 let closest=Infinity,slot,index
 paper.forEach((hand,j)=>hand?.forEach(([u,v],i)=>{
   const d=Math.hypot(u-x,v-y)
   if(d<closest){closest=d;slot=j;index=i}
 }))
 if(closest>(paper[1]?.085:.12))index=-1
 drag={x,y,slot,hand:paper[slot],index}
 stage.setPointerCapture(e.pointerId)
 audible()
 if(index>=0)pluck(index)
}
stage.onpointermove=e=>{
 if(!drag||!e.isPrimary)return
 const [x,y]=point(e)
 const d=[x-drag.x,y-drag.y]
 paper[drag.slot]=drag.hand.map((p,i)=>drag.index<0||drag.index===i?p.map((v,k)=>clamp(v+d[k],.04,.96)):p)
}
stage.onlostpointercapture=()=>{drag=null}

const rules=[...document.querySelectorAll('[data-rule]')]
for(const b of rules)b.onclick=()=>room.rule({...rule,mode:b.dataset.rule})
$('swap').onclick=()=>room.rule({...rule,swap:!rule.swap})
function showRule(){
 press($('swap'),rule.swap)
 for(const b of rules)press(b,b.dataset.rule===rule.mode)
 $('ruleHint').textContent={
   pairs:'Match fingers across the circle. Swap turns the far partners.',
   split:'Send different fingers to different partners. Try two hands.',
   reverse:'Thumb to pinky. Index to ring. Middle to middle.',
   custom:'Choose two hand numbers for each color. Missing hands wait.'
 }[rule.mode]
 const patch=$('patch')
 patch.hidden=rule.mode!=='custom'
 if(patch.hidden)return
 patch.replaceChildren()
 fingers.forEach((name,i)=>{
   const row=document.createElement('label'),a=document.createElement('select'),b=document.createElement('select')
   row.append(name,a,b);patch.append(row)
   a.ariaLabel=name+' from hand';b.ariaLabel=name+' to hand'
   a.add(new Option('Auto','auto'));a.add(new Option('Off','off'))
   const [first,second]=rule.picks[i].split(':')
   for(let j=1;j<=count()*2;j++){
     a.add(new Option(j,j));if(j!==Number(first))b.add(new Option(j,j))
   }
   a.value=first;b.disabled=!second
   if(second)b.value=second
   a.onchange=b.onchange=()=>{
     const picks=rule.picks.slice()
     const end=b.value===a.value?(a.value==='1'?'2':'1'):b.value
     picks[i]=Number(a.value)?[a.value,end].sort((x,y)=>x-y).join(':'):a.value
     room.rule({...rule,picks})
   }
 })
}
arrange()
new ResizeObserver(()=>{
 const px=Math.ceil(stage.clientWidth*Math.min(2,window.devicePixelRatio||1))
 if(px&&canvas.width!==px)canvas.width=canvas.height=px
}).observe(stage)
let previous=[],last=0
function draw(now){
 const dt=clamp((now-last)/1000,.001,.1)
 last=now
 const mine=room.hands(now)??paper
 room.sendHands(mine,!cam)
 const hands=[],seats=[]
 g.setTransform(canvas.width/1000,0,0,canvas.height/1000,0,0)
 g.clearRect(0,0,1000,1000)
 g.save()
 g.beginPath();g.arc(500,500,radius,0,2*Math.PI)
 g.fillStyle='#f1eeff';g.fill();g.clip()
 for(const [i,frame] of frames.entries()){
   const id=room.ids[i]??room.id
   const me=id===room.id,remote=packets.get(id)
   const pair=me?mine:remote&&now-remote.at<1100?remote.hands:[null,null]
   const drawing=me?!cam:remote?.drawing
   hands.push(...pair);seats.push(pair)
   drawSeat(g,frame,i,pair,drawing,videos.get(id),mono)
 }
 const tips=hands.map((hand,i)=>hand?.map(frames[i>>1].project))
 const routes=circleRoutes(hands,rule)
 const next=[]
 routes.forEach(([l,f,r,k],i)=>{
   const a=tips[l][f],b=tips[r][k]
   const info=tension(a.map(x=>x/1000),b.map(x=>x/1000),f,0)
   info.pitch*=2**(info.length*.67)
   const key=[l,f,r,k].join('.'),prev=previous[i]
   let energy=0
   if(prev?.key===key){
     const motion=Math.hypot(a[0]-prev.a[0],a[1]-prev.a[1],b[0]-prev.b[0],b[1]-prev.b[1])
     energy=Math.max(prev.energy*Math.exp(-dt*4),clamp((motion-1.2)/33))
   }
   if(bursts.has(f))energy=1
   next.push({key,a,b,energy})
   sound.play(i,info,energy,$('voice').value,f)
   const bend=.085+(energy*.11*Math.cos(now*.043+i))
   g.beginPath();g.moveTo(...a)
   g.quadraticCurveTo((a[0]+b[0])*.5+(b[1]-a[1])*bend,(a[1]+b[1])*.5-(b[0]-a[0])*bend,...b)
   g.lineWidth=3+4*energy;g.strokeStyle=inks[f];g.stroke()
 })
 for(let i=next.length;i<previous.length;i++)sound.play(i,null,0)
 previous=next;bursts.clear()
 for(const hand of tips)hand?.forEach(([x,y],i)=>{
   g.beginPath();g.arc(x,y,hands.length>10?6.7:8,0,2*Math.PI)
   g.lineWidth=2.2;g.strokeStyle='#fff';g.stroke();g.fillStyle=inks[i];g.fill()
 })
 g.restore()
 frames.forEach((frame,i)=>label(g,frame,i,room.ids[i]===room.id,seats[i],rule.mode==='custom'))
 const live=hands.flatMap((h,i)=>h?[i+1]:[]).join(',')
 if(stage.dataset.hands!==live){stage.dataset.hands=live;stage.dataset.handCount=hands.filter(Boolean).length}
 if(+stage.dataset.strings!==routes.length)stage.dataset.strings=routes.length
 requestAnimationFrame(draw)
}
requestAnimationFrame(draw)
