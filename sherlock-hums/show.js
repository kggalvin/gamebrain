import {OvertureAudio} from './overture-audio.js?v=witness1'
import {skins,exhibits,chosen} from './overture.mjs'
import {props} from './room-objects.js'
import {AntVoices} from './earshot.mjs?v=e1652c58446c'
import {inNest,nestIndex} from './colony.mjs?v=fresh1'
import {rooms,roomIndex} from './scenes.mjs?v=cr2'
import {FilmStage,foley} from './cinema-stage.js?v=cr3'
import {StageCameras,portraitFeed} from './stage-camera.js?v=table1'
import {Parlour} from './parlour.js?v=intro1'
import * as bill from './playbill.js?v=witness1'
import {publicMurder} from './murder.mjs?v=witness1'
import {call,disconnect} from './transport.js?v=witness1'
import {ask,configured} from '../playtest/ai.js'
import {produceCues,continueCues,cueShift} from './show-cues.mjs?v=fresh1'
import {Voices} from './voices.js?v=fresh1'
import {Mesh} from './mesh.js?v=inputs1'
import {Choir} from './choir.js?v=96dde2dd0d50'
import {Ritual} from './ritual.js?v=e585a27fa6e7'
import {ShoulderCast,partnerPortrait} from './shoulder-art.js?v=mask1'
import qr from './qr.js?v=995bac9b348a'
import {$,esc,icon,btn,line,rules,guest,formatName,shoulderName,jamName,programme,publicShoulder,renderBoard,renderFile} from './ui.js?v=fresh1'
import * as original from './art.js?v=995bac9b348a'
const wire=document.documentElement.hasAttribute('data-wire')
// Register controls immediately, even when the portrait mesh is still in flight.
let cameras,parlour,filmStage
import {fetchEdition} from './bulletin.mjs?v=cr2'
import {scripts,programmeOrder} from './cinema.mjs?v=cr3'
const piece=document.documentElement.dataset.piece
const farm=document.documentElement.hasAttribute('data-ants')
const chooser=farm?'ants':piece||(wire?'murder':'mystery')
const nestHome=wire&&!piece&&!farm&&new URLSearchParams(location.search).get('game')==='ants'
if(nestHome){
  $('showname').innerHTML='<span>The Queen Is Dead</span>'
  document.querySelector('.genre').textContent='A murder in the ant colony'
}
const openingEnabled=chooser==='murder'&&wire&&!nestHome
const overture=new OvertureAudio()
const filmHome=chooser==='film'
if(filmHome){
 document.body.classList.add('filmHome')
 $('showname').innerHTML='<span>Cold Read</span>'
 document.title='Cold Read · Game Deck'
 const initial=scripts.findIndex(script=>script.set===new URLSearchParams(location.search).get('scene'))
 const choice=document.createElement('div')
 choice.className='filmChoice'
 choice.innerHTML=bill.scenePicker('firstScene',initial<0?programmeOrder[0]:initial)+'<div id="sceneCredit"></div>'
 document.querySelector('.genre').replaceWith(choice)
 const label=()=>{$('sceneCredit').innerHTML=bill.filmSource(scripts[+$('firstScene').value])}
 $('firstScene').onchange=()=>{label();rememberScene(+$('firstScene').value)}
 label()
 document.querySelector('#front footer').innerHTML='<span>Camera &amp; mic optional · No recording</span>'
 document.querySelector('#front [data-do=host]').firstChild.textContent='Direct '
 document.querySelector('#front [data-do=demo]').firstChild.textContent='Read solo '
 $('playClip').hidden=true
}
function rememberScene(i){
 if(!filmHome||!scripts[i])return
 $('firstScene').value=String(i)
 $('sceneCredit').innerHTML=bill.filmSource(scripts[i])
 const url=new URL(location.href)
 url.searchParams.set('scene',scripts[i].set)
 history.replaceState(null,'',url)
}
const art=wire?import('./wire-art.js?v=f1d4902175fa').catch(()=>original):Promise.resolve(original)
let portrait,bureau
const title=farm?'Ant Farm':piece?document.title.split(' · ')[0]:wire?'Sherlock Hmmms':'Sherlock Hums'
const query=new URLSearchParams(location.hash.slice(1)),stage=query.get('tv')
const roomKey='sherlock-pages-seat-v1:'+location.pathname+':'+chooser, choir=new Choir(), screens=new Map(), peers=new Map()
const screenKey=stage||crypto.getRandomValues(new Uint32Array(3)).join('')
const tv='BroadcastChannel' in window?new BroadcastChannel('SH-'+screenKey):null
const saved=()=>{try{return JSON.parse(sessionStorage.getItem(roomKey))}catch{return null}}
const stash=o=>{try{if(o)sessionStorage.setItem(roomKey,JSON.stringify(o));else sessionStorage.removeItem(roomKey)}catch{}}
const self=()=>guest(s,s.me)
let s=null,identity=null,mesh,local={},cursor=0,polling,queue=Promise.resolve(),joining=false,mode='',outbox=[],flushing=false
let chant='silent',release,timeout,chorusClock,scoreClock,speak=!stage,roomAudio=true,oldNote=0,initial=true
let voice='Moth',seenChat=0,lastHum=0,relayFx=null
const partners=new ShoulderCast(left=>command('perch',{left}))
const partner=()=>s.show?.partners?.find(q=>q.id===s.me)
let cueRun,recentCues=[]
const speaker={soundcheck:'Velvet · Soundcheck',trade:'Coil · Mixer',takeover:'Velvet · Conductor',duet:'Moth · Collaborator',coda:'Velvet · Coda',pack:'Moth · Customs',huddle:'Coil · Conspirator',trust:'Moth · Interpreter',unmask:'Velvet · Inspector',finale:'Velvet · Judge',conduct:'Velvet · Band leader',listen:'Coil · Interceptor',remix:'Moth · Arranger',encore:'Velvet · Academy',lobby:'Moth · Producer',choose:'Moth · Host',act:'Coil · Provocateur',vote:'Velvet · Judge',reveal:'Velvet · Judge',broadcast:'Moth · Newsroom',interview:'Coil · Interviewer',cinema:'Moth · Director',choir:'Velvet · Conductor',coup:'Coil · Dissident',coronation:'Velvet · Academy'}
const moods=['recognition','suspicion','revolt','grief','wonder']
const face={Moth:1,Velvet:5,Coil:2}
const getLink=()=>new URL((nestHome?'?game=ants':'')+'#join='+s.code,location.origin+location.pathname).href
const pretty=code=>code.length===3?code:code.slice(0,4)+' '+code.slice(4)
const admin=()=>!stage&&s?.host===s?.me
const notes=['Do','Re','Mi','Sol','La']
const sounds=[55,57,59,62,64]
const assign=(el,html)=>{if(el._markup!==html){el.innerHTML=html;el._markup=html;return true}return false}
const artReady=art.then(renderer=>{
 portrait=renderer.portrait
 bureau=renderer.bureau
 if($('poster'))$('poster').innerHTML=bureau()
})
function toast(t){
  if($('sheet').open&&$('err')){$('err').textContent=t;return}
  clearTimeout(timeout);$('toast').hidden=false;$('toast').textContent=t;timeout=setTimeout(()=>$('toast').hidden=true,4000)
}
function close(){mode='';$('sheet').close()}
$('sheet').onclose=()=>{if(!$('sheet').open)mode=''}
function modal(k,label,body){
 mode=k;$('label').textContent=label;$('inside').innerHTML=body+'<div id="err" role="status"></div>'
 updateVoiceMenu()
 if(!$('sheet').open)$('sheet').showModal()
 $('sheet').scrollTop=0
}
function soundLabel(){
 $('sound').innerHTML=icon('sound',!choir.enabled)
 $('sound').title=choir.enabled?'Mute the agents':'Hear the agents'
 $('sound').setAttribute('aria-pressed',String(choir.enabled))
}
soundLabel()
const voices=new Voices(on=>choir.duck(on))
const speaking=()=>speak&&choir.enabled
const voiceNote=()=>!choir.enabled?'Show audio muted. Unmute it in the header.':!speak?'Captions only.':
  s?.intro?'George narrates the room. You can mute his voice on this device.':
  voices.available?'Live lines use a device voice.':'Live lines are captioned on this device.'
