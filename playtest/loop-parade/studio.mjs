import {captureInput,inputError} from '../../graphogram/inputs.js'
import {Studio,voiceBank,objectBank,sounds,maxImports} from './sound.mjs?v=portraits1'
import {effects} from './effects.mjs?v=console1'
import {Portraits,portraitFeed} from '../../graphogram/portrait-feed.js?v=995bac9b348a'
import {SingerPortrait} from './portraits.mjs?v=portraits1'
import {engines,hzAt} from './synth.mjs'
import {icon} from './art.mjs?v=console1'
import {JamRoom} from './room.mjs?v=portraits1'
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
const padKeys='12345678QWERTYUIASDFGHJKZXCVBNM,'
const levels=['volume','samples','loops','keys','voices']
let strike=0,pad=0
let studio,animation,game=null,showing=false,playback=0,timers=[],turnId=0
let cameraFeed,videoStream,micStream,padGeneration=0,monitor=false,hit='',lastHitTimer
const tiles=new Map(),remote=new Map(),singerViews=new Map(),active=new Set()
const portraits=new Portraits((id,status)=>{
  const tile=tiles.get(id)
  if(!tile)return
  tile.mask.textContent=status==='loading'?'Masking…':status==='fallback'?'Fixed crop':''
  if(tile.own&&status==='fallback'&&!tile.warned){
    notice('Fixed camera crop. Some background may be visible.')
    tile.warned=true
  }
})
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
  const faces=studio?.singers?.faces||[]
  room.update({mic:!!micStream,camera:!!videoStream,fx:fxLabels(),loops:studio?.looper.state.layers.length||0,hit,pad,strike,
    agents:faces.length,faces})
  if(!online()&&videoStream)renderPlayers()
}

