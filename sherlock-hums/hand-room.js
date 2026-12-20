import {stringCamera} from './string-camera.js?v=doll3'
import {Duet} from './duet.js?v=307e5605548a'

import {Hands,empty} from './routes.mjs?v=307e5605548a'
const $=id=>document.getElementById(id)
export function session(ui,sound,drawn){
 const dialog=$('dialog')
 const video=id=>$(id).querySelector('video')
 const label=(id,text)=>$('name-'+(ui.localFirst?(side===id?'left':'right'):id)).textContent=text
 const Tracker=ui.Tracker||Hands
 const solo=ui.solo||'Solo · Mirror partner'
 let muted=false,doublePaper=false,tracker=new Tracker()
 let duet,side='left',remote='right',liveCam=false,local=drawn('left'),other=empty(),otherAt=0,drawing=true
 function status(message){$('status').textContent=message}
 function pressed(id,on,word){
  $(id).setAttribute('aria-pressed',String(on))
  $(id).textContent=word+(on?' on':' off')
 }
 async function audible(force=false){
  if(!sound||!force&&muted)return
  if(!force&&sound.enabled&&sound.ctx?.state==='running')return
  try{await sound.enable();pressed('sound',true,'Sound')}
  catch{status('Tap Sound to enable audio.')}
 }
 function stopTracking(){
  liveCam=false;tracker=new Tracker();local=drawn(side,doublePaper);ui.reset()
 }
 function stream(id,stream){
  const v=video(id)
  if(v.srcObject!==stream)v.srcObject=stream
  v.muted=!sound||id===side
  v.hidden=!stream?.getVideoTracks().length
  if(stream)v.play().catch(()=>{})
  if(id!==side)return
  if(!stream?.getVideoTracks().length){
    stopTracking()
  }else if(!liveCam){
    local=empty();liveCam=true;ui.reset()
  }
 }
 function track(hands,labels){
  const visible=tracker.read(hands,labels)
  return ui.Tracker?visible:hands
 }
 $('mask').onchange=()=>duet.mesh.camera?.feed.setMode($('mask').value)
 function setup(){
  duet=new Duet({
    label:ui.label,
    maskCamera:source=>stringCamera(source,$('mask').value,track,(message,mode)=>{
      if(mode)$('mask').value=mode
      status(message)
    }),
    media(m){
      if(sound){
        pressed('mic',m.mic,'Mic')
        $('mic').disabled=m.busy
      }
      pressed('camera',m.cam,'Camera')
      $('camera').disabled=m.busy
      if(m.error)status(m.error)
    },
    stream,mediaStatus(s){if(s==='failed')status('Restoring video…');if(s==='connected')status('Duet · '+duet.room)},
    waiting(room,host){
      if(!host)local=drawn('right',doublePaper)
      side=host?'left':'right';remote=host?'right':'left'
      label(side,'You');label(remote,'Mirror')
      $('join').hidden=$('host').hidden=true;$('leave').hidden=false
      status(host?'Opening room…':'Joining '+room+'…')
    },
    ready(room){
      $('copy').hidden=false;$('copy').textContent=room+' · Copy link'
      status('Waiting for a partner')
    },
    pending(){status('Waiting for the host to admit you')},
    ask(yes,no){
      $('joinForm').hidden=true;$('request').hidden=false
      $('accept').onclick=()=>{dialog.close();yes();audible()}
      cancel=no;dialog.showModal()
    },
    live(){
      $('copy').hidden=true
      label(remote,'Partner')
      status('Duet · '+duet.room);other=empty();otherAt=0
      ui.live?.()
    },
    fingers(data,virtual,cast){otherAt=performance.now();other=data;drawing=virtual;ui.cast?.(cast)},
    route:ui.route,note:ui.note,
    end(reason){
      stopTracking();local=drawn('left',doublePaper);dialog.close()
      if(sound){sound.mute();pressed('sound',false,'Sound')}
      for(const id of ['left','right']){video(id).srcObject=null;video(id).hidden=true}
      side='left';remote='right';other=empty();drawing=true;ui.reset()
      label(side,'You');label(remote,'Mirror')
      $('copy').hidden=$('leave').hidden=true
      $('join').hidden=$('host').hidden=false
      status(!sound&&reason==='Partner left. Camera and mic off.'?'Partner left. Camera off.':reason||solo)
      if(!leaving)setup()
      history.replaceState(null,'',location.pathname+location.search)
    }
  })
 }
 setup()
 function openRoom(code){
  if(duet.closed)setup()
  if(liveCam||duet.mesh.tracks.audio||duet.mesh.waiting.size){
    // Keep the solo preview on the host side. Nobody sees it before admission.
    if(code)duet.end()
  }
  duet.open(code)
 }
 let cancel=()=>{}
 function askJoin(value=''){
  cancel=()=>{}
  $('joinForm').hidden=false;$('request').hidden=true
  $('code').value=value;dialog.showModal();$('code').focus()
 }
 $('host').onclick=()=>openRoom('')
 $('join').onclick=()=>askJoin()
 $('joinForm').onsubmit=e=>{
  e.preventDefault()
  const code=$('code').value.toUpperCase()
  dialog.close();openRoom(code);audible()
 }
 $('cancel').onclick=()=>{dialog.close();cancel()}
 dialog.oncancel=()=>cancel()
 $('copy').onclick=async()=>{
  const url=new URL('#'+duet.room,location.href).href
  try{await navigator.clipboard.writeText(url);status('Copied · Waiting for a partner')}
  catch{status('Share code '+duet.room)}
 }
 $('leave').onclick=()=>duet.end()
 if(sound)$('sound').onclick=()=>{
  muted=!!sound.enabled
  if(muted){sound.mute();pressed('sound',false,'Sound')}else audible(true)
 }
 if(sound)$('mic').onclick=()=>duet.mesh.toggleMic()
 $('camera').onclick=()=>{if(!liveCam)audible();duet.mesh.toggleCam()}
 let leaving=false
 window.addEventListener('pagehide',()=>{leaving=true;duet.end();sound?.close()})
 window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&sound?.enabled){sound.mute();pressed('sound',false,'Sound')}})
 if(/^#[A-Z]{3}$/i.test(location.hash))askJoin(location.hash.slice(1))

 $('color').onclick=()=>{
  const mono=document.body.classList.toggle('mono')
  $('color').setAttribute('aria-pressed',!mono)
  $('color').textContent=mono?'B&W':'Color'
 }
 return {
  audible,send:data=>duet.send(data),get host(){return duet.host},get paired(){return duet.paired},
  get local(){return local},
  get two(){return doublePaper},
  paper(two){
    doublePaper=two
    if(!liveCam)local=drawn(side,two)
    ui.reset()
  },
  read(now){
    if(liveCam)local=tracker.current(now,doublePaper)
    return {side,remote,liveCam,local,drawing,other:now-otherAt<650?other:empty()}
  }
 }
}
