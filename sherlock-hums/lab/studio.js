import {Room} from './room.js?v=5'
import {CameraMasks} from './camera-masks.js'
import {mount,validCard} from './improv.js?v=8'

const masks=new CameraMasks()
const $=id=>document.getElementById(id)
const tiles=new Map()
let room,state,revision=0,mediaError
const course=mount($('rehearse'),offer,1,()=>{},{studio:true})
const notice=text=>{$('notice').textContent=text}

// The host serializes turns. A delayed AI reply must not replace a newer scene.
function offer(value){
 if(room.host)publish(value)
 else room.emit('action',{revision,value})
}
function publish(value){
 state=value
 revision++
 course.update(value,room.ids.length)
 room.emit('frame',{revision,value})
}
function receive(type,data,id){
 if(!validCard(data?.value)||!Number.isSafeInteger(data.revision))return
 if(room.host&&type==='action'){
   if(data.revision===revision)publish(data.value)
   else room.emit('frame',{revision,value:state},id)
 }else if(!room.host&&type==='frame'){
   state=data.value
   revision=data.revision
   course.update(state,room.ids.length)
 }
}

function tile(id){
 if(tiles.has(id))return tiles.get(id)
 const el=document.createElement('figure'),cap=document.createElement('figcaption'),video=document.createElement('video')
 video.muted=id===room.id;video.autoplay=true;video.playsInline=true
 el.append(video,masks.sync(video),cap)
 const person={el,cap,video}
 tiles.set(id,person)
 return person
}
function stream(id,src){
 const {video,el}=tile(id)
 video.srcObject=src
 masks.sync(video)
 el.classList.toggle('live',!!src?.getVideoTracks().length)
 if(src)video.play().catch(()=>{$('listen').hidden=false})
}
function roster(ids){
 course.roster(ids)
 for(const [id,{el,video}] of tiles){
   if(ids.includes(id))continue
   masks.remove(video);video.srcObject=null;el.remove();tiles.delete(id)
 }
 ids.forEach((id,i)=>{
   const {el,cap}=tile(id)
   el.classList.toggle('self',id===room.id)
   cap.textContent=i+1+(id===room.id?' · You':'')
   if(id===room.id&&!el.querySelector('.preview')){
     const preview=document.createElement('button')
     preview.className='preview'
     preview.textContent='Turn on camera'
     preview.onclick=()=>$('cam').click()
     el.append(preview)
   }
   $('people').append(el)
 })
 $('people').dataset.count=ids.length
 $('network').textContent=room.code?ids.length+' / 5':'Solo'
 if(state)course.update(state,ids.length,false)
 if(room.host&&state&&ids.length>1)room.emit('frame',{revision,value:state})
}
function controls(open){
 $('copy').hidden=$('leave').hidden=!open
 $('invite').hidden=$('join').hidden=open
 $('invite').disabled=$('join').disabled=false
}
function setup(){
 room=new Room({
   stream,roster,receive,
   media({mic,cam,busy,error}){
     for(const [id,on] of [['cam',cam],['mic',mic]]){
       $(id).setAttribute('aria-pressed',on)
       $(id).textContent=(id==='cam'?'Camera':'Mic')+(on?' on':' off')
       $(id).disabled=busy
     }
     const preview=$('people').querySelector('.preview')
     if(preview){
       preview.hidden=cam
       preview.disabled=busy
     }
     if(error||mediaError)notice(error)
     mediaError=error
   },
   status(t){notice(t)},
   ready(code){
     controls(true)
     $('copy').textContent=code+' · Copy link'
     $('network').textContent=room.ids.length+' / 5'
     notice('')
   },
   admit:()=>confirm('Admit a player? They will see the exercise, offers and any active cameras and microphones.'),
   end(reason){
     controls(false)
     $('listen').hidden=true
     course.resetModel()
     masks.close()
     setup()
     notice(reason)
   }
 },'gamebrain-improv-v2')
 masks.install(room)
 roster(room.ids)
}

function openRoom(code){
 if(code){
   // Joining a different room always starts with the camera and microphone off.
   room.close('Joining…')
   $('offers').reset()
 }
 $('invite').disabled=$('join').disabled=true
 room.open(code)
}
$('invite').onclick=()=>openRoom()
$('join').onclick=()=>$('door').showModal()
$('door').querySelector('button[type=button]').onclick=()=>$('door').close()
$('door').querySelector('form').onsubmit=e=>{
 e.preventDefault()
 const code=e.target.querySelector('input').value.toUpperCase()
 $('door').close()
 openRoom(code)
}
$('copy').onclick=async()=>{
 const url=new URL('./improv.html?join='+room.code,location.href)
 try{await navigator.clipboard.writeText(url.href);notice('Link copied')}
 catch{notice('Share the code '+room.code)}
}
$('leave').onclick=()=>room.close('Left room. Camera and mic off.')
$('cam').onclick=()=>room.mesh.toggleCam()
$('mic').onclick=()=>room.mesh.toggleMic()
$('color').onclick=()=>{
 const mono=$('people').classList.toggle('mono')
 $('color').setAttribute('aria-pressed',!mono);$('color').textContent=mono?'B&W':'Color'
}
$('listen').onclick=async()=>{
 $('listen').hidden=true
 for(const {video} of tiles.values())if(video.srcObject)video.play().catch(()=>{$('listen').hidden=false})
}
$('browse').onclick=course.browse
$('shuffle').onclick=course.change
setup()
const code=new URLSearchParams(location.search).get('join')
const invited=/^[A-Z]{3}$/.test(code||'')
course.open({waiting:invited})
if(invited){
 $('door').querySelector('input').value=code
 $('door').showModal()
 history.replaceState(null,'',location.pathname)
}
window.onpagehide=()=>{room.close();masks.close();course.close()}
window.onpageshow=e=>{if(e.persisted)location.reload()}