function audio(){
  if(!studio){
    studio=new Studio({onChange:renderLoop,onError:notice,onStatus:text=>{$('fxNote').textContent=text}})
    studio.connectBand({onSingers:renderSingers})
    for(const id of levels)level(id)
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
for(const id of levels){level(id);$(id).oninput=()=>level(id)}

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
    if(!stream){toggleMonitor(false);resetContour()}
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
  if(kind==='audio')finishTake(true)
  const stream=kind==='audio'?micStream:videoStream
  if(kind==='video'){
    cameraFeed?.close()
    cameraFeed=null
  }else for(const track of stream?.getTracks()||[])track.stop()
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
    const ended=()=>{if(pending[kind]===token)stopDevice(kind)}
    const [track]=stream.getTracks()
    track.onended=ended
    if(kind==='video'){
      // Only the portrait track can enter the local preview or the room.
      const feed=portraitFeed(track)
      cameraFeed={close(){feed.close();track.stop()}}
      feed.track.onended=ended
      use(kind,new MediaStream([feed.track]))
    }else use(kind,stream)
    if(kind==='audio')notice(online()?'Your room can hear your mic. Use headphones to monitor.':'Mic on. Use headphones and turn on Monitor to hear yourself.')
  }catch(error){
    stream?.getTracks().forEach(t=>t.stop())
    if(pending[kind]===token){
      stopDevice(kind)
      notice(inputError(kind==='audio'?'Microphone':'Camera',error))
    }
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
  const name=sounds[i]||'Custom sample'
  if(bank.includes(i))flash(bank.indexOf(i))
  const play=clip=>{
    if(engine!==studio||generation!==padGeneration)return
    engine.play(i,clip,{short:!!game&&!ended()})
    // Share only the pad number. Peers synthesize their own replies.
    pad=i<sounds.length?i+1:0
    strike++
    if(pad)engine.singers.observe(i)
    hit=name
    publish()
    clearTimeout(lastHitTimer)
    lastHitTimer=setTimeout(()=>{hit='';publish()},1050)
    if(game&&!ended()&&myTurn()&&!showing&&i<8)submit(i)
  }
  if(engine.clips.has(i))play(engine.clips.get(i))
  else engine.get(i).then(play).catch(report)
}
let bank=voiceBank
function renderPads(){
  $('pads').replaceChildren()
  bank.forEach((id,i)=>{
    const name=sounds[id]
    const button=node('button','pad')
    button.setAttribute('aria-keyshortcuts',padKeys[i])
    button.setAttribute('aria-label',name+' · '+padKeys[i])
    button.append(node('kbd','',padKeys[i]),node('span','',name))
    button.onpointerdown=event=>{if(event.button===0){event.preventDefault();trigger(id)}}
    button.onclick=event=>{if(event.detail===0)trigger(id)}
    $('pads').append(button)
  })
}
renderPads()
$('bank').onchange=()=>{
  bank=$('bank').value==='voices'?voiceBank:objectBank
  renderPads()
  $('bank').blur()
}
function addPad(id,name){
  const group=node('div'),play=node('button'),remove=node('button')
  play.innerHTML=icon('play')
  play.append(node('b','',name))
  play.title='Play '+name+' · '+studio.clips.get(id).duration.toFixed(1)+' s'
  play.onclick=()=>trigger(id)
  remove.innerHTML=icon('close')
  remove.setAttribute('aria-label','Remove '+name)
  remove.onclick=()=>{studio.remove(id);group.remove()}
  group.append(play,remove)
  $('custom').append(group)
}
let take=null,takeNumber=0
function finishTake(cancel=false){
  if(!take)return
  const {recorder,stream}=take
  take.cancelled=cancel
  clearTimeout(take.timer)
  take=null
  if(recorder.state!=='inactive')recorder.stop()
  stream.getTracks().forEach(t=>t.stop())
  pressed('take',false)
  $('take').innerHTML='<span class="rec"></span> Sample mic'
}
$('take').onclick=()=>{
  if(take)return finishTake()
  if(!micStream)return notice('Turn on your mic, then tap Sample mic to start a take.')
  if(!window.MediaRecorder)return notice('This browser cannot capture a sample. Try Record loop or import a file.')
  if($('custom').childElementCount>=maxImports)return notice('Remove a sample to make space for another take.')
  const engine=audio(),stream=micStream.clone()
  try{
    // Isolate a dry take from the room line, the effects and other sources.
    const recorder=new MediaRecorder(stream)
    const job={recorder,stream,chunks:[]}
    recorder.ondataavailable=e=>{if(e.data.size)job.chunks.push(e.data)}
    recorder.onerror=()=>{if(take===job)finishTake(true);notice('Could not record this take.')}
    recorder.onstop=async()=>{
      if(take===job)finishTake()
      if(job.cancelled||studio!==engine)return
      try{
        const id=await engine.add(new Blob(job.chunks,{type:recorder.mimeType}))
        if(studio===engine)addPad(id,'Take '+(++takeNumber))
      }catch{notice('Could not save the take. Record a longer sound or try Record loop.')}
    }
    recorder.start()
    take=job
    take.timer=setTimeout(()=>finishTake(),8000)
    pressed('take',true)
    $('take').innerHTML=icon('stop')+' Finish take'
  }catch{
    stream.getTracks().forEach(t=>t.stop())
    notice('Mic sampling unavailable. Try Record loop.')
  }
}
$('addSample').onclick=()=>{audio();$('file').click()}
$('file').onchange=async()=>{
  const files=[...$('file').files]
  $('file').value=''
  $('addSample').disabled=true
  try{
    for(const file of files){
      const id=await audio().add(file)
      addPad(id,file.name.replace(/\.[^.]+$/,'')||'Sample')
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
  box.dataset.effect=id
  open.innerHTML='<i>'+icon(id)+'</i>'+label+'<i>'+icon('expand')+'</i>'
  open.setAttribute('aria-controls',body.id)
  toggle.setAttribute('role','switch')
  toggle.setAttribute('aria-label',label)
  toggle.setAttribute('aria-checked','false')
  function expand(value){
    body.hidden=!value
    open.setAttribute('aria-expanded',value)
  }
  expand(i<3)
  open.onclick=()=>expand(body.hidden)
  function enable(on){
    toggle.setAttribute('aria-checked',on)
    box.classList.toggle('enabled',on)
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
    const tag=node('label',c.options?'wide':'',c.label)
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
  rows.push(()=>{enable(false);reset.forEach(fn=>fn());expand(i<3)})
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
  stopSynth()
  studio.synth.silence()
  studio.singers.clear()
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
  const key=padKeys.indexOf(e.key.toUpperCase())
  if(key>=0&&e.key.length===1)trigger(bank[key])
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
    meterLevel()
    vocalMeter()
    for(const face of singerViews.values())face.draw(now,studio.ctx.currentTime*1000)
    history.copyWithin(0,1)
    history[history.length-1]=Math.max(...data)-Math.min(...data)
    $('elapsed').textContent=loop.duration.toFixed(2).padStart(5,'0')+' s'
  }
  const progress=loop?.duration?loop.position/(loop.phase==='recording'?16:loop.duration):0
  for(let i=0;i<history.length;i++){
    const x=i*w/history.length,bar=Math.max(3,Math.min(h-8,history[i]*h*1.8))
    ctx.fillStyle=history[i]>.01?'#9ae4cb':i%8?'#466360':'#7e9690'
    const height=bar===3&&i%8===0?11:bar
    ctx.fillRect(x,(h-height)/2,3,height)
  }
  ctx.fillStyle=loop?.phase==='recording'?'#ff7756':'#81f0d2'
  ctx.fillRect(progress*(w-3),1,3,h-2)
  if(studio)animation=requestAnimationFrame(drawScope)
}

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
  $('pads').classList.toggle('limited',!!game&&!ended())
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
  const frame=node('div','cameraFrame'),canvas=node('canvas','portrait'),mask=node('span','mask')
  const tile={el,video,title,detail,info,toggle,slider,own,frame,canvas,mask}
  canvas.setAttribute('aria-label',name+' on camera')
  if(own)canvas.classList.add('mirror')
  frame.append(canvas,mask)
  video.hidden=video.autoplay=video.playsInline=true
  video.muted=own
  row.append(info)
  el.append(video,frame,title,detail,row)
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
    portraits.remove(id)
    tile.video.pause()
    tile.video.srcObject=null
    tile.el.remove()
    tiles.delete(id)
    remote.delete(id)
  }
  for(const p of players){
    const own=p.id===me()
    const tile=tiles.get(p.id)||makeTile(own,p.name)
    tiles.set(p.id,tile)
    tile.title.textContent=p.name+(own&&online()?' (you)':'')
    tile.detail.textContent=p.fx.join(' · ')
    tile.detail.title=tile.detail.textContent
    const stream=own?videoStream:remote.get(p.id)
    tile.info.textContent=!own&&!stream?'Connecting…':p.hit||('Mic '+(p.mic?'on':'off')+' · '+p.loops+(p.loops===1?' layer':' layers'))
    tile.toggle.disabled=!stream
    if(tile.video.srcObject!==(stream||null)){
      portraits.remove(p.id)
      tile.warned=false
      tile.video.srcObject=stream||null
      playMedia(tile)
    }
    tile.frame.hidden=!stream?.getVideoTracks().length||(!own&&!p.camera)
    if(tile.frame.hidden)portraits.remove(p.id)
    else if(!portraits.jobs.has(p.id))portraits.bind(p.id,tile.video,tile.canvas)
  }
  renderFaces()
}

// A singer is drawn on every peer, with no extra camera or audio connection.
// Keep the local audio clock independent of delayed room updates.
function renderFaces(){
  const keep=new Set()
  function show(owner,name,faces,own){
    faces.forEach((face,i)=>{
      const key=owner+'/'+i
      keep.add(key)
      let view=singerViews.get(key)
      if(!view){
        const el=node(own?'button':'div','agentWindow')
        const canvas=node('canvas','portrait'),caption=node('span','caption')
        const label='Voice 0'+(i+1)+(own?'':' · '+name)
        caption.textContent=label
        if(!own)el.title=label
        if(own){
          el.title='Cue '+label
          el.setAttribute('aria-label',el.title)
          el.onclick=()=>audio().singers.solo(i)
        }
        el.append(canvas,caption)
        $('band').append(el)
        view=new SingerPortrait(el,canvas,i,own)
        singerViews.set(key,view)
      }
      view.update(face,own?studio.ctx.currentTime*1000:performance.now())
    })
  }
  show('local','',studio?.singers?.faces||[],true)
  if(online())for(const p of state.players)if(p.id!==me())show(p.id,p.name,p.faces,false)
  for(const [key,view] of singerViews)if(!keep.has(key)){
    view.el.remove()
    singerViews.delete(key)
  }
  $('band').hidden=!singerViews.size&&!tiles.size
}
function receiveMedia(id,stream){
  if(stream)remote.set(id,stream)
  else remote.delete(id)
  renderPlayers()
}
function renderRoom(next){
  const previous=state
  state=next
  if(online())for(const p of state.players){
    if(p.id===state.me||!p.pad||!p.strike)continue
    const old=previous.players.find(prev=>prev.id===p.id)
    if(old&&old.strike!==p.strike)studio?.singers.observe(p.pad-1)
  }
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
  portraits.close()
  cancelAnimationFrame(animation)
  studio?.dispose()
  studio=null
})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})

