import {captureInput,inputError} from '../../graphogram/inputs.js'
import {Studio,pads} from './sound.mjs'
import {effects} from './effects.mjs'
import {icon,art} from './art.mjs'
import {JamRoom} from './room.mjs'
import {newParade,advance,reSeat,validParade} from './parade.mjs'

const $=id=>document.getElementById(id)
const node=(tag,cls,text)=>{
  const el=document.createElement(tag)
  if(cls)el.className=cls
  if(text)el.textContent=text
  return el
}
for(const i of document.querySelectorAll('i[data-icon]'))i.innerHTML=icon(i.dataset.icon)
const pressed=(id,on)=>$(id).setAttribute('aria-pressed',on)
let messageTimer
function notice(text){
  clearTimeout(messageTimer)
  $('notice').textContent=text
  $('notice').hidden=false
  messageTimer=setTimeout(()=>$('notice').hidden=true,4300)
}
const report=error=>notice(error.message||'Audio unavailable. Try again.')
function fill(input){
  const fraction=(input.value-input.min)/(input.max-input.min)
  input.style.setProperty('--filled',fraction*100+'%')
}
const colors=['#ff8869','#fbd468','#b9a3fc','#90d5fc','#f6a5ce','#c8ee78','#ffa95c','#83d6ba']
let studio,animation,game=null,showing=false,playback=0,timers=[],turnId=0
let videoStream,micStream,padGeneration=0,monitor=false,hit='',lastHitTimer
const tiles=new Map(),remote=new Map(),active=new Set()
const room=new JamRoom({onState:renderRoom,onStream:receiveMedia,onError:notice,onAction:remoteAction,onGame:fromHost})
let state=room.state
const online=()=>state.phase==='live'
const conductor=()=>!online()||state.host
const me=()=>online()?state.me:'solo'
const ids=()=>online()?state.players.map(p=>p.id):['solo']
const myTurn=()=>game?.turn===me()
const ended=()=>['lost','won'].includes(game?.phase)
const fxLabels=()=>effects.filter(e=>active.has(e.id)).map(e=>e.label)
function publish(){
  room.update({mic:!!micStream,camera:!!videoStream,fx:fxLabels(),loops:studio?.looper.state.layers.length||0,hit})
  if(!online()&&videoStream)renderPlayers()
}

function audio(){
  if(!studio){
    studio=new Studio({onChange:renderLoop,onError:notice,onStatus:text=>{$('fxNote').textContent=text}})
    for(const id of ['volume','samples','loops'])level(id)
    drawScope()
    for(let i=0;i<4;i++)studio.get(i).catch(()=>{})
  }
  studio.wake().catch(report)
  return studio
}
function level(id){
  const input=$(id)
  fill(input)
  if(studio)studio.setLevel(id==='volume'?'local':id,+input.value)
  if(id==='volume')for(const tile of tiles.values())listenLevel(tile)
}
for(const id of ['volume','samples','loops']){level(id);$(id).oninput=()=>level(id)}