function updateVoiceMenu(){
 const menu=$('speakingVoice')
 if(!menu)return
 const list=voices.choices
 menu.replaceChildren(new Option('Device default',''),...list.map(q=>new Option(q.label,q.id)))
 if(!list.some(q=>q.id===voices.choice))voices.choice=''
 menu.value=voices.choice
 menu.disabled=!list.length
}
window.speechSynthesis?.addEventListener?.('voiceschanged',updateVoiceMenu)
function setVoices(on){
 speak=on
 voices.enable(speaking())
 if(s?.intro)overture.update(s,choir,speaking())
 const button=$('voices')
 button.textContent=speaking()?'Voices on':'Voices off'
 button.setAttribute('aria-pressed',String(speaking()))
 button.title=voiceNote()
 for(const el of document.querySelectorAll('[data-setting=speak]'))el.checked=speak
 for(const el of document.querySelectorAll('.voiceHelp'))el.textContent=voiceNote()
}
function sayLine(name,text,player){
 if(!text)return
 const el=s.show?.shoulder&&player?partners.head(player.id):player?screens.get(player.id)?.el:document.querySelector('.agentFace')
 // The playbill already displays performers’ answers.
 if(speaking()&&el)voices.speak({id:player?.id||name,name,avatar:player?.avatar??face[name],text,el})
 if(!stage&&player?.bot&&(s.format==='show'||s.phase==='act'))return
 const captions=$('voiceCaptions')
 const row=document.createElement('div'),label=document.createElement('b')
 label.textContent=name+'　'
 row.append(label,document.createTextNode(text))
 captions.append(row)
 if(captions.children.length>8)captions.firstElementChild.remove()
 captions.scrollTop=captions.scrollHeight
}
// Only the room host contacts the model. A single shared cue is published
// through the normal game state. Guests and the TV never request a copy.
function announce(prev){
 const shift=cueShift(prev,s)
 const recent=continueCues(prev,s,recentCues)
 const reset=shift||s.paused!==prev.paused||s.show?.finished!==prev.show?.finished
 recentCues=recent
 if(reset){
   cueRun?.abort()
   voices.stop()
   if(shift)$('voiceCaptions').replaceChildren()
 }
 if(s.show?.film){
   // Actors in Cold Read perform the selected script, including rewinds.
   if(reset&&!s.paused&&s.phase==='rolling'){
     foley(choir,s.show.sound)
     const player=guest(s,s.show.actor)
     if(player?.bot&&speaking())voices.speak({id:s.turn,name:player.name,text:s.show.text,avatar:player.avatar,el:screens.get(player.id)?.el})
   }
   return
 }
 if(farm||s.paused||s.show?.jam||s.intro)return
 if(shift&&admin()&&s.format==='show'&&!configured()&&s.players.some(q=>q.bot)){
   $('voiceCaptions').textContent='Stand-ins are silent. Pair a model in Game Deck for live replies.'
 }
 if(reset&&admin()&&configured()){
   cueRun=new AbortController()
   produceCues(s,ask,command,cueRun.signal,recentCues).catch(()=>{})
 }
 for(const cue of s.cues||[]){
   if(!shift&&prev?.cues?.some(q=>q.speaker===cue.speaker))continue
   const player=cue.speaker==='desk'?partner():guest(s,cue.speaker)
   if(cue.speaker!=='desk'&&!player?.bot)continue
   const name=player?.name||speaker[s.phase]?.split(' ')[0]||'Moth'
   sayLine(name,cue.line,player)
 }
}
function preview(name,avatar,el,text=name){
 if(!speaking())return toast('Enable voices and show sound to hear the sample.')
 voices.stop()
 voices.enable(true)
 voices.speak({id:name,name,text,avatar,el})
}
async function connect(op,name,code){
 if(joining)return
 joining=true
 const submit=$('signin')?.querySelector('button')
 const caption=submit?.textContent
 if(submit){submit.disabled=true;submit.textContent=op==='join'?'Calling the host…':'Opening the room…'}
 try{
  // Restoring a seat must not wait for autoplay permission on a page reload.
  if(op==='resume')$('unlock').hidden=false
  else { setVoices(speak);await choir.unlock() }
  await artReady
  const result=await call(op==='resume'?{...saved(),op}:{op,name,code,format:chooser,ink:wire,overture:openingEnabled})
  const {state,token,ice}=result
  identity={code:state.code,token:token||saved().token,host:state.host===state.me}
  stash(state.demo?null:identity);history.replaceState(null,'',location.pathname+location.search);close()
  cameras=new StageCameras()
  mesh=new Mesh({maskCamera:portraitFeed,selfId:state.me,iceServers:ice||[],send:sendSignals,
    onStream:(id,stream)=>{const a=screens.get(id);if(a){a.stream=stream;media(a)}},
    onStatus:(id,status)=>{peers.set(id,status);showSupport()},
    onLocal:st=>{local=st;if(antVoices)routeAntMic();tools();if(st.error)toast(st.error)}})
  update(result);schedule(100);
  if(nestHome&&['demo','create'].includes(op))await command('setRoom',{setting:nestIndex})
  if(filmHome&&op==='demo')await command('cut',{action:'select',scene:+$('firstScene').value})
  if(!farm&&!s.show?.murder&&!s.intro)choir.sting('join')
 }catch(err){if(op==='resume'&&[401,404].includes(err.status))stash(null);toast(err.message)}finally{joining=false;if(submit){submit.disabled=false;submit.textContent=caption}}
}
function sendSignals(to,data){
 outbox.push({to,data})
 if(!flushing)setTimeout(flush,20)
}
async function flush(){
 if(flushing||!identity)return
 flushing=true
 while(outbox.length&&identity){
  const messages=outbox.splice(0,20)
  try{await call({...identity,op:'send',messages})}
  catch(e){if(!e.status||e.status>=500){outbox.unshift(...messages);await new Promise(r=>setTimeout(r,1200))}
    else if(e.status===401||e.status===404)break}
 }
 flushing=false
}
function schedule(ms=850){clearTimeout(polling);if(identity)polling=setTimeout(()=>command('sync'),ms)}
function command(op,b={}){
 if(!identity)return Promise.resolve(false)
 const turn=s?.turn,seat=identity
 const fn=async()=>{
  if(!identity||seat!==identity)return false
  try{
   const result=await call({...identity,turn,op,...b,after:cursor})
   if(seat!==identity)return false
   if(op==='leave'){exit();return true}
   update(result)
   return true
  }catch(err){
   if(err.status===401||err.status===404){exit(err.message);return false}
   if(op==='sync')$('status').textContent='Reconnecting'
   else toast(err.message)
   return false
  }finally{
    if(op==='sync'){
      const riding=s?.show?.jam&&!s.paused&&['duet','takeover'].includes(s.phase)
      // Ant turns change relative speed abruptly. Refresh the predicted
      // path quickly enough to turn on the crossing cue and stay in range.
      const walking=antVoices&&s?.show?.trail&&!s.paused&&!s.show.finished
      // The short opening shares a single host timeline. Audio and light
      // envelopes run locally between snapshots.
      const opening=s?.intro&&!s.paused&&(s.phase==='welcome'||s.phase==='scream')
      const investigating=s?.show?.snapshots&&!s.show.finished&&!s.paused
      schedule(opening?180:investigating?250:walking?200:riding?270:s?.players.some(q=>q.id!==s.me&&!q.bot&&!peers.has(q.id))?370:780)
    }
  }
 }
 return queue=queue.then(fn,fn)
}
let jam,loadingJam
const refreshAudio=()=>{for(const seat of screens.values())media(seat)}
function closeJam(){
 loadingJam=null
 jam?.close()
 jam=null
}
function syncJam(){
 const active=s.show?.jam&&!s.show.finished
 document.querySelector('.voiceStrip').hidden=farm||!!s.show?.jam||!!s.show?.murder&&!s.cues?.length
 if(!active){closeJam();return}
 if(jam){jam.update(s);return}
 if(loadingJam)return
 const pending=loadingJam=import('./jam-player.js?v=995bac9b348a')
 pending.then(({JamPlayer})=>{
   if(loadingJam!==pending)return
   jam=new JamPlayer({stage,refresh:refreshAudio,command,toast})
   jam.update(s)
   jam.render()
 }).catch(()=>{
   if(loadingJam!==pending)return
   closeJam()
   toast('Mixer unavailable. You can still hear the plain call.')
 })
}
function exit(reason=''){
 overture.close()
 stopAntVoices()
 disconnect();networkInfo=null
 cameras?.close();cameras=null;filmStage?.close();filmStage=null;parlour?.close();parlour=null
 identity=null;stash(null);clearTimeout(polling);mesh?.close();choir.hush()
 closeJam();cueRun?.abort();recentCues=[];partners.close();voices.stop();$('voiceCaptions').replaceChildren()
 tv?.postMessage({end:true})
 s=null;cursor=0;outbox=[];local={};chant='silent';initial=true;peers.clear()
 for(const a of screens.values())a.fx.close()
 relayFx?.close();relayFx=null;screens.clear();$('tiles').replaceChildren()
 clearTimeout(chorusClock);clearTimeout(scoreClock);clearTimeout(release);$('subtitle').hidden=true;stopScore();$('front').hidden=false;$('studio').hidden=true;$('leave').hidden=true;$('status').textContent=''
 $('unlock').hidden=true;$('support').textContent='';$('advice').hidden=true
 document.body.classList.remove('in');close()
 if(reason)toast(reason)
}
function sendScreen(){
 if(!tv||stage||!s)return
 // The shared stage receives neither credentials nor the private notes or chat.
 const copy={...s,me:null,advice:'',secret:null,chat:[],
  players:s.players.map(q=>({...q,vote:s.phase==='reveal'?q.vote:null}))}
 if(copy.show?.ants)copy.show={ants:true,trail:s.show.trail}
 else if(copy.show?.murder)copy.show=publicMurder(copy.show)
 else if(copy.show?.shoulder)copy.show=publicShoulder(s)
 else if(copy.show?.jam)copy.show={...s.show,target:null,canMix:false,canLevel:false}
 else if(copy.show)copy.show={...copy.show,task:'',choices:[],submitted:false,answers:copy.phase==='coup'&&!copy.show.progression.includes('Hold')?[]:copy.show.answers}
 tv.postMessage({display:copy})
}
if(tv)tv.onmessage=({data})=>{
 if(stage&&data.display)artReady.then(()=>update({state:data.display}))
 if(stage&&data.end)location.reload()
 if(!stage&&data.request)sendScreen()
}
function playHum(kind,offset=0){
 if(!kind)return
 clearTimeout(release);chant=kind
 const seconds=choir.chant(kind,Math.max(3,s.players.length),offset)||3.9
 $('subtitle').textContent='♫  '+kind;$('subtitle').hidden=wire
 decorate()
 release=setTimeout(()=>{chant='silent';$('subtitle').hidden=true;decorate()},Math.max(500,seconds*1000))
}
// The same host clock and cooldown apply to the person pressing Hmmm,
// the other players and a muted TV. Never label anyone as a suspect.
function suspicion(){
 const bar=$('suspicionBar')
 if(!bar)return
 const busy=s.hum&&s.now-s.hum.at<4500
 const active=busy&&s.hum.kind==='suspicion'&&!s.paused
 bar.hidden=!s.show?.murder||s.show.finished||!!stage&&!active
 if(bar.hidden)return
 const button=bar.querySelector('button')
 button.hidden=!!stage
 button.disabled=!!(busy||s.paused)
 bar.toggleAttribute('data-humming',!!active)
 const sender=active&&guest(s,s.hum.by)
 const caption=active?(sender?.name||'Someone')+' · Hmmmm…':s.show.snapshots?'':'Signal suspicion'
 if($('humSignal').textContent!==caption)$('humSignal').textContent=caption
}
// The colony is the only scene that replaces the outgoing microphone.
let antVoices,rangeTimer
function routeAntMic(){
 mesh.setAudioOutputs(antVoices.update(s,choir.ctx,mesh.tracks.audio))
}
function stopAntVoices(){
 if(!antVoices)return
 clearInterval(rangeTimer)
 antVoices.close();antVoices=null
 for(const a of screens.values()){
   a.el.classList.remove('in-earshot')
   delete a.el.dataset.proximity
 }
}
function syncAntVoices(){
 if(stage||!mesh)return
 if(!inNest(s)){
   if(antVoices){stopAntVoices();mesh.setAudioOutputs(null)}
   return
 }
 if(!antVoices){
   antVoices=new AntVoices()
   rangeTimer=setInterval(earshot,60)
 }
 routeAntMic()
}
function earshot(){
 if(!antVoices)return
 const names=[]
 for(const q of s.players){
   const a=screens.get(q.id)
   if(!a||q.id===s.me||q.bot)continue
   const level=antVoices.level(q.id),near=level>0
   const value=level.toFixed(3)
   if(a.el.dataset.proximity!==value)a.el.dataset.proximity=value
   a.el.classList.toggle('in-earshot',near)
   // Also silence late packets from a previous scene or distant player.
   a.film.muted=!roomAudio||!near
   if(near)names.push(q.name)
 }
 const label=parlour?.procession?.form?.querySelector('.earshot')
 if(!label)return
 const text=antVoices.unavailable?'Voice unavailable · try switching your mic off and on':
   !antVoices.listeners.size?'Voices need two people':
   names.length?'In earshot · '+names.join(', '):'No one in earshot · Voices fade with distance'
 if(label.textContent!==text)label.textContent=text
}
function media(a){
 const {film,stream}=a
 if(film.srcObject!==stream)film.srcObject=stream
 const volume=s?.focus&&a.id!==s.focus&&!s.paused ? .32:1
 const mixed=jam?.route(a,{volume,roomAudio,agentAudio:choir.enabled})
 film.muted=a.id===s?.me||!roomAudio||!!mixed||!!antVoices&&!antVoices.level(a.id)
 film.volume=volume
 film.hidden=!stream?.getVideoTracks().length
 cameras?.sync(a)
 partners.camera(a)
 if(stream&&film.paused)film.play().catch(e=>{if(e.name==='NotAllowedError')$('unlock').hidden=false})
}
function unlock(){setVoices(speak);choir.unlock();$('unlock').hidden=true;for(const a of screens.values())media(a)}
// The grade is local to this viewer. The camera track stays in color.
const grade=$('grade')
function colorView(color){
 document.body.classList.toggle('cameraColor',color)
 document.body.classList.toggle('cameraMono',!color)
 grade.textContent=color?'Color':'B&W'
 grade.setAttribute('aria-pressed',String(color))
}
colorView(farm||!wire||!!piece)
grade.onclick=()=>colorView(!document.body.classList.contains('cameraColor'))
function buttonsMedia(){
 for(const q of ['mic','cam']){
  $(q).innerHTML=icon(q,!local[q])+(q==='mic'?'Mic':'Cam')
  $(q).setAttribute('aria-pressed',String(!!local[q]))
  $(q).title=(local[q]?'Turn off ':'Turn on ')+(q==='mic'?'microphone':local.cam?'camera':'camera. The cutout can show some background.')
  $(q).disabled=!!local.busy
 }
}
function tools(){
 buttonsMedia()
 $('chatB').innerHTML=icon('chat')+'Chat'+(s&&s.chat.length>seenChat?' •':'')
 $('agentB').innerHTML=icon('agent')+'Agent'
 $('deskB').innerHTML=icon('desk')+'Desk'
}
let networkInfo=null
function networkStatus(){
 const host=!!s&&!stage&&s.host===s.me&&!s.demo
 const invite=$('inviteNetwork')
 const status=networkInfo?.state
 const message=host&&['pending','offline'].includes(status)?networkInfo.message:''
 for(const el of [$('network'),invite]){
  if(!el)continue
  if(el.textContent!==message)el.textContent=message
  el.hidden=!message
  el.dataset.state=status||''
 }
}
window.addEventListener('sherlock-network',event=>{networkInfo=event.detail;networkStatus()})
function showSupport(){
 networkStatus()
 if(!s||stage)return
 const bad=s.players.filter(q=>q.online&&['unsupported','failed','disconnected'].includes(peers.get(q.id)))
 $('support').textContent=bad.length?'Video link unavailable for '+bad.map(q=>q.name).join(', ')+'. You can still use Chat.':''
}
function selectStandin(name){
 const list=$('standin')
 if(!list||!name||!s.standins?.some(q=>q.name===name))return
 list.value=name
 if(s.players.length===1)document.querySelector('#director [data-do=start]').textContent='Start with '+name+' →'
}
function standinTag(q){
 if(s.paused||farm)return 'Stand-in'
 if(s.act?.cheering?.includes(q.id))return 'Stand-in · Claps'
 if(s.actor===q.id)return s.phase==='act'?'Stand-in · Performing':'Stand-in · Choosing'
 if(!s.show||s.show.finished)return 'Stand-in'
 if(s.show.jam)return 'Stand-in · Singer'
 if(s.show.shoulder)return s.show.answers?.some(a=>a.name===q.name)?'Stand-in · Ready':'Stand-in'
 if(s.show.music&&s.show.featured===q.id)return 'Stand-in · Conducting'
 return s.show.answers.some(a=>a.name===q.name)?'Stand-in · Answered':'Stand-in'
}
function syncSeats(){
 const grid=$('tiles')
 grid.dataset.count=s.players.length
 grid.classList.toggle('matted',!!s.props)
 grid.querySelector('.empty')?.remove()
 for(const [id,a] of screens)if(!guest(s,id)){cameras?.remove(id);a.el.remove();a.fx.close();screens.delete(id)}
 for(const q of s.players){
  if(!screens.has(q.id)){
   const el=document.createElement('div');el.className='tile'+(q.id===s.me?' self':'');el.dataset.player=q.id
   el.style.setProperty('--back',['#543444','#543d79','#185151','#74543d','#565074','#402c58','#255644','#574757'][q.avatar])
   el.innerHTML='<div class="mask">'+portrait(q.avatar)+'</div><video autoplay playsinline hidden></video><div class="aura"></div><small class="matteStatus"></small><div class="caption"></div><div class="tag"></div>'
   grid.append(el)
   screens.set(q.id,{id:q.id,el,film:el.querySelector('video'),mask:el.querySelector('.mask'),fx:s.props?{close(){},set(){}}:new Ritual(el.querySelector('.aura')),stream:null})
  }
  const a=screens.get(q.id)
  a.el.querySelector('.caption').textContent=q.name+(q.bot?' · '+q.style:q.id===s.me?' · You':'')+(q.id===s.host?' ★':'')
  a.el.querySelector('.tag').textContent=!q.online?'Away':q.bot?standinTag(q):q.id===s.focus?'On air':q.score?q.score+' pts':'Live'
  if(wire||s.props){
   a.el.querySelector('.caption').textContent=(s.intro?(s.players.indexOf(q)+1)+' · ':'')+
     (q.id===s.me?'You':q.name+(s.props&&q.bot?(farm?' · Bot':' · AI'):''))
   a.el.querySelector('.tag').textContent=!q.online?'Away':q.bot?'AI':q.id===s.focus?'On air':''
   const claim=s.show?.claims?.find(c=>c.name===q.name)
   let exhibit=a.el.querySelector('.exhibit')
   const item=s.show?.snapshots&&s.show.objects[s.players.indexOf(q)]
   if((claim||item)&&!exhibit){
     exhibit=document.createElement('div');exhibit.className='exhibit';a.el.append(exhibit)
   }
   if(exhibit)assign(exhibit,item?props[item].art:claim?bill.prop(claim.prop):'')
   a.el.classList.toggle('suspect',!!claim&&claim.prop===s.show.clue.prop)
   a.el.classList.toggle('killer',!!s.show?.finished&&q.name===s.show.killer)
  }
  a.el.classList.toggle('focus',s.focus===q.id&&!s.paused)
  media(a)
 }
 if(!s.props&&!s.demo&&s.players.length===1)grid.insertAdjacentHTML('beforeend',btn('+ Invite a friend','invite','tile empty'))
 const surplus=grid.querySelector('.transmitter')
 if(!s.props&&[3,5,7].includes(s.players.length)){
   if(!surplus){
     const box=document.createElement('div');box.className='tile transmitter'
     box.innerHTML='<div class="mask">'+bureau()+'</div><div class="aura"></div><div class="caption">The Bureau</div><div class="tag">AI desk</div>'
     grid.append(box);relayFx=new Ritual(box.querySelector('.aura'))
   }
 }else if(surplus){relayFx.close();relayFx=null;surplus.remove()}
 mesh?.sync(s.players.filter(q=>q.id!==s.me&&!q.bot&&q.online).map(q=>q.id))
 showSupport();decorate()
 if(!s.show?.film&&s.format!=='film'){filmStage?.close();filmStage=null}
 if(s.format==='film'){
   parlour?.close();parlour=null
   filmStage??=new FilmStage(grid,screens,command,stage)
   filmStage.update(s)
 }else{
   if(s.props&&(!piece||farm)){
     parlour??=new Parlour(grid,screens,command,stage,witness)
     parlour.update(s)
   }
 }
 if(antVoices)earshot()
 partners.set(s,screens,grid)
 jam?.render()
}
function inventory(){
 const {skin}=s.intro
 const cards=skins[skin].map(key=>{
   const q=guest(s,s.props[key].wearer),mine=q?.id===s.me
   const label=q?mine?'Return':q.name:'Take'
   return '<button data-do="takeObject" data-val="'+key+'" aria-pressed="'+mine+'" '+
      (q&&!mine?'disabled':'')+'>'+props[key].art+'<span>'+exhibits[key][0]+'<small>'+esc(label)+'</small></span></button>'
 })
 modal('inventory','Choose one object','<div class="inventory">'+cards.join('')+'</div>')
}
function witness(){
 const clue=s.show?.clue
 if(clue)modal('witness','Witness letter',bill.prop(clue.prop)+'<p>Only one '+esc(clue.prop)+'. It was '+esc(clue.detail)+'.</p>'+btn('Close','close','btn primary'))
}
function decorate(){
 if(!s||s.props)return
 const ride=s.show?.featured||s.actor
 relayFx?.set({mode:s.show?.music?'choir':s.phase,role:'Velvet',avatar:5,active:true,mask:'none',agent:false,chant})
 for(const q of s.players)screens.get(q.id)?.fx.set({mode:s.show?.music?'choir':s.phase,role:q.name,avatar:q.avatar,mask:q.mask,active:s.focus===q.id,chant,
  agent:s.format!=='murder'&&s.format!=='shoulder'&&(q.bot||chant!=='silent'||ride===q.id)})
}
function advice(){
 if(!s||stage||farm||piece)return
 const text=s.advice||''
 const el=$('advice')
 el.textContent=(s.advice?'Your agent':voice)+' · '+text
 el.hidden=!text
 el.dataset.line=text
}
function update({state,messages}){
 const prev=s;s=state
 syncAntVoices()
 const shift=prev?.phase!==s.phase||prev?.turn!==s.turn
 if(initial){
  $('front').hidden=true;$('studio').hidden=false;$('leave').hidden=!!stage
  $('status').textContent='Live';document.body.classList.add('in')
  if(stage)document.body.classList.add('tv')
  initial=false;seenChat=s.chat.length
 }
 if(!stage)sendScreen()
 $('status').textContent=stage?'TV screen':s.demo?'Demo':'In room'
 $('studio').dataset.format=s.format
 $('studio').dataset.scene=s.phase
 $('code').innerHTML=esc(pretty(s.code))+' '+icon('copy')
 $('code').title='Copy room code'
 $('code').hidden=!!s.demo
 document.querySelector('.invite [data-do=invite]').textContent=farm&&s.demo?'+ Ant':s.demo?(wire?'+ AI':'Invite an AI'):'Invite +'
 $('stageFoot').hidden=!!s.demo||!stage||s.phase!=='lobby'
 if(!s.demo&&stage&&s.phase==='lobby'&&!$('stageFoot').textContent)$('stageFoot').innerHTML='<div class="qrLine">'+qrImage()+'<div><h3>Scan to join</h3><p>'+esc(location.host+location.pathname)+'</p></div></div>'
 $('caseTitle').textContent=bill.gameTitle(s)
 $('phase').textContent=({soundcheck:'Soundcheck',trade:'Trade places',takeover:'AI takeover',duet:'Duet',coda:'Coda',pack:'Pack in secret',huddle:'AI huddle',trust:'Trust or bluff',unmask:'Receipts',finale:'Final scores',lobby:'Studio lobby',vote:'The ballot',reveal:'Case closed',choose:'Case file',act:'On the air'})[s.phase]||s.phase
 document.documentElement.style.setProperty('--wash','var(--'+({coral:'red',amber:'gold'}[s.wash]||s.wash)+')')
 const who=speaker[s.phase]||'Moth'
 const companion=!s.show?.away&&partner()
 $('speaker').textContent=companion?companion.name+' · Your partner':who
 if(!farm&&(shift||!prev||prev.format!==s.format))document.querySelector('.agentFace').innerHTML=companion?partnerPortrait(companion.avatar):portrait(face[who.split(' ')[0]])
 if(wire||s.format==='murder'||s.format==='film'){
   $('phase').textContent=s.phase==='lobby'?'Lobby':s.show?.shoulder?'Round '+s.show.bar+' / '+s.show.limit:''
   $('speaker').textContent=companion?.name||who.split(' ')[0]
   if(s.format==='murder'){
     $('speaker').textContent=({lobby:'Cast',welcome:'Overture',objects:'Objects',scream:'Midnight',alibi:'1 · Alibi',accuse:'2 · Vote',verdict:'3 · Verdict'})[s.phase]
     if(shift||prev?.format!==s.format)document.querySelector('.agentFace').innerHTML=bill.prop(s.show?.finished?'verdict':s.show?.clue?.prop)
   }
 }
 if(s.format==='film')$('speaker').textContent=s.phase==='rolling'?s.show.title:s.phase==='wrapped'?'Credits':'Cast'
 $('tick').textContent=s.paused?'Paused':s.phase==='lobby'?s.players.length+' / '+(s.capacity||6):s.phase==='reveal'||s.show?.finished?'Final':(s.show?.shoulder||s.show?.jam)?Math.max(0,s.show.duration-s.elapsed)+'s':String(Math.floor(s.elapsed/60)).padStart(2,'0')+':'+String(s.elapsed%60).padStart(2,'0')
 if(s.intro&&!s.show&&!s.paused){
   $('caseTitle').textContent=rooms[s.intro.skin][0]
   $('tick').textContent=s.phase==='scream'?'':s.players.filter(p=>chosen(s,p.id)).length+' / '+s.players.length+' ready'
 }
 const shot=s.show?.snapshots
 $('board').classList.toggle('snapshots',!!shot)
 const prints=$('prints')
 if(prints){
   const html=bill.prints(s)
   assign(prints,html);prints.hidden=!html
   prints.style.setProperty('--n',s.show?.records?.length||1)
 }
 if(shot&&!s.paused){
   const t=s.show,role=stage?null:t.mine
   $('speaker').textContent=t.finished?(t.caught?'Killer caught':t.accused?'Killer escaped':'Tie · Killer escaped'):
     s.phase==='alibi'?(role?(role.killer?'You’re the killer':'You’re innocent'):'Evidence'):
     s.phase==='market'?'I · Market':s.phase==='backstage'?'II · Backstage':
     role?.killer?'You’re the killer':'Vote'
   $('tick').textContent=t.finished||role&&!role.submitted?'':t.submittedCount+' / '+s.players.length
   $('caseTitle').textContent=rooms[s.intro.skin][0]
 }
 $('director').setAttribute('data-phase',s.phase)
 suspicion()
 const previousPick=$('standin')?.value
 const old=$('answer'),draft=shift?'':old?.value,editing=old&&old===document.activeElement,start=old?.selectionStart
 if(assign($('director'),wire||s.format==='murder'||s.format==='film'?bill.board(s,stage):renderBoard(s,stage))&&$('answer')&&draft!=null){
  $('answer').value=draft
  if(editing){$('answer').focus({preventScroll:true});$('answer').setSelectionRange(start,start)}
 }
 if(previousPick&&previousPick!==$('standin')?.value)selectStandin(previousPick)
 const extra=wire||s.format==='murder'||s.format==='film'?bill.file(s,stage):renderFile(s,stage)
 assign($('casebook'),extra)
 $('casebook').parentElement.hidden=!extra
 const sceneButton=admin()&&!s.intro&&!farm&&!piece&&s.props&&!s.show?.murder&&s.format!=='film'?btn('Scene · '+rooms[roomIndex(s)][0],'roomSets','link')+'　':''
 assign($('lower'),farm?'':wire?sceneButton+btn('Rules','rules','link')+' · '+btn('TV ↗','tv','link'):btn('Rules','rules','link')+' · '+btn('Open TV screen ↗','tv','link')+' · '+btn('Hear the agents','hum','link'))
 syncJam();syncSeats();tools();advice();announce(prev)
 overture.update(s,choir,speaking())
 if(mode==='inventory'){
   if(!s.intro||s.intro.scare!==null||s.paused)close()
   else if(prev?.setting!==s.setting||skins[s.intro.skin].some(key=>prev?.props?.[key].rev!==s.props[key].rev))inventory()
 }
 for(const m of messages||[]){
   cursor=Math.max(cursor,m.id)
   if(guest(s,m.from))mesh?.signal(m.from,m.data)
 }
 if(mode==='chat')refreshChat()
 if((mode==='invite-ai'||mode==='invite')&&(prev?.phase!==s.phase||prev?.config.lock!==s.config.lock||prev?.host!==s.host||prev?.players.map(q=>q.id).join()!==s.players.map(q=>q.id).join()))invite(mode==='invite-ai')
 if(mode==='desk'&&prev?.players.map(q=>q.id).join()!==s.players.map(q=>q.id).join())desk()
 if(shift||s.paused){clearTimeout(chorusClock);clearTimeout(scoreClock)}
 if(s.hum&&s.hum.at!==lastHum){
  lastHum=s.hum.at
  clearTimeout(chorusClock)
  // Reactions start immediately. A remote tab joins the same chord in
  // progress, even if the case changed from alibi to voting in between.
  if(s.show?.murder&&s.hum.kind==='suspicion'){
   const age=s.now-s.hum.at
   if(!s.paused&&age<4500)playHum('suspicion',age/1000)
  }else{
   const delta=s.hum.at+950-s.now
   chorusClock=setTimeout(()=>playHum(s.hum.kind,Math.max(0,-delta)/1000),Math.max(0,delta))
  }
 }
 else if((shift||s.chant!==prev?.chant)&&s.chant&&!s.paused){
  const delta=s.at+960-s.now
  const extra=prev?.phase===s.phase&&s.chant!==prev?.chant
  if(delta>-4600||extra)chorusClock=setTimeout(()=>playHum(s.chant,extra?0:Math.max(0,-delta)/1000),extra?0:Math.max(0,delta))
  if(s.phase==='reveal'||s.phase==='encore')choir.sting('verdict')
 }else if(!farm&&prev&&s.players.length>prev.players.length)choir.sting('join')
 if(shift||s.paused)stopScore()
 if(shift&&!s.paused&&s.show?.murder&&!s.show.snapshots)choir.sting(s.phase)

 if(shift&&s.show?.musicCue&&!s.show.finished)scoreClock=setTimeout(()=>playScore(s.show),Math.max(0,s.at+960-s.now))
 if(s.note&&s.note.at!==oldNote){oldNote=s.note.at;if(s.note.by!==s.me)choir.sing(s.note.pitch)}
 if(s.paused&&prev&&!prev.paused)choir.hush()
}