// A preset changes only the effect rack. Neither the inputs nor any
// sound sources need to be restarted while auditioning a different patch.
const patches={
  'Soft choir':{pitch:{offset:.13,wet:.36,dry:.76},reverb:{preset:'VocalPlate',wet:.26,dry:.84}},
  'Whisper':{eq:{low:-10,highMid:4},echo:{time:.23,feedback:.28,mix:.18},reverb:{preset:'VoxWhispers',wet:.42,dry:.73}},
  'Tape dub':{echo:{time:.36,feedback:.64,mix:.43},flanger:{rate:.2,depth:.32,mix:.26}},
  'Orbit':{pitch:{offset:.43,wet:.68,dry:.44},reverb:{preset:'LargeStage',wet:.65,dry:.58}},
  'Alloy':{ring:{frequency:116,mix:.74},fold:{drive:.27,mix:.35},echo:{time:.09,feedback:.42,mix:.24}},
  'Submerge':{pitch:{offset:-.47,wet:.85,dry:.22},flanger:{depth:.81,rate:.6},reverb:{preset:'SmallChurch',wet:.46}},
  'Transmit':{eq:{low:-24,lowMid:-8,mid:5,high:-26},ring:{frequency:31,mix:.35},fold:{drive:.4,mix:.4}}
}
for(const name of Object.keys(patches))$('patch').add(new Option(name,name))
$('patch').onchange=()=>{
  const name=$('patch').value
  if(!name)return
  $('reset').click()
  for(const [id,fields] of Object.entries(patches[name])){
    for(const [field,value] of Object.entries(fields)){
      const input=$(id+'-'+field)
      input.value=value
      input.oninput()
    }
  }
  $('patch').value=name
}
$('reset').addEventListener('click',()=>{$('patch').value=''})
$('effects').addEventListener('input',()=>{$('patch').value=''})
$('effects').addEventListener('click',e=>{if(e.target.closest('.toggler'))$('patch').value=''})