// Monitoring your processed mic is independent of sending it to the room.
function toggleMonitor(value){
  monitor=value
  studio?.setLevel('monitor',value ? .82 : 0)
  pressed('monitor',value)
  $('monitor').querySelector('span').textContent=value?'Monitor on':'Monitor off'
}
$('monitor').onclick=()=>{
  if(!micStream)return notice('Turn on your mic first. Use headphones to prevent feedback.')
  audio()
  toggleMonitor(!monitor)
}
const devices={audio:'mic',video:'camera'}
const pending={audio:0,video:0}
function streamForRoom(){
  return new MediaStream([...studio.line.stream.getAudioTracks(),...(videoStream?.getVideoTracks()||[])])
}
function use(kind,stream){
  const button=$(devices[kind])
  if(kind==='audio'){
    micStream=stream
    studio?.mic(stream)
    if(!stream)toggleMonitor(false)
  }else{
    videoStream=stream
    if(state.phase!=='offline')room.updateStream(streamForRoom())
    renderPlayers()
  }
  pressed(button.id,!!stream)
  button.querySelector('span').textContent=(kind==='audio'?'Mic':'Camera')+(stream?' on':' off')
  publish()
}
function stopDevice(kind){
  pending[kind]++
  const stream=kind==='audio'?micStream:videoStream
  for(const track of stream?.getTracks()||[])track.stop()
  $(devices[kind]).disabled=false
  if(stream)use(kind,null)
}
async function toggleDevice(kind){
  if(kind==='audio'?micStream:videoStream)return stopDevice(kind)
  const button=$(devices[kind]),token=++pending[kind]
  button.disabled=true
  let stream
  try{
    audio()
    stream=await captureInput(kind,kind==='audio'?
      {echoCancellation:true,noiseSuppression:false,autoGainControl:false}:
      {width:{ideal:640},height:{ideal:360},frameRate:{ideal:24}})
    if(pending[kind]!==token){stream.getTracks().forEach(t=>t.stop());return}
    use(kind,stream)
    stream.getTracks()[0].onended=()=>{if(pending[kind]===token)stopDevice(kind)}
    if(kind==='audio')notice(online()?'Your room can hear your mic. Use headphones to monitor.':'Mic on. Use headphones and turn on Monitor to hear yourself.')
  }catch(error){
    stream?.getTracks().forEach(t=>t.stop())
    if(pending[kind]===token)notice(inputError(kind==='audio'?'Microphone':'Camera',error))
  }finally{if(pending[kind]===token)button.disabled=false}
}
for(const [kind,id] of Object.entries(devices))$(id).onclick=()=>toggleDevice(kind)

function flash(i){
  const button=$('pads').children[i]
  button.classList.add('lit')
  clearTimeout(button.fall)
  button.fall=setTimeout(()=>button.classList.remove('lit'),240)
}
function trigger(i){
  if(game&&!ended()&&(!myTurn()||showing||i>=8)){
    notice(showing?'Listen first, then repeat the pattern.':i>=8?'Use the eight numbered pads for Loop Parade.':'Wait for your turn or return to Free jam.')
    return
  }
  const engine=audio(),generation=padGeneration
  const name=i<8?pads[i]:'Custom sample'
  if(i<8)flash(i)
  const play=clip=>{
    if(engine!==studio||generation!==padGeneration)return
    engine.play(i,clip,{short:!!game&&!ended()})
    hit=name
    publish()
    clearTimeout(lastHitTimer)
    lastHitTimer=setTimeout(()=>{hit='';publish()},1050)
    if(game&&!ended()&&myTurn()&&!showing&&i<8)submit(i)
  }
  if(engine.clips.has(i))play(engine.clips.get(i))
  else engine.get(i).then(play).catch(report)
}
pads.forEach((name,i)=>{
  const button=node('button','pad')
  button.style.setProperty('--pad',colors[i])
  button.setAttribute('aria-keyshortcuts',i+1)
  button.setAttribute('aria-label',name+' · '+(i+1))
  button.innerHTML='<kbd>'+(i+1)+'</kbd>'+art(i)+'<span>'+name+'</span>'
  button.onpointerdown=event=>{if(event.button===0){event.preventDefault();trigger(i)}}
  button.onclick=event=>{if(event.detail===0)trigger(i)}
  $('pads').append(button)
})
$('addSample').onclick=()=>{audio();$('file').click()}
$('file').onchange=async()=>{
  const files=[...$('file').files]
  $('file').value=''
  $('addSample').disabled=true
  try{
    for(const file of files){
      const id=await audio().add(file)
      const group=node('div'),play=node('button'),remove=node('button')
      play.innerHTML=icon('play')
      const name=file.name.replace(/\.[^.]+$/,'')||'Sample'
      play.append(node('b','',name))
      play.title='Play '+name+' · '+studio.clips.get(id).duration.toFixed(1)+' s'
      play.onclick=()=>trigger(id)
      remove.innerHTML=icon('close')
      remove.setAttribute('aria-label','Remove '+name)
      remove.onclick=()=>{studio.remove(id);group.remove()}
      group.append(play,remove)
      $('custom').append(group)
    }
    notice('Sample pads ready. Each plays up to 16 seconds.')
  }catch(e){report(e)}
  finally{$('addSample').disabled=false}
}

// The independent switches leave the expanded control panel in place.
const scale=(c,v)=>c.options?'':c.unit==='s'?(+v*1000).toFixed(0)+' ms':
  c.unit?Number((+v).toFixed(1))+c.unit:c.id==='offset'?Number(v).toFixed(2):Math.round(+v*100)+'%'
