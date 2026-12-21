import {stylePlate} from './identities.js?v=307e5605548a'
import {acts,countIn,parts,book,role,verbs,words,clamp,fresh,visible,tick,action,instruction} from './repertoire.mjs?v=4'
import {plate,clearCuts} from './plates.js?v=6'
import {Tracker,safe} from './tracking.js?v=5'
import {Room} from './room.js?v=5'
import {CameraMasks} from './camera-masks.js'
import {mount,validCard} from './improv.js?v=8'
const masks=new CameraMasks()
const $=id=>document.getElementById(id)
const people=$('people'),panel=people.parentElement
const invitation=new URLSearchParams(location.search).get('join')
const face=$('print'),initial=()=>({p:[.5,.5],seen:false,manual:false,jaw:false})
const media=new Map(),signals=new Map(),held=new Set()
let state=null,room,tracker,live,pad=initial(),manualUntil=0,trackValue,course,revision=-1
let last=0,transmitted=0,audio,beat=-1,event=-1,sung=-1,painted=-1
const me=()=>room.ids.indexOf(room.id)
const inputs=()=>room.ids.map(id=>signals.get(id)||initial())
const videos=()=>room.ids.map(id=>{
 const canvas=media.get(id)?.canvas
 return canvas?.hidden?null:canvas
})
const tell=t=>$('signal').textContent=t
const active=(id,v)=>$(id).setAttribute('aria-pressed',v)
const set=(el,msg)=>{if(el.textContent!==msg)el.textContent=msg}
function tone(note,length=.12){
 if(!audio||audio.state!=='running'||$('sound').getAttribute('aria-pressed')!=='true')return
 const o=audio.createOscillator(),f=audio.createGain(),t=audio.currentTime
 o.type='sine';o.frequency.value=146.83*2**(note/12)
 f.gain.setValueAtTime(0,t);f.gain.linearRampToValueAtTime(.094,t+.018);f.gain.exponentialRampToValueAtTime(.0001,t+length)
 o.connect(f).connect(audio.destination);o.start();o.stop(t+length+.02)
}
$('sound').onclick=async()=>{
 if(!window.AudioContext)return tell('Tones unavailable.')
 audio??=new AudioContext()
 await audio.resume()
 active('sound',$('sound').getAttribute('aria-pressed')!=='true')
 tone(12)
}
for(const [j,q] of book.entries()){
 const link=document.createElement('a')
 link.href=location.pathname+'#'+q.id
 link.innerHTML=`<div class="label"><span>Fig. ${j+1}</span><span>${q.kind==='none'?'improv':q.kind}</span></div><canvas width="500" height="300"></canvas><b>${q.name}</b>`
 link.onclick=e=>{e.preventDefault();choose(j)}
 stylePlate(link.querySelector('canvas'),j)
 $('plates').append(link)
 $('game').add(new Option(q.name,j))
}
// The room owns the camera. Only change the tracking worker when its input changes.
function reconnect(){
 const kind=live&&book[state?.game]?.kind
 if(tracker?.active&&tracker.kind===kind)return
 tracker?.close()
 tracker=null;trackValue=null
 const status=$('tracking')
 set(status,live?'Camera on':'')
 if(!kind||kind==='none')return
 try{
   tracker=new Tracker(room.mesh.camera.source,kind,(v,msg)=>{
     trackValue=v
     set(status,msg)
   })
 }catch{set(status,'Camera on · use manual controls')}
}
function person(id){
 if(media.has(id))return media.get(id)
 const el=document.createElement('div'),video=document.createElement('video'),cap=document.createElement('span')
 el.className='actor';video.className='empty';video.playsInline=true;video.autoplay=true;video.muted=id===room.id
 const canvas=masks.sync(video)
 el.append(video,canvas,cap);$('people').append(el)
 const a={el,video,canvas,cap};media.set(id,a);return a
}
function roster(ids){
 course?.roster(ids)
 for(const [id,a] of media)if(!ids.includes(id)){masks.remove(a.video);a.video.srcObject=null;a.el.remove();media.delete(id);signals.delete(id)}
 ids.forEach((id,i)=>{
   const a=person(id);a.cap.textContent=(i+1)+(room.id===id?' · You':'')
   a.canvas.setAttribute('aria-label',a.cap.textContent+' camera')
   if($('people').children[i]!==a.el)$('people').insertBefore(a.el,$('people').children[i]||null)
 })
 $('network').textContent=ids.length===1?'Solo · 1–5 players':ids.length+' / 5 · '+room.code
 if(room.host&&state)choose(state.game,state.slow)
}
function setup(){
 room=new Room({
   stream(id,stream){
     const {video}=person(id)
     video.srcObject=stream;const cam=!!stream?.getVideoTracks().length
     video.classList.toggle('empty',!cam)
     masks.sync(video)
     if(stream)playFeed(video)
     if(id===room.id&&cam!==live){
       live=cam;reconnect()
       if(!cam){pad=initial();signals.set(id,pad)}
     }
   },
   media({mic,cam,busy,error}){
     active('cam',cam);active('mic',mic)
     const opening=busy&&room.mesh.waiting.has('video')
     $('cam').disabled=opening
     $('mic').disabled=busy&&room.mesh.waiting.has('audio')
     set($('camLabel'),opening?'Opening…':cam?'Camera on':error?.startsWith('Camera')?'Retry camera':'Turn on camera')
     $('cam').title=cam?'Turn off camera':'Share video with the room'
     set($('mic'),$('mic').disabled?'Opening…':mic?'Mic on':'Mic off')
     tell(error||'')
   },
   status(t){$('network').textContent=t},
   ready(code){
     $('join').hidden=$('invite').hidden=true;$('leave').hidden=$('copy').hidden=false
     $('copy').textContent=code+' · Copy link'
     $('network').textContent='Room open · '+code
   },
   admit:()=>confirm('Admit a player to this room? They will see and hear any enabled cameras and microphones.'),
   roster,
   receive(type,data,id){
     if(type==='input'){
       const value=safe(data)
       if(value)signals.set(id,value)
     }
     if(type==='action'&&room.host&&state&&data?.game===state.game)dispatch(data.type,data.value,room.ids.indexOf(id))
     if(type==='frame'&&!room.host){
       if(data===null){if(state)show(null);return}
       if(!data||!Number.isInteger(data.game)||!book[data.game]||data.n!==room.ids.length)return
       if(state?.game!==data.game||state?.serial!==data.serial)show(data)
       else state=data
       if(data.card&&data.rev!==revision&&validCard(data.card)){course?.update(data.card);revision=data.rev}
     }
   },
   end(reason){
     live=false;tracker?.close();tracker=null;masks.close();$('listen').hidden=true
     $('copy').hidden=$('leave').hidden=true;$('join').hidden=$('invite').hidden=false
     const game=state?.game
     state=null;signals.clear();setup();choose(game??null);$('network').textContent=reason
   }
 },'little-anatomy-v2')
 masks.install(room)
 roster(room.ids)
}
setup()
$('invite').onclick=()=>room.open()
$('join').onclick=()=>$('door').showModal()
$('door').querySelector('button[type=button]').onclick=()=>$('door').close()
$('door').querySelector('form').onsubmit=e=>{
 e.preventDefault()
 const code=$('door').querySelector('input').value.toUpperCase()
 $('door').close()
 if(live||room.mesh.tracks.audio||room.mesh.waiting.size){room.close('Joining with camera and mic off')}
 room.open(code)
}
$('copy').onclick=async()=>{
 const url=new URL(location.pathname,location.origin)
 url.searchParams.set('join',room.code)
 try{await navigator.clipboard.writeText(url.href);$('network').textContent='Room link copied'}catch{$('network').textContent='Share '+room.code}
}
$('leave').onclick=()=>room.close('Left room · camera and mic off')
function playFeed(video){
 video.play().catch(e=>{
   if(e.name!=='AbortError'&&video.isConnected&&video.srcObject)$('listen').hidden=false
 })
}
$('listen').onclick=()=>{
 $('listen').hidden=true
 for(const {video} of media.values())if(video.srcObject)playFeed(video)
}
$('cam').onclick=()=>room.mesh.toggleCam()
$('mic').onclick=()=>room.mesh.toggleMic()
function dispatch(type,value,index=me()){
 if(!state||state.over)return
 if(!room.host)return room.emit('action',{game:state.game,type,value})
 if(type==='begin'){if(state.waiting){state.waiting=false;state.a=state.t}return}
 if(type==='card'&&state.game===11&&validCard(value)){
   state.card=value;state.rev=(state.rev||0)+1;course?.update(value)
 }else action(state,inputs(),index,type,value)
}
function button(title,type,value,hold=false){
 const b=document.createElement('button')
 b.textContent=title;b.dataset.key=value;b.dataset.kind=type
 if(hold){
   const toggle=on=>{
     if(on){held.add(value);pad.seen=true}else held.delete(value)
     b.classList.toggle('active',on)
   }
   b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);toggle(true)}
   b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>toggle(false)
   b.onkeydown=e=>{if(['Space','Enter'].includes(e.code)){e.preventDefault();toggle(true)}}
   b.onkeyup=b.onblur=()=>toggle(false)
 }else b.onclick=()=>dispatch(type,value)
 $('controls').append(b)
}
$('color').onclick=()=>{
 const bw=document.body.classList.toggle('bw')
 active('color',!bw);$('color').textContent=bw?'B&W':'Color'
}
let controlsKey='',position
function compose(s){
 const isMine=role(s)===me(),count=countIn(s)
 const key=[s.turn,s.waiting,isMine].join()
 face.classList.toggle('awake',!!s.awake)
 if(key!==controlsKey){
   controlsKey=key
   $('controls').replaceChildren()
   $('slow').hidden=!!s.awake
   if(s.awake){
     acts.forEach((name,i)=>button(name,'act',i))
     $('how').textContent='Drag the face or use the arrow keys. Cue an action together. Restart clears the prints.'
   }else if(!s.waiting&&isMine)button('Print · '+words[verbs[s.k]],'pose',s.k)
 }
 set($('cue'),s.waiting?(live?'Center your face':'Camera or paper'):instruction(s,me()))
 if(!s.awake)set($('how'),live?'Watch the live cuts. After 3, 2, 1, hold the expression or tap Print.':'Use the camera or keep the paper face. After 3, 2, 1, tap Print.')
 set($('tally'),s.waiting?'Five cuts · one face':s.awake?'5 / 5 · Perform':
   'Cut '+(s.turn+1)+' / 5 · '+(count?'Ready in '+count:'Hold now'))
 set($('takes'),s.awake?'Drag to move':s.waiting?'':'Seat '+(role(s)+1)+' · '+parts[s.k])
 for(const b of $('controls').children){
   b.disabled=!s.awake&&!!count
   if(s.awake)activeButton(b,+b.dataset.key===s.act)
 }
 if(!s.awake&&!s.waiting&&count!==beat){beat=count;tone(count?9:17)}
}
function activeButton(b,on){if(b.getAttribute('aria-pressed')!==String(on))b.setAttribute('aria-pressed',on)}
function show(s){
 clearCuts()
 position=null;controlsKey=''
 document.body.dataset.game=s?String(s.game):'catalog'
 $('pick').hidden=!s
 $('takes').textContent=''
 $('memory').textContent=s?.game===0?'Each browser keeps five crops until restart or exit.':''
 $('begin').textContent=s?.game===0?'Start countdown':'Begin'
 state=s;painted=-1;event=-1;beat=-1;sung=-1;held.clear();pad=initial();manualUntil=0;revision=-1
 course?.close();course=null
 $('rehearse').hidden=true;$('rehearse').replaceChildren()
 $('play').hidden=!s;$('catalog').hidden=!!s
 const parent=s?panel:$('catalog')
 if(people.parentElement!==parent){
   if(s)panel.insertBefore(people,$('memory'))
   else parent.prepend(people)
   for(const {video} of media.values())if(video.srcObject)playFeed(video)
 }
 history.replaceState(null,'',location.pathname+(s?'#'+book[s.game].id:''))
 document.title=(s?book[s.game].name+' · ':'')+'outta body · Game Deck'
 reconnect()
 if(!s)return
 const j=s.game,q=book[j]
 const look=$('treatment')
 for(const option of look.options){
   option.hidden=option.disabled=j===0?option.value==='original':['tear','op','ink'].includes(option.value)
 }
 if(look.selectedOptions[0].disabled)look.value=j===0?'tear':'original'
 $('begin').hidden=!s.waiting
 $('game').value=j
 $('game').disabled=$('home').disabled=$('slow').disabled=$('restart').disabled=$('again').disabled=!room.host
 $('again').textContent=room.host?'Another round ↻':'Waiting for the host'
 $('name').textContent=q.name;$('tag').textContent=q.tag;$('how').textContent=q.how
 $('controls').replaceChildren();$('box').hidden=j===11;$('prompt').hidden=j!==11
 $('slow').hidden=false;active('slow',s.slow)
 if(j===0){
   $('name').innerHTML='<span>Exquisite</span> <span>Assembly</span>'
   compose(s)
 }
 if(j===1)button('Hold open','hold','jaw',true)
 if(j===2){button('Blink','hold','blink',true);button('Steal','hold','pinch',true)}
 if(j===3)button('Stamp','stamp',0)
 if(j===6){button('Light','choice',1);button('Dark','choice',0)}
 if(j===7)button('Beat','beat',0)
 if(j===8)for(let k=0;k<5;k++)button(String(k+1),'guess',k)
 if(j===11){
   $('rehearse').hidden=false
   course=mount($('rehearse'),value=>dispatch('card',value),s.n,(name,direction,line)=>{
     $('assignment').textContent=name;$('direction').textContent=direction
     $('returned').textContent=line
   })
   course.roster(room.ids)
   $('quick').onclick=()=>course.advance()
   $('another').onclick=()=>course.change()
 }
 $('finish').hidden=true
}
function choose(game,slow=false){
 if(!room.host)return tell('The host chooses the next experiment.')
 const s=game===null?null:{...fresh(game,room.ids.length,slow),serial:Math.random(),waiting:[0,5,7,8].includes(game)}
 show(s)
 if(s&&game===11)course.open()
 if(room.links.size)room.emit('frame',s?visible(s):null)
 window.scrollTo(0,0)
}
$('game').onchange=e=>choose(+e.target.value)
$('home').onclick=()=>choose(null)
$('begin').onclick=()=>dispatch('begin')
$('again').onclick=$('restart').onclick=()=>choose(state.game,state.slow)
$('slow').onclick=()=>choose(state.game,!state.slow)
function move(e){
 const box=face.getBoundingClientRect()
 if(state?.awake){
   const cx=((e.clientX-box.x)/box.width*1000-257)/486
   const cy=((e.clientY-box.y)/box.height*600-204)/188
   position=[clamp(cx),clamp(cy)]
   return
 }
 pad={manual:true,seen:true,p:[clamp((e.clientX-box.x)/box.width),clamp((e.clientY-box.y)/box.height)]}
 manualUntil=performance.now()+2300
}
face.onpointerdown=e=>{face.setPointerCapture(e.pointerId);move(e)}
face.onpointermove=e=>{if(face.hasPointerCapture(e.pointerId))move(e)}
face.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault()
 if(state?.awake)pad.p=position||state.center
 pad={manual:true,seen:true,p:[clamp(pad.p[0]+.04*((e.key==='ArrowRight')-(e.key==='ArrowLeft'))),clamp(pad.p[1]+.055*((e.key==='ArrowDown')-(e.key==='ArrowUp')))]}
 if(state?.awake)position=pad.p
 manualUntil=performance.now()+3000
}
function frame(now){
 const dt=Math.min(.15,(now-last)/1000);last=now
 if(state){
   const z=state.game
   const value={...initial(),...trackValue,seen:!!trackValue||pad.seen}
   if(!trackValue||now<manualUntil)Object.assign(value,pad)
   if(z===1&&!live)value.seen=true
   if(value.pose&&!value.manual)value.p=value.pose[state.joint]||[.5,.5]
   for(const k of held)value[k]=true
   signals.set(room.id,value)
   const rows=inputs()
   if(position&&state.awake&&(room.host||now-transmitted>64)){
     dispatch('move',position);position=null
   }
   if(room.host)tick(state,rows,dt)
   if(now-transmitted>64&&room.ids.length>1){
     room.emit('input',value)
     if(room.host)room.emit('frame',visible(state))
     transmitted=now
   }
   const s=room.host?visible(state):state
   if(s.n===rows.length){
     const elapsed=s.t-s.a
     if(s.event!==event){
       if(event>=0)tone(7+s.points%6*2,.3)
       event=s.event;beat=-1
     }
     if(!s.waiting&&z===7&&Math.floor(elapsed/.6)!==beat&&elapsed<2.4){
       beat=Math.floor(elapsed/.6);tone(beat===0?19:12)
     }
     if(z===1&&now-sung>285&&!s.over){
       rows.forEach((q,j)=>{if(q.jaw)tone(7+j*4+s.turn%3*2,.38)})
       if(rows.length===1&&s.turn%2)tone(14+s.turn%3*2,.38)
       sung=now
     }
     if(z!==11){
       $('begin').hidden=!s.waiting
       if(z===0)compose(s)
       else {
         set($('cue'),s.waiting?'Ready when you are':instruction(s,me()))
         set($('tally'),s.points+' '+(s.points===1?'point':'points')+' · '+(s.feedback||'Take one'))
         for(const b of $('controls').children){
           b.disabled=!!s.waiting||(z===3||z===7||z===8)&&role(s)!==me()||z===8&&elapsed<3.6||z===6&&(s.ready.includes(me())||!!s.result)
         }
       }
     }
     if(s.over){
       $('finish').hidden=false;set($('result'),s.points+' / '+s.turn+' together')
     }else if(now-painted>40){
       painted=now
       plate(face,s,rows,videos(),me())
     }
   }
 }else if(room.host&&room.ids.length>1&&now-transmitted>300){
   room.emit('frame',null);transmitted=now
 }
 requestAnimationFrame(frame)
}
const first=book.findIndex(q=>q.id===location.hash.slice(1))
if(first!==-1)choose(first)
else $('catalog').prepend(people)
window.addEventListener('hashchange',()=>{
 const game=book.findIndex(q=>q.id===location.hash.slice(1))
 if(room.host&&game!==-1&&state?.game!==game)choose(game)
})
if(/^[A-Z]{3}$/.test(invitation||'')){$('door').querySelector('input').value=invitation;$('door').showModal()}
window.onpagehide=()=>{clearCuts();room.close();masks.close();tracker?.close();course?.close();audio?.close()}
window.onpageshow=e=>{if(e.persisted)location.reload()}
window.onblur=()=>held.clear()
requestAnimationFrame(frame)