// Retain the controls and their keyboard focus as each new phrase begins.
function renderSingers(){
  const people=studio?.singers.state||[],list=$('singers')
  $('count').textContent=people.length+'/4'
  $('addAgent').disabled=people.length===4
  $('removeAgent').disabled=!people.length
  $('singerHint').hidden=!!people.length
  while(list.childElementCount>people.length)list.lastChild.remove()
  people.forEach((person,i)=>{
    let row=list.children[i]
    if(!row){
      row=node('div','singer')
      const cue=node('button','call',person.name),mute=node('button','mute','Mute')
      cue.title='Cue a phrase from '+person.name
      cue.onclick=()=>audio().singers.solo(i)
      mute.onclick=()=>audio().singers.mute(i)
      row.append(cue,node('span','vowel'),node('span','localFX'),mute)
      list.append(row)
    }
    row.classList.toggle('active',person.active)
    row.classList.toggle('muted',person.muted)
    row.children[1].textContent=person.muted?'—':person.sound
    row.children[2].textContent=person.fx
    row.lastChild.setAttribute('aria-pressed',person.muted)
    row.lastChild.textContent=person.muted?'Unmute':'Mute'
    row.lastChild.setAttribute('aria-label',row.lastChild.textContent+' '+person.name)
  })
  renderFaces()
  publish()
}
$('addAgent').onclick=()=>audio().singers.add()
$('removeAgent').onclick=()=>audio().singers.remove()