const rows=[]
effects.forEach(({id,label,controls},i)=>{
  const box=node('div','fx'),head=node('div','fxTitle')
  const toggle=node('button','toggler'),open=node('button','expand')
  const body=node('div','fxDetails')
  body.id='control-'+id
  box.style.setProperty('--accent',colors[[5,3,2,0,1][i]])
  open.innerHTML='<i>'+icon(id)+'</i>'+label+'<i>'+icon('expand')+'</i>'
  open.setAttribute('aria-controls',body.id)
  toggle.setAttribute('role','switch')
  toggle.setAttribute('aria-label',label)
  toggle.setAttribute('aria-checked','false')
  function expand(value){
    body.hidden=!value
    open.setAttribute('aria-expanded',value)
  }
  expand(id==='pitch')
  open.onclick=()=>expand(body.hidden)
  function enable(on){
    toggle.setAttribute('aria-checked',on)
    if(on)active.add(id)
    else active.delete(id)
    if(studio||on)audio().set(id,'enabled',on).catch(report)
    publish()
  }
  toggle.onclick=()=>{
    const on=!active.has(id)
    if(on)expand(true)
    enable(on)
  }
  const reset=[]
  for(const c of controls){
    const tag=node('label',c.options||c.id==='offset'?'wide':'',c.label)
    const input=node(c.options?'select':'input'),out=node('output')
    input.id=id+'-'+c.id
    input.setAttribute('aria-label',label+' '+c.label)
    if(c.options)for(const option of c.options)input.add(new Option(option,option))
    else{
      Object.assign(input,{type:'range',min:c.min,max:c.max,step:c.step})
      tag.append(out)
    }
    function apply(changed){
      if(!c.options){fill(input);out.value=scale(c,input.value)}
      if(changed||studio)audio().set(id,c.id,input.value).catch(report)
      if(changed&&!active.has(id))enable(true)
    }
    input.value=c.value
    if(!c.options){fill(input);out.value=scale(c,input.value)}
    input.oninput=()=>apply(true)
    reset.push(()=>{input.value=c.value;apply(false)})
    tag.append(input)
    body.append(tag)
  }
  rows.push(()=>{enable(false);reset.forEach(fn=>fn());expand(id==='pitch')})
  head.append(open,toggle)
  box.append(head,body)
  $('effects').append(box)
})
const fxHint=$('fxNote').textContent
$('reset').onclick=()=>{rows.forEach(reset=>reset());$('fxNote').textContent=fxHint}