function signin(op,code=''){
 const join=op==='join'
 modal(op,wire?(join?'Join':'Host'):(join?'Join ':'Host ')+title,'<form id="signin">'+
  (join?'<label>Room code<input id="room" required autocomplete="off" value="'+esc(code)+'" placeholder="ABC" maxlength="'+(code.length===8?8:3)+'" autocapitalize="characters" autocorrect="off" spellcheck="false"></label>':'')+
  '<label>Screen name<input id="name" required autocomplete="off" placeholder="Your name" maxlength="24"></label>'+
  (wire?'<p class="micro">'+(join?'Mic and camera start off.':'Keep this tab open. Anyone with the code can join.')+'</p>':
  '<ol><li>Make things up. Pass any prompt, for any reason.</li><li>Play to the camera or use text. Ask before recording anyone.</li><li>The agents can spotlight you. Only you can turn on your mic and camera.</li></ol>'+
  (join?'<p class="micro">The host’s browser runs the room. Join people you trust and leave personal details out.</p>':'<p class="micro">Keep this tab open and awake to run the show. Anyone with the three-letter code can join. Codes are easy to guess.</p>'))+
  '<button class="btn primary wide">'+(join?'Join room':'Create room')+' →</button></form>')
 if(join&&code.length!==8)$('room').oninput=e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z]/g,'')}
 $(join&&!code?'room':'name').focus()
 $('signin').onsubmit=e=>{e.preventDefault();connect(op==='host'?'create':'join',$('name').value,$('room')?.value)}
}
function qrImage(){
 const q=qr(0,'M');q.addData(getLink());q.make()
 return '<div class="qr">'+q.createSvgTag({cellSize:3,margin:12,scalable:true})+'</div>'
}
function voiceToggle(picker=false){
 return toggle('Voices on this device','speak',speak)+
  (picker?'<label class="voiceSetting">'+(s?.intro?'Stand-in preview voice':'Speaking voice')+'<select id="speakingVoice"></select></label>':'')+
  '<p class="voiceHelp">'+voiceNote()+'</p>'
}
function aiSample(){
 const candidate=s.standins?.find(q=>q.name===$('aiPersona')?.value)
 if(!candidate)return
 const {name,avatar,style}=candidate
 $('aiHead').innerHTML=portrait(avatar)
 $('aiHead').setAttribute('aria-label',name+' · '+style)
 $('aiGreeting').textContent=name
 $('aiStyle').textContent=style
 $('hearAI').textContent='Hear '+name
 if($('seatAI'))$('seatAI').textContent='Invite '+name
}
function inviteAI(){
 const list=s.standins||[]
 if(!admin())return '<p>Only the host can add a stand-in.</p>'+voiceToggle()
 if(!list.length)return '<p>Room full. To add a stand-in, free a seat in the lobby first.</p>'+btn('Manage seats','desk','btn bordered')
 const options=list.map(q=>'<option value="'+esc(q.name)+'">'+esc(q.name+' · '+q.style)+'</option>').join('')
 if(wire)return '<label>AI player<select id="aiPersona">'+options+'</select></label>'+
  '<div class="sample"><div class="audition" id="aiHead"></div><div><b id="aiStyle"></b><p id="aiGreeting"></p></div></div>'+
  (s.phase==='lobby'?'':'<p>Adding a player restarts this game.</p>')+
  '<div class="aiActions"><button class="btn bordered" id="hearAI" data-do="previewAI">Hear</button>'+
  (s.phase==='lobby'?'<button class="btn" id="seatAI" data-do="addAI">Add</button>':'<button class="btn" data-do="restartAI">Add &amp; restart</button>')+'</div>'
 return '<p>Stand-in previews use a device voice.</p>'+
  '<label>Pick an AI stand-in<select id="aiPersona">'+options+'</select></label>'+
  '<div class="sample"><div class="audition" id="aiHead" role="img"></div><div><b id="aiStyle"></b><p id="aiGreeting"></p></div></div>'+
  voiceToggle(true)+
  (s.phase==='lobby'?'':'<p class="warning">Add players in the lobby. You can try a voice here without ending this round.</p>')+
  '<div class="aiActions"><button type="button" class="btn bordered" data-do="previewAI" id="hearAI">Hear a sample</button>'+
  (s.phase==='lobby'?'<button type="button" class="btn primary" id="seatAI" data-do="addAI">Invite</button>':'<button type="button" class="btn primary" id="resumeLounge" data-do="backToAI">Back to lobby</button>')+'</div>'
}
function invite(ai=false){
 if(farm&&s.demo){
   if(!s.standins.length)return toast('Room full. Remove an ant in Desk.')
   return command('bot')
 }
 if(s.demo)ai=true
 const picked=$('aiPersona')?.value||$('standin')?.value
 const tabs=farm?(admin()&&s.standins.length?btn('+ Bot','bot','btn bordered'):''):s.demo?'':'<div class="inviteChoice"><button class="smallbtn" data-do="invitePerson" aria-pressed="'+!ai+'">Invite a person</button><button class="smallbtn" data-do="inviteAI" aria-pressed="'+ai+'">Invite an AI</button></div>'
 if(ai){
   modal('invite-ai','Invite',tabs+inviteAI())
   if($('aiPersona')){
     if(s.standins.some(q=>q.name===picked))$('aiPersona').value=picked
     aiSample()
   }
   return
 }
 modal('invite','Invite',tabs+'<div class="qrLine">'+qrImage()+'<div><div class="mono">Room code</div><h3>'+pretty(s.code)+'</h3>'+btn('Copy code','copy','link')+'</div></div>'+
 '<input readonly aria-label="Invitation URL" id="invitation" value="'+esc(getLink())+'">'+line(btn('Copy invitation','copyInvite'),btn('Open TV ↗','tv','link'))+
 '<p id="inviteNetwork" role="status" hidden></p>'+
 '<p>Keep the host tab open. Share the code only with people you trust.</p>'+
 (['localhost','127.0.0.1','::1'].includes(location.hostname)?'<p class="warning">This address works on this computer. Use a second browser window, or share the published HTTPS address with other devices.</p>':'')+
 (s.players.length>=(s.capacity||6)?'<p class="warning">Room full.</p>':(!farm&&s.phase!=='lobby')||s.config.lock?'<p class="warning">Invitations are closed.</p>':''))
 networkStatus()
}
async function copy(value){
 try{await navigator.clipboard.writeText(value);toast('Copied.')}catch{
  const input=document.createElement('textarea');input.value=value
  ;($('sheet').open?$('inside'):$('lower')).append(input);input.select()
  if(document.execCommand('copy')){input.remove();toast('Copied.')}else toast('Select and copy the text.')
 }
}
function refreshChat(){
 const html=s.chat.map(m=>'<p><b>'+esc(m.who)+'</b>'+esc(m.line)+'</p>').join('')
 const msgs=$('msgs');if(!msgs)return
 if(assign(msgs,html||'<p>No messages yet.</p>'))msgs.scrollTop=msgs.scrollHeight
 seenChat=s.chat.length
}
function chat(){
 modal('chat','Room chat','<div id="msgs" aria-live="polite"></div><form class="line" id="reply"><input maxlength="240" id="msg" autocomplete="off" placeholder="Message everyone" aria-label="Message everyone" required><button class="btn primary">Send</button></form>')
 refreshChat();$('msg').focus()
 $('reply').onsubmit=async e=>{e.preventDefault();if(await command('say',{line:$('msg').value})&&$('msg'))$('msg').value=''}
}
const toggle=(label,setting,value)=>'<label class="row">'+label+'<input type="checkbox" data-setting="'+setting+'" '+(value?'checked':'')+'></label>'
function desk(){
 const host=admin(),active=!['lobby','reveal'].includes(s.phase)&&!s.show?.finished
 if(farm)return modal('desk','Ant Farm',
   (host&&!s.demo?toggle('Close invitations','lock',s.config.lock):'')+
   toggle('Hear nearby players','listen',roomAudio)+
   s.players.map(q=>'<div class="player"><span>'+esc(q.name)+'</span><small>'+(q.bot?'Bot':q.id===s.me?'You':q.online?'Online':'Away')+'</small>'+(host&&q.id!==s.me?btn('Remove','remove','warning',q.id):'')+'</div>').join('')+
   line(host&&s.standins.length?btn('+ Bot','bot','btn bordered'):'',btn('TV ↗','tv','link')))
 modal('desk','Control room',
 '<h4>'+esc(guest(s,s.host)?.name)+' hosts</h4>'+
 (host?(s.demo?'':toggle('Close the guest list','lock',s.config.lock))+toggle('Spotlight and lower other voices','director',s.config.director)+toggle('Stage light colours','lights',s.config.lights)+(!s.show?toggle('Allow second twists','autoTwist',s.config.autoTwist):''):'')+
 toggle('Hear other players here','listen',roomAudio)+voiceToggle()+
 (host&&active?line(btn(s.paused?'Resume':'Pause','pause'),s.paused||s.intro&&!s.show?'':s.show?btn('Next act','cut','link'):s.phase==='vote'?btn('Close vote','reveal','link'):btn('Skip turn','skip','link')):'')+
 '<hr>'+s.players.map(q=>'<div class="player"><span>'+esc(q.name)+'</span><small>'+esc(q.bot?'Stand-in · '+q.style:q.id===s.me?'You':!q.online?'Away':peers.get(q.id)||'Joining')+'</small>'+(host&&q.id!==s.me?btn('Remove','remove','warning',q.id):'')+'</div>').join('')+
 line(btn('Open TV screen ↗','tv','link'),host&&s.phase!=='lobby'?btn('End round','end','warning'):'')+
 '<p class="micro">Keep this tab open for TV.</p>')
}
function agents(){
 const q=partner()
 modal('agent','Private line',
 (q&&wire?'<div class="inspection">'+partnerPortrait(q.avatar)+'</div><p>'+esc(q.name)+' · Tap on video to switch shoulders.</p>':q?'<p>'+esc(q.name)+' is your partner for all three deliveries. You can move them to the other shoulder by tapping their face on your video.</p>':
 '<div class="programme">'+['Moth','Coil','Velvet'].map(n=>btn(n,'hire','smallbtn '+(voice===n?'picked':''),n)).join('')+'</div>')+
 voiceToggle(true)+
 '<div class="sample"><div class="audition" id="adviserHead">'+(q?partnerPortrait(q.avatar):portrait(face[voice]))+'</div>'+
 '<div><p id="auditionLine">'+esc(q?.name||voice)+'</p>'+btn('Hear '+(q?.name||voice),'previewDesk','link')+'</div></div>'+
 (!$('advice').hidden&&voices.available?'<p class="micro">Use headphones. Others near your speaker may hear this cue.</p>'+btn('Read my private suggestion aloud','hearAdvice','link'):'')+
 (s.props?(piece?'':'<hr><h4>Props</h4><p>Tap to wear. Drag onto an AI or into the room.</p>'+(admin()?btn('Return all props','resetProps','link'):'')):
 '<hr><h4>Costume</h4><p class="micro">Step into the centre of your camera frame. Your mask is visible in the room.</p>'+
 '<div class="programme">'+['none','oracle','star','ghost'].map(n=>btn(n,'mask','smallbtn '+(self().mask===n?'picked':''),n)).join('')+'</div>')+
 '<hr><h4>Conduct the room</h4><p>Send the agents a feeling. Everyone hears the corresponding hum unless they muted the show.</p>'+
 '<div class="programme">'+moods.map(n=>btn(n,'invoke','smallbtn',n)).join('')+'</div>'+
 (wire?'':'<p class="micro">Moth, Coil and Velvet run here in your browser.</p>'))
}
let timers=[]
function stopScore(){for(const t of timers)clearTimeout(t);timers=[]}
function playScore(show){
 stopScore()
 if(!show?.musicCue)return
 const play=(row,delay,part=0)=>row.forEach((pitch,j)=>{
   timers.push(setTimeout(()=>{
    choir.sing(pitch,part,part===0?1:.49)
    document.querySelectorAll('.pitchPlot i').forEach((el,i)=>el.classList.toggle('lit',i===j))
   },j*show.pace+delay))
 })
 play(show.musicCue,110)
 show.harmonies.forEach((row,i)=>play(row,520+i*126,i+1))
}
function playbill(){
 const out=['SHERLOCK HUMS',programme(s),'',...s.show.credits].join('\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([out],{type:'text/plain;charset=utf-8'}));a.download='Sherlock-Hums-credits.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2500)
}
function roleAction(k){
 if(k==='speak'){
  setVoices(!speak)
  return speak
 }
 if(k==='listen'){roomAudio=!roomAudio;unlock();return roomAudio}
}
document.addEventListener('change',async e=>{
 const k=e.target.dataset.setting
 if(k){
   if(['speak','listen'].includes(k))e.target.checked=roleAction(k)
   else if(!await command('settings',{setting:k,on:e.target.checked}))e.target.checked=!e.target.checked
 }
 if(e.target.id==='speakingVoice'){
   voices.stop()
   voices.choice=e.target.value
   setVoices(speak)
 }
 if(e.target.id==='aiPersona'){voices.stop();aiSample()}
 if(e.target.id==='standin')selectStandin(e.target.value)
 if(e.target.id==='casePick')command('select',{index:+e.target.value})
 if(e.target.id==='filmHair')command('hair',{style:e.target.value})
 if(e.target.id==='newsWindow')command('cut',{action:'shot',window:e.target.value})
 if(e.target.id==='filmPick'){
   const scene=+e.target.value
   if(await command('cut',{action:'select',scene}))rememberScene(scene)
   else if($('filmPick'))$('filmPick').value=s.show.script
 }
})
document.addEventListener('keydown',e=>{
 if(e.key==='Enter'&&e.target.id==='answer'&&!e.isComposing){
  e.preventDefault();document.querySelector(s.show?'[data-do="post"]':'[data-do="done"]')?.click()
 }
})
document.addEventListener('click',async e=>{
 const el=e.target.closest('button[data-do]')
 if(!el||el.disabled)return
 const k=el.dataset.do,v=el.dataset.val
 if(k.startsWith('jam'))return
 if(k==='close')return close()
 $('teaser').pause()
 if(k==='rules')return modal('rules','How to play',(wire||s?.format==='murder'?bill.help(chooser,s?(s.show?.story?.set==='nest'||s.phase==='lobby'&&s.setting===nestIndex):nestHome,openingEnabled&&(!s||!!s.intro)):rules)+btn('Got it','close','btn primary wide'))
 if(k==='voices'){
   if(!choir.enabled)return toast('Unmute show audio in the header first.')
   setVoices(!speak)
   return toast(voiceNote())
 }
 if(k==='sound'){
   await choir.unlock();choir.mute(choir.enabled)
   if(choir.enabled&&!s?.intro)choir.sting('join')
   setVoices(speak)
   if(jam)refreshAudio()
   soundLabel();return
 }
 if(k==='host'||k==='join')return signin(k)
 if(k==='demo')return connect('demo',wire?'You':'Pipkin')
 if(k==='tv'){
  if(!tv)return toast('This browser cannot open the separate TV window.')
  window.open(new URL('#tv='+screenKey,location.href).href,'_blank','noopener')
  return
 }
 if(k==='unlock'){unlock();if(stage&&!farm){el.hidden=true;playHum('recognition')}return}
 if(k==='copy')return copy(s.code)
 if(k==='credits')return playbill()
 if(!s||stage)return
 choir.unlock()
 if(k==='restartAI'){
   if(await command('switchGame',{format:s.format,start:true,add:$('aiPersona').value}))close()
   return
 }
 if(k==='invite'||k==='invitePerson')return invite()
 if(k==='inviteAI')return invite(true)
 if(k==='previewAI'){
   const q=s.standins.find(t=>t.name===$('aiPersona').value)
   if(q)return preview(q.name,q.avatar,$('aiHead'))
   return invite(true)
 }
 if(k==='addAI'){
   const persona=$('aiPersona')?.value
   if(!persona||s.phase!=='lobby')return invite(true)
   el.disabled=true
   voices.stop()
   if(await command('bot',{persona}))close()
   else el.disabled=false
   return
 }
 if(k==='backToAI'){
   const name=$('aiPersona').value
   return modal('backToAI','Return to the lobby?','<p>This ends the current round for everyone. You can invite '+esc(name)+' in the lobby.</p>'+line(btn('Keep playing','close','btn bordered'),btn('End round','aiReset','btn danger',name)))
 }
 if(k==='aiReset'){
   if(await command('reset')){selectStandin(v);invite(true)}
   return
 }
 if(k==='previewDesk'){
   const q=partner()
   return preview(q?.name||voice,q?.avatar??face[voice],$('adviserHead'),$('auditionLine').textContent)
 }
 if(k==='hearAdvice'&&!$('advice').hidden)return preview(voice,face[voice],$('adviserHead'),$('advice').dataset.line)
 if(k==='copyInvite')return copy(getLink())
 if(k==='agent')return agents()
 if(k==='chat')return chat()
 if(k==='desk')return desk()
 if(k==='mic'){unlock();return mesh?.toggleMic()}
 if(k==='cam'){unlock();return mesh?.toggleCam()}
 if(k==='leave'){
  const ends=admin()&&!s.demo
  return modal('leave',ends?'Close the room?':'Leave the call?',(ends?'<p>This disconnects everyone.</p>':'<p>Your camera and microphone will close.</p>')+line(btn('Stay','close','btn bordered'),btn(ends?'Close room':'Leave room','bye','btn danger')))
 }
 if(k==='bye'){try{mesh?.close();await Promise.race([command('leave'),new Promise(r=>setTimeout(r,950))])}finally{if(identity)exit()}return}
 if(k==='hire'){voice=v;advice();return agents()}
 if(k==='end')return modal('end','Return to the lobby?',line(btn('Cancel','close','btn bordered'),btn('End this round','reset','btn danger')))
 if(k==='remove')return modal('remove','Remove '+guest(s,v)?.name+'?',line(btn('Cancel','close','btn bordered'),btn('Remove','kick','btn danger',v)))
 if(k==='repeat')return playScore(s.show)
 if(k==='bulletin')return modal('news','Live from My House',
   '<label>City for current weather<input id="city" maxlength="75" placeholder="Optional · London"></label><p>Only this city goes to Open-Meteo. Check the region before reading.</p>'+
   '<label>Local headline<input id="story" maxlength="200" placeholder="Optional · use your own story"></label><p>Leave blank for a recent space headline. Your cast sees this edition.</p>'+
   btn('Prepare bulletin','fetchNews','btn primary wide'))
 if(k==='fetchNews'){
   const prev=s.turn
   el.disabled=true;el.textContent='Checking the wires…'
   try{
     const {result,notice}=await fetchEdition($('city').value.trim(),$('story').value.trim())
     if(mode!=='news'||prev!==s?.turn)return
     if(await command('cut',{action:'bulletin',edition:result})){
       close();if(notice)toast(notice)
     }
   }catch(e){if(mode==='news')$('err').textContent=e.message}
   finally{el.disabled=false;el.textContent='Prepare bulletin'}
   return
 }
 if(k==='filmMove')return admin()?command('cut',{action:'next',pick:+v}):command('submit',{pick:+v})
 if(k==='film')return command('cut',{action:v})
 if(k==='scene')return command('cut',{action:'select',scene:+v})
 if(k==='inventory')return inventory()
 if(k==='takeObject'){
   if(!s.intro||s.intro.scare!==null)return close()
   const item=s.props[v]
   if(await command('prop',{item:v,rev:item.rev,action:item.wearer===s.me?'return':'wear',wearer:s.me}))close()
   return
 }
 if(k==='roomSets'&&s.intro)return modal('rooms','Choose a room',
   '<h4>With overture</h4>'+skins.map((_,i)=>btn(rooms[i][0],'pickSet','candidate'+(s.setting===i?' selected':''),i)).join('')+
   '<details><summary>Other scenes · straight to the case</summary>'+rooms.slice(3).map(([name],i)=>btn(name,'pickSet','candidate',i+3)).join('')+'</details>'+
   line(btn('Surprise me','pickSet','link',-1),btn('Return all objects','resetProps','link')))
 if(k==='roomSets')return modal('rooms','Scene',
   [...rooms.keys()].sort((a,b)=>Number(a<6)-Number(b<6)).map(i=>btn(rooms[i][0],'pickSet','candidate'+(s.setting===i?' selected':''),i)).join('')+
   line(btn('Auto','pickSet','link',-1),btn('Return all props','resetProps','link')))
 if(k==='pickSet'){if(await command('setRoom',{setting:+v}))close();return}
 if(k==='witness')return witness()
 if(k==='ballot')return command('ballot',{choice:+v})
 if(k==='hum')return command('invoke',{kind:'wonder'})
 if(k==='note'){choir.sing(+v);return command('note',{pitch:+v})}
 if(k==='bot'&&farm){if(await command('bot'))close();return}
 if(filmHome&&k==='start'){
   const scene=+$('firstScene').value
   if(await command('start',{fill:s.players.length===1}))await command('cut',{action:'select',scene})
   return
 }
 if(k==='bot'||k==='start')return command(k,{persona:$('standin')?.value||s.standins?.[0]?.name,fill:s.players.length===1&&s.format!=='murder'})
 if(k==='pick')return command('pick',{kind:v})
 if(k==='done')return command('done',{line:$('answer')?.value})
 if(k==='post')return command('submit',{line:$('answer')?.value})
 if(k==='plant'){
   const picks=()=>[...$('director').querySelectorAll('[data-do=plant][aria-pressed=true]')]
   const on=el.getAttribute('aria-pressed')==='true'
   if(!on&&picks().length===2)picks()[0].setAttribute('aria-pressed','false')
   el.setAttribute('aria-pressed',String(!on))
   const keys=picks().map(item=>item.dataset.val)
   const choice=s.show.mine.choices.findIndex(pair=>keys.length===2&&keys.every(key=>pair.includes(key)))
   $('forge').disabled=choice<0
   $('forge').dataset.val=choice
   return
 }
 if(k==='submit')return command('submit',{choice:+v})
 if(k==='kick'){if(await command('remove',{id:v}))close();return}
 if(k==='mask'){if(await command(k,{mask:v}))close();return}
 if(k==='invoke'){
   if(el.closest('#suspicionBar'))return command(k,{kind:v})
   if(await command(k,{kind:v}))close()
   return
 }
 if(await command(k))close()
})
window.addEventListener('pagehide',()=>{overture.close();stopAntVoices();disconnect();mesh?.close();choir.hush();closeJam();cueRun?.abort();recentCues=[];partners.close();voices.stop()})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
if(stage){
 setVoices(false)
 $('front').hidden=true;$('status').textContent='Waiting for the host'
 $('lower').hidden=true;$('unlock').hidden=false;$('unlock').textContent='Enable TV sound →'
 artReady.then(()=>tv?.postMessage({request:true}))
}else if(query.get('join'))signin('join',query.get('join'))
else if(saved()?.host){stash(null);toast('Reloading the host tab ended the room. Start a new game.')}
else if(saved())connect('resume')
document.dispatchEvent(new Event('sherlock-ready'))