const meter=$('meter').getContext('2d')
let decay=0,peakTime=0
function meterLevel(){
  const instant=Math.max(...data,-Math.min(...data))
  decay=Math.max(instant,decay*.87)
  const db=20*Math.log10(decay||1e-6)
  const lit=Math.round((db+48)/48*52)
  for(let i=0;i<52;i++){
    meter.fillStyle=i<lit?(i<39?'#6ce6c1':i<47?'#f4ba66':'#ff7047'):'#384e4b'
    meter.fillRect(i*10,2,7,32)
  }
  if(performance.now()-peakTime>140){
    $('peak').value=db<-48?'−∞ dB':Math.round(db)+' dB'
    peakTime=performance.now()
  }
}
meterLevel()
drawScope()

// One continuous pitch / timbre surface with a live marker and a contour
// illustrating the selected circuit. Pointer capture prevents stuck notes.
const xy=$('xy'),screen=xy.getContext('2d')
let x=.25,y=.45,holding=false,contact=null
function paint(){
  const {width:w,height:h}=xy,mode=$('engine').value
  const live=!!studio?.synth.playing
  screen.clearRect(0,0,w,h)
  screen.strokeStyle='#304a47'
  screen.lineWidth=1.5
  screen.beginPath()
  for(let i=1;i<16;i++){screen.moveTo(w*i/16,0);screen.lineTo(w*i/16,h)}
  for(let i=1;i<6;i++){screen.moveTo(0,h*i/6);screen.lineTo(w,h*i/6)}
  screen.stroke()
  for(let j=0;j<8;j++){
    screen.beginPath()
    screen.strokeStyle='rgba(104,233,199,'+(.13+j*.079)+')'
    for(let i=0;i<=w;i+=2){
      const a=(i/w*(2+6*x)-j*.035)*2*Math.PI
      const v=mode==='Vowels'?Math.sin(a)*.76+Math.sin(2*a+j*.24)*y*.34+Math.sin(5*a)*.14:mode==='FM'?Math.sin(a+(y*2+.1)*Math.sin(2*a+j*.13)):
        mode==='Pulse'?Math.asin(Math.sin(a))*.66*(Math.sin(a*(2+y*6))>0?1:.08):
        Math.sin(a*3)*Math.sin(a*9.3)+.3*Math.sin(a*16-j)
      screen.lineTo(i,h*(.37+.037*j)+v*h*.18)
    }
    screen.stroke()
  }
  const u=w*x,v=h*(1-y)
  screen.beginPath()
  screen.strokeStyle=live?'#ff8856':'#85f5d0'
  screen.lineWidth=2
  screen.moveTo(u,0);screen.lineTo(u,h);screen.moveTo(0,v);screen.lineTo(w,v)
  screen.stroke()
  screen.beginPath()
  screen.arc(u,v,9,0,Math.PI*2)
  screen.fillStyle=screen.strokeStyle
  screen.fill()
  $('frequency').value=Math.round(hzAt(x))+' Hz'
  $('axis').textContent='Pitch × '+({Vowels:'Vowel',FM:'Depth',Pulse:'Rate',Noise:'Resonance'})[mode]
}
for(const name of engines)$('engine').add(new Option(name,name))
$('engine').onchange=()=>{audio().synth.modeTo($('engine').value);paint()}
function synthPosition(e){
  const r=xy.getBoundingClientRect()
  x=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))
  y=Math.max(0,Math.min(1,1-(e.clientY-r.top)/r.height))
  studio.synth.move(x,y)
  paint()
}
function stopSynth(){
  holding=false
  contact=null
  studio?.synth.stop()
  pressed('hold',false)
  paint()
}
$('hold').onclick=()=>{
  if(holding)return stopSynth()
  holding=true
  pressed('hold',true)
  const synth=audio().synth
  synth.move(x,y)
  synth.start()
  paint()
}
xy.onpointerdown=e=>{
  if(contact!==null||e.button!==0)return
  e.preventDefault()
  contact=e.pointerId
  xy.setPointerCapture(contact)
  const synth=audio().synth
  synthPosition(e)
  synth.start()
  paint()
}
xy.onpointermove=e=>{if(e.pointerId===contact)synthPosition(e)}
xy.onlostpointercapture=xy.onpointercancel=xy.onpointerup=e=>{
  if(e.pointerId!==contact)return
  contact=null
  if(!holding)stopSynth()
}
xy.onkeydown=e=>{
  if(!['Space','Enter','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.code))return
  e.preventDefault()
  if(e.code==='Space'||e.code==='Enter'){
    if(!e.repeat)$('hold').click()
    return
  }
  const synth=audio().synth
  synth.move(x+(e.code==='ArrowRight'?1:e.code==='ArrowLeft'?-1:0)/48,y+(e.code==='ArrowUp'?1:e.code==='ArrowDown'?-1:0)/20)
  x=synth.x
  y=synth.y
  paint()
}
window.addEventListener('blur',()=>{if(!holding)stopSynth()})
paint()

const contour=$('contour').getContext('2d'),trace=new Float32Array(145)
let lastNote=0
function resetContour(){
  trace.fill(0)
  $('note').textContent='Mic off'
  $('inputVoice').classList.remove('listening')
  paintContour()
}
function paintContour(){
  const {width:w,height:h}=contour.canvas
  contour.clearRect(0,0,w,h)
  contour.lineCap='round'
  for(let i=0;i<trace.length;i++){
    const x=(i+.5)*w/trace.length
    const y=trace[i]?h*(.86-.71*Math.max(0,Math.min(1,Math.log2(trace[i]/75)/3.8))):h*.58
    contour.strokeStyle=trace[i]?'#bdeed9':'#85a7a1'
    contour.lineWidth=trace[i]?4:1.5
    contour.beginPath()
    contour.moveTo(x,y-1)
    contour.lineTo(x+1,y+1)
    contour.stroke()
  }
}
function vocalMeter(){
  if(!micStream)return
  const {sounding,hz}=studio.hear()
  trace.copyWithin(0,1)
  trace[trace.length-1]=sounding?hz:0
  paintContour()
  $('inputVoice').classList.toggle('listening',sounding)
  if(performance.now()-lastNote>115){
    const midi=Math.round(69+12*Math.log2(hz/440))
    const note=['C','C♯','D','E♭','E','F','F♯','G','A♭','A','B♭','B'][midi%12]
    $('note').textContent=sounding&&hz?note+(Math.floor(midi/12)-1)+' · '+Math.round(hz)+' Hz':sounding?'Breath':'Mic on'
    lastNote=performance.now()
  }
}
resetContour()