function renderLoop({phase,layers}){
  const recording=['recording','overdub','queued'].includes(phase)
  const label={empty:'Ready',recording:'Recording',playing:'Playing',paused:'Paused',queued:'Next pass…',overdub:'Overdubbing'}
  $('loopState').textContent=label[phase]
  $('recordText').textContent=phase==='empty'?'Record loop':phase==='recording'?'Finish loop':recording?'Cancel layer':'Overdub'
  $('record').classList.toggle('active',recording)
  $('pause').disabled=!layers.length
  const paused=phase==='paused'
  $('pause').innerHTML=icon(paused?'play':'pause')+'<span>'+(paused?'Play':'Pause')+'</span>'
  $('pause').setAttribute('aria-label',paused?'Play loop':'Pause loop')
  $('undo').disabled=$('clear').disabled=phase==='empty'
  $('layers').replaceChildren()
  layers.forEach(({muted},i)=>{
    const button=node('button','', 'Layer '+(i+1))
    button.setAttribute('aria-pressed',muted)
    button.title=button.ariaLabel=(muted?'Unmute':'Mute')+' layer '+(i+1)
    button.onclick=()=>audio().looper.mute(i)
    $('layers').append(button)
  })
  publish()
}
$('record').onclick=()=>audio().looper.record()
$('pause').onclick=()=>audio().looper.toggle()
$('undo').onclick=()=>audio().looper.undo()
$('clear').onclick=()=>audio().looper.clear()
for(const [id,name] of [['undo','Undo last layer'],['clear','Clear loop'],['pause','Pause loop']]){
  $(id).setAttribute('aria-label',name)
  $(id).title=name
}
$('silence').onclick=()=>{
  if(!studio)return
  padGeneration++
  studio.stopPads()
  studio.padRack.clearTails()
  cancelCue()
  renderChallenge()
  clearTimeout(lastHitTimer)
  hit=''
  publish()
  if(['recording','overdub','queued','playing'].includes(studio.looper.state.phase))studio.looper.toggle()
  stopDevice('audio')
  notice('Your sounds have stopped.')
}
document.addEventListener('keydown',e=>{
  if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.defaultPrevented||$('dialog').open||
     e.composedPath().some(el=>el.matches?.('input,textarea,select,[contenteditable],dialog')))return
  if(/^[1-8]$/.test(e.key))trigger(+e.key-1)
  if(e.code==='Space'&&(!e.target.closest('button')||e.target.matches('.pad:not(:focus-visible)'))){e.preventDefault();$('record').click()}
})
const canvas=$('scope'),ctx=canvas.getContext('2d'),data=new Float32Array(256),history=new Float32Array(130)
let previous=0
function drawScope(now=0){
  const loop=studio?.looper.state
  const {width:w,height:h}=canvas
  ctx.clearRect(0,0,w,h)
  if(studio&&now-previous>28){
    previous=now
    studio.analyser.getFloatTimeDomainData(data)
    history.copyWithin(0,1)
    history[history.length-1]=Math.max(...data)-Math.min(...data)
    $('elapsed').textContent=loop.duration.toFixed(2).padStart(5,'0')+' s'
  }
  const progress=loop?.duration?loop.position/(loop.phase==='recording'?16:loop.duration):0
  for(let i=0;i<history.length;i++){
    const x=i*w/history.length,bar=Math.max(3,Math.min(h-8,history[i]*h*1.8))
    ctx.fillStyle=history[i]>.01?'#d3fb6a':i%8?'#777a72':'#c2c5ba'
    const height=bar===3&&i%8===0?11:bar
    ctx.fillRect(x,(h-height)/2,3,height)
  }
  ctx.fillStyle=loop?.phase==='recording'?'#ff7756':'#d3fb6a'
  ctx.fillRect(progress*(w-3),1,3,h-2)
  if(studio)animation=requestAnimationFrame(drawScope)
}
drawScope()

// Loop Parade cues go only to the local listener. Only the played response
// goes over the room's audio connection or into the looper.
function cancelCue(){
  playback++
  timers.forEach(clearTimeout)
  timers=[]
  studio?.cancelPreview()
  showing=false
}
async function cue(){
  if(game?.phase!=='repeat')return
  cancelCue()
  const token=playback,sequence=game.sequence
  showing=true
  renderChallenge()
  try{
    const engine=audio()
    const clips=await Promise.all(sequence.map(i=>engine.get(i)))
    if(token!==playback)return
    const start=engine.ctx.currentTime+.08
    sequence.forEach((id,i)=>{
      engine.play(id,clips[i],{at:start+i*.52,preview:true,short:true})
      timers.push(setTimeout(()=>flash(id),80+i*520))
    })
    timers.push(setTimeout(()=>{showing=false;renderChallenge()},80+sequence.length*520))
  }catch(error){
    if(token!==playback)return
    showing=false
    renderChallenge()
    report(error)
  }
}
function renderChallenge(){
  const canChoose=conductor()&&state.phase!=='connecting'
  for(const id of ['free','parade']){
    $(id).disabled=!canChoose
    $(id).title=canChoose?'':'The host chooses the game mode.'
    pressed(id,id==='free'?!game:!!game)
  }
  $('challenge').hidden=!game
  for(const [id,tile] of tiles)tile.el.classList.toggle('now',!ended()&&game?.turn===id)
  if(!game)return
  const {phase,sequence,progress,lives,turn}=game
  const name=state.players.find(p=>p.id===turn)?.name||'Player'
  $('turn').textContent=phase==='lost'?'Out of lives. Try again!':
    phase==='won'?'All eight sounds! You won!':
    !myTurn()?name+(phase==='add'?' is adding a sound.':' is repeating the pattern.'):
    showing?'Listen to the pattern…':phase==='add'?'Your turn · Add one sound':'Your turn · Repeat the pattern'
  $('hearts').textContent='♥ '.repeat(lives)+'♡ '.repeat(3-lives)
  $('hearts').setAttribute('aria-label',lives+' lives left')
  $('progress').replaceChildren(...sequence.map((pad,i)=>{
    const done=i<progress||ended()
    return node('span',done?'done':'',done?String(pad+1):'?')
  }))
  if(phase==='add')$('progress').append(node('span','','+'))
  $('listen').hidden=phase!=='repeat'
  $('listen').disabled=showing
  $('again').hidden=!ended()||!conductor()
}
function changeGame(next,round=turnId){
  const previous=game
  const start=round!==turnId||!previous
  game=next
  turnId=round
  if(!game||start||game.phase!=='repeat')cancelCue()
  if(!game||start)padGeneration++
  if(game?.phase==='repeat'&&(start||game.turn!==previous.turn||
      game.lives!==previous.lives||game.sequence.length!==previous.sequence.length))cue()
  else renderChallenge()
  if(online()&&state.host)room.broadcast({game,round})
}
function startGame(){
  if(!conductor())return
  audio()
  changeGame(newParade(ids(),Math.floor(Math.random()*8)),turnId+1)
}
$('parade').onclick=()=>{if(!game)startGame()}
$('free').onclick=()=>{if(conductor()&&game)changeGame(null,turnId+1)}
$('again').onclick=startGame
$('listen').onclick=cue
function submit(pad){
  const next=advance(game,me(),pad)
  if(next===game)return
  // Predict the local move so a short phrase doesn't require a network
  // round trip per note. The host checks each move in reliable channel order.
  if(!conductor()&&!room.send({pad,round:turnId,revision:game.revision}))
    return notice('Connection interrupted. Try rejoining.')
  changeGame(next)
}
function remoteAction(id,move){
  if(!online()||!state.host||!game||id!==game.turn||move?.round!==turnId||
     move.revision!==game.revision)return
  const next=advance(game,id,move.pad)
  if(next!==game)changeGame(next)
}
function fromHost(data){
  if(!online()||state.host||!Number.isSafeInteger(data?.round)||data.round<turnId)return
  const next=data.game
  if(next!==null){
    if(!validParade(next)||next.ids.join()!==ids().join())return
    if(data.round===turnId&&game&&game.ids.join()===next.ids.join()&&game.revision>=next.revision)return
  }
  changeGame(next,data.round)
}

// Keep the media elements mounted through roster updates. Muting someone
// here affects only this listener and never changes the other player's mix.
function listenLevel(tile){
  if(tile.own)return
  tile.video.volume=+tile.slider.value*+$('volume').value
  fill(tile.slider)
}
function playMedia(tile){
  const {video,toggle}=tile,stream=video.srcObject
  if(!stream)return
  video.play().then(()=>{
    if(video.srcObject===stream)toggle.textContent=video.muted?'Unmute':'Mute'
  }).catch(()=>{
    if(video.srcObject===stream&&!tile.own)toggle.textContent='Listen'
  })
}
function makeTile(own,name){
  const el=node('article','player'),video=node('video'),title=node('strong'),detail=node('small')
  const row=node('div','row'),info=node('b'),toggle=node('button','','Mute'),slider=node('input')
  const tile={el,video,title,detail,info,toggle,slider,own}
  video.autoplay=video.playsInline=true
  video.muted=own
  row.append(info)
  el.append(video,title,detail,row)
  if(!own){
    Object.assign(slider,{type:'range',min:0,max:1,step:.01,value:1})
    slider.setAttribute('aria-label','Volume for '+name)
    slider.oninput=()=>listenLevel(tile)
    listenLevel(tile)
    toggle.onclick=()=>{
      video.muted=video.paused?false:!video.muted
      playMedia(tile)
    }
    row.append(toggle)
    el.append(slider)
  }
  $('band').append(el)
  return tile
}
function renderPlayers(){
  const players=online()?state.players:videoStream?[{id:'solo',name:'You',mic:!!micStream,camera:true,
    hit,fx:fxLabels(),loops:studio.looper.state.layers.length}]:[]
  for(const [id,tile] of tiles)if(!players.some(p=>p.id===id)){
    tile.video.pause()
    tile.video.srcObject=null
    tile.el.remove()
    tiles.delete(id)
    remote.delete(id)
  }
  $('band').hidden=!players.length
  for(const p of players){
    const own=p.id===me()
    const tile=tiles.get(p.id)||makeTile(own,p.name)
    tiles.set(p.id,tile)
    tile.title.textContent=p.name+(own&&online()?' (you)':'')
    tile.detail.textContent=p.fx.join(' · ')||'No effects'
    tile.detail.title=tile.detail.textContent
    const stream=own?videoStream:remote.get(p.id)
    tile.info.textContent=!own&&!stream?'Connecting…':p.hit||('Mic '+(p.mic?'on':'off')+' · '+p.loops+(p.loops===1?' layer':' layers'))
    tile.toggle.disabled=!stream
    tile.video.hidden=!p.camera||!stream
    if(tile.video.srcObject!==(stream||null)){
      tile.video.srcObject=stream||null
      playMedia(tile)
    }
  }
}
function receiveMedia(id,stream){
  if(stream)remote.set(id,stream)
  else remote.delete(id)
  renderPlayers()
}
function renderRoom(next){
  const previous=state
  state=next
  if(state.phase==='offline'&&previous.phase!=='offline'){
    stopDevice('audio')
    stopDevice('video')
    remote.clear()
    if($('dialog').open&&!$('share').hidden)$('dialog').close()
  }
  const busy=state.phase==='connecting'
  $('roomLabel').textContent=online()?state.code+' · '+state.players.length+'/6':busy?'Connecting…':'Solo'
  $('roomLabel').classList.toggle('live',online())
  $('host').hidden=$('join').hidden=state.phase!=='offline'
  $('leave').hidden=state.phase==='offline'
  $('invite').hidden=!online()
  renderPlayers()
  if(!online())changeGame(null,0)
  else if(game&&state.host){
    const changed=reSeat(game,ids())
    if(changed!==game)changeGame(changed)
  }else renderChallenge()
  if(online()&&previous.phase!=='live'&&state.host)invite()
}

const dialog=$('dialog')
function openDialog(section,title){
  for(const id of ['roomForm','instructions','share'])$(id).hidden=id!==section
  $('title').textContent=title
  if(!dialog.open)dialog.showModal()
}
function roomForm(join){
  $('codeLabel').hidden=$('code').disabled=!join
  $('code').required=join
  $('enter').textContent=join?'Join room':'Start room'
  openDialog('roomForm',$('enter').textContent)
  $('name').focus()
}
function invite(){
  const loopback=['localhost','127.0.0.1','[::1]'].includes(location.hostname)
  $('share').querySelector('p').textContent=loopback?
    'This preview link works on this computer only. Open it in another tab to try the room.':
    'Send friends the link or share this code. The host must keep their tab open.'
  $('shareCode').textContent=state.code
  $('link').value=location.origin+location.pathname+'#join='+state.code
  $('copy').innerHTML=icon('link')+' Copy link'
  openDialog('share','Invite players')
}
$('join').onclick=()=>roomForm(true)
$('host').onclick=()=>roomForm(false)
$('roomForm').onsubmit=e=>{
  e.preventDefault()
  const name=$('name').value.trim()
  if(!name){$('name').focus();return}
  audio()
  publish()
  dialog.close()
  if($('code').disabled)room.host(name,streamForRoom())
  else room.join($('code').value,name,streamForRoom())
}
$('invite').onclick=invite
$('leave').onclick=()=>room.leave()
$('copy').onclick=async()=>{
  try{
    await navigator.clipboard.writeText($('link').value)
    $('copy').textContent='Copied!'
  }catch{
    $('link').select()
    $('copy').textContent='Select and copy the link above'
  }
}
$('close').onclick=()=>dialog.close()
$('help').onclick=()=>openDialog('instructions','How to play')
const invitation=location.hash.match(/^#join=([a-z]{6})$/i)
if(invitation){
  $('code').value=invitation[1].toUpperCase()
  window.history.replaceState(null,'',location.pathname+location.search)
  roomForm(true)
}
window.addEventListener('pagehide',()=>{
  clearTimeout(lastHitTimer)
  cancelCue()
  room.leave()
  stopDevice('audio')
  stopDevice('video')
  cancelAnimationFrame(animation)
  studio?.dispose()
  studio=null
})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
